import crypto from 'node:crypto';
import { loadLocalEnv } from './envLoader.mjs';
import { isDynamicAdminInDb, isOwnerIdentity } from './database.mjs';

loadLocalEnv();

const STATE_TTL_MS = 10 * 60 * 1000;
const TICKET_TTL_MS = 2 * 60 * 1000;

const pendingStates = new Map();
const pendingTickets = new Map();

function cleanupExpired() {
  const now = Date.now();
  for (const [k, exp] of pendingStates.entries()) {
    if (exp < now) pendingStates.delete(k);
  }
  for (const [k, entry] of pendingTickets.entries()) {
    if (entry.expiresAt < now) pendingTickets.delete(k);
  }
}

export function getPublicOrigin(req) {
  if (process.env.APP_PUBLIC_URL) {
    return process.env.APP_PUBLIC_URL.replace(/\/+$/, '');
  }
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = (Array.isArray(protoHeader) ? protoHeader[0] : protoHeader) || 'http';
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host || 'localhost:5173';
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  return `${proto}://${host}`;
}

export function getOAuthProvidersStatus(req) {
  loadLocalEnv();
  const origin = getPublicOrigin(req);
  const discordClientId = (process.env.DISCORD_CLIENT_ID || '').trim();
  const discordClientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
  const steamApiKey = (process.env.STEAM_API_KEY || '').trim();

  return {
    discordConfigured: Boolean(discordClientId && discordClientSecret),
    steamConfigured: true,
    steamHasApiKey: Boolean(steamApiKey),
    callbacks: {
      discord: `${origin}/api/auth/discord/callback`,
      steam: `${origin}/api/auth/steam/callback`,
    },
  };
}

function createAuthTicket(profile) {
  cleanupExpired();
  const ticket = crypto.randomBytes(24).toString('hex');
  pendingTickets.set(ticket, {
    profile,
    expiresAt: Date.now() + TICKET_TTL_MS,
  });
  return ticket;
}

export function consumeAuthTicket(ticket) {
  cleanupExpired();
  if (!ticket || !pendingTickets.has(ticket)) {
    return null;
  }
  const entry = pendingTickets.get(ticket);
  pendingTickets.delete(ticket);
  if (!entry || entry.expiresAt < Date.now()) {
    return null;
  }
  return entry.profile;
}

function parseAdminIdList(envValue) {
  return String(envValue || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
}

// =========================
// DISCORD OAUTH2
// =========================

export function buildDiscordLoginRedirect(req) {
  loadLocalEnv();
  const clientId = (process.env.DISCORD_CLIENT_ID || '').trim();
  const clientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
  const origin = getPublicOrigin(req);

  if (!clientId || !clientSecret) {
    return {
      ok: false,
      redirectUrl: `${origin}/?oauth_error=${encodeURIComponent(
        'Discord OAuth2 ainda não foi configurado no arquivo .env (defina DISCORD_CLIENT_ID e DISCORD_CLIENT_SECRET).'
      )}`,
    };
  }

  cleanupExpired();
  const state = crypto.randomBytes(20).toString('hex');
  pendingStates.set(state, Date.now() + STATE_TTL_MS);

  const redirectUri = `${origin}/api/auth/discord/callback`;
  const params = new URLSearchParams({
    client_id: clientId,
    response_type: 'code',
    redirect_uri: redirectUri,
    scope: 'identify',
    state,
    prompt: 'consent',
  });

  return {
    ok: true,
    redirectUrl: `https://discord.com/oauth2/authorize?${params.toString()}`,
  };
}

export async function handleDiscordCallback(req, url) {
  loadLocalEnv();
  const origin = getPublicOrigin(req);
  const errorParam = url.searchParams.get('error');
  if (errorParam) {
    return `${origin}/?oauth_error=${encodeURIComponent(
      'Login com Discord cancelado pelo usuário.'
    )}`;
  }

  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  if (!code || !state || !pendingStates.has(state)) {
    return `${origin}/?oauth_error=${encodeURIComponent(
      'Sessão de autenticação Discord inválida ou expirada. Tente novamente.'
    )}`;
  }
  pendingStates.delete(state);

  const clientId = (process.env.DISCORD_CLIENT_ID || '').trim();
  const clientSecret = (process.env.DISCORD_CLIENT_SECRET || '').trim();
  const redirectUri = `${origin}/api/auth/discord/callback`;

  try {
    const tokenRes = await fetch('https://discord.com/api/oauth2/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        grant_type: 'authorization_code',
        code,
        redirect_uri: redirectUri,
      }),
    });

    if (!tokenRes.ok) {
      const errText = await tokenRes.text().catch(() => '');
      return `${origin}/?oauth_error=${encodeURIComponent(
        `Falha ao validar código no Discord (HTTP ${tokenRes.status}). ${errText.slice(0, 120)}`
      )}`;
    }

    const tokenJson = await tokenRes.json();
    const accessToken = tokenJson.access_token;
    if (!accessToken) {
      return `${origin}/?oauth_error=${encodeURIComponent(
        'Discord não retornou token de acesso.'
      )}`;
    }

    const userRes = await fetch('https://discord.com/api/users/@me', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });

    if (!userRes.ok) {
      return `${origin}/?oauth_error=${encodeURIComponent(
        `Falha ao consultar perfil Discord (HTTP ${userRes.status}).`
      )}`;
    }

    const user = await userRes.json();
    const discordId = String(user.id || '');
    const displayName = String(user.global_name || user.username || `Discord_${discordId.slice(-4)}`);
    const avatarUrl = user.avatar
      ? `https://cdn.discordapp.com/avatars/${discordId}/${user.avatar}.png?size=128`
      : null;

    const adminIds = parseAdminIdList(process.env.DISCORD_ADMIN_IDS);
    const isDynamicAdmin = await isDynamicAdminInDb('discord', discordId);
    const ticket = createAuthTicket({
      provider: 'discord',
      providerId: discordId,
      nickname: displayName,
      username: String(user.username || displayName),
      avatarUrl,
      isOwner: false,
      isAdmin: adminIds.includes(discordId) || isDynamicAdmin,
    });

    return `${origin}/?oauth_ticket=${encodeURIComponent(ticket)}`;
  } catch (err) {
    console.error('[MCB AppSec][DiscordCallback]', err);
    return `${origin}/?oauth_error=${encodeURIComponent(
      'Não foi possível concluir a autenticação com o Discord. Tente novamente.'
    )}`;
  }
}

// =========================
// STEAM OPENID 2.0
// =========================

export function buildSteamLoginRedirect(req) {
  const origin = getPublicOrigin(req);
  const returnTo = `${origin}/api/auth/steam/callback`;
  const params = new URLSearchParams({
    'openid.ns': 'http://specs.openid.net/auth/2.0',
    'openid.mode': 'checkid_setup',
    'openid.return_to': returnTo,
    'openid.realm': `${origin}/`,
    'openid.identity': 'http://specs.openid.net/auth/2.0/identifier_select',
    'openid.claimed_id': 'http://specs.openid.net/auth/2.0/identifier_select',
  });

  return `https://steamcommunity.com/openid/login?${params.toString()}`;
}

async function fetchSteamProfile(steamId64) {
  loadLocalEnv();
  const apiKey = (process.env.STEAM_API_KEY || '').trim();

  if (apiKey) {
    try {
      const apiUrl = `https://api.steampowered.com/ISteamUser/GetPlayerSummaries/v0002/?key=${encodeURIComponent(
        apiKey
      )}&steamids=${encodeURIComponent(steamId64)}`;
      const res = await fetch(apiUrl);
      if (res.ok) {
        const json = await res.json();
        const player = json?.response?.players?.[0];
        if (player) {
          return {
            nickname: String(player.personaname || `Steam_${steamId64.slice(-4)}`),
            avatarUrl: player.avatarfull || player.avatarmedium || null,
          };
        }
      }
    } catch {
      // Fallback para XML público abaixo
    }
  }

  // Fallback sem precisar de STEAM_API_KEY: perfil XML público da Steam
  try {
    const xmlRes = await fetch(`https://steamcommunity.com/profiles/${steamId64}/?xml=1`, {
      headers: { 'User-Agent': 'MCB-Portal-Auth/1.0' },
    });
    if (xmlRes.ok) {
      const xml = await xmlRes.text();
      const nameMatch = xml.match(/<steamID><!\[CDATA\[([^\]]+)\]\]><\/steamID>/i);
      const avatarMatch = xml.match(/<avatarFull><!\[CDATA\[([^\]]+)\]\]><\/avatarFull>/i);
      if (nameMatch?.[1]) {
        return {
          nickname: nameMatch[1].trim(),
          avatarUrl: avatarMatch?.[1]?.trim() || null,
        };
      }
    }
  } catch {
    // Fallback silencioso
  }

  return {
    nickname: `Steam_${steamId64.slice(-6)}`,
    avatarUrl: null,
  };
}

export async function handleSteamCallback(req, url) {
  loadLocalEnv();
  const origin = getPublicOrigin(req);
  const mode = url.searchParams.get('openid.mode');

  if (mode === 'cancel') {
    return `${origin}/?oauth_error=${encodeURIComponent('Login com Steam cancelado pelo usuário.')}`;
  }

  const claimedId = url.searchParams.get('openid.claimed_id') || '';
  const steamIdMatch = claimedId.match(/^https?:\/\/steamcommunity\.com\/openid\/id\/(\d{15,20})$/);
  if (!steamIdMatch) {
    return `${origin}/?oauth_error=${encodeURIComponent(
      'Resposta OpenID da Steam inválida.'
    )}`;
  }

  // Verifica assinatura criptográfica diretamente na Steam
  const verifyParams = new URLSearchParams();
  for (const [k, v] of url.searchParams.entries()) {
    verifyParams.set(k, v);
  }
  verifyParams.set('openid.mode', 'check_authentication');

  try {
    const verifyRes = await fetch('https://steamcommunity.com/openid/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: verifyParams.toString(),
    });
    const verifyText = await verifyRes.text();
    if (!/is_valid\s*:\s*true/i.test(verifyText)) {
      return `${origin}/?oauth_error=${encodeURIComponent(
        'A assinatura de autenticação da Steam não pôde ser verificada.'
      )}`;
    }

    const steamId64 = steamIdMatch[1];
    const profile = await fetchSteamProfile(steamId64);
    const adminIds = parseAdminIdList(process.env.STEAM_ADMIN_IDS);
    const isOwner = isOwnerIdentity('steam', steamId64);
    const isDynamicAdmin = await isDynamicAdminInDb('steam', steamId64);

    const ticket = createAuthTicket({
      provider: 'steam',
      providerId: steamId64,
      nickname: profile.nickname,
      username: profile.nickname,
      avatarUrl: profile.avatarUrl,
      isOwner,
      isAdmin: isOwner || adminIds.includes(steamId64) || isDynamicAdmin,
    });

    return `${origin}/?oauth_ticket=${encodeURIComponent(ticket)}`;
  } catch (err) {
    console.error('[MCB AppSec][SteamCallback]', err);
    return `${origin}/?oauth_error=${encodeURIComponent(
      'Não foi possível validar o login na Steam. Tente novamente.'
    )}`;
  }
}
