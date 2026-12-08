import { getLiveMcbServerStatus } from './a2sQuery.mjs';
import { getLiveKillfeed, getStaffLogs, checkStaffKey } from './killfeedService.mjs';
import { getStaffConsoleAndCrashData } from './consoleLogsService.mjs';
import {
  testRconConnection,
  rconBanPlayer,
  rconUnbanPlayer,
  rconKickPlayer,
  rconSendAnnouncement,
} from './rconClient.mjs';
import {
  getOAuthProvidersStatus,
  buildDiscordLoginRedirect,
  handleDiscordCallback,
  buildSteamLoginRedirect,
  handleSteamCallback,
  consumeAuthTicket,
} from './oauthService.mjs';
import { generatePlayerLinkCode, syncPlayerWithGameServer } from './playerSyncService.mjs';
import {
  listTicketsForSession,
  createTicketForSession,
  replyTicketForSession,
  updateTicketStatusForSession,
} from './ticketsService.mjs';
import {
  isSessionRevoked,
  recordSecurityAudit,
  revokeSessionJti,
  upsertPlayerProfileFromSession,
  updatePlayerFavoriteWeaponDb,
} from './database.mjs';
import {
  applySecurityHeaders,
  checkRateLimit,
  clearSessionCookies,
  ensurePreAuthCsrfCookie,
  getClientIp,
  getSessionFromRequest,
  readJsonBodySafe,
  rejectUnexpectedKeys,
  requireJsonContentType,
  safePublicError,
  sanitizeText,
  setSessionCookie,
  verifyCsrf,
} from './security.mjs';

function sendJson(res, status, body) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function sendRedirect(res, location) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  res.end('');
}

function isStaffAuthorized(req, session) {
  if (session && session.role === 'admin' && session.staffVerified === true) {
    return { ok: true, mode: 'session' };
  }
  const raw = req.headers['x-staff-key'];
  const provided = Array.isArray(raw) ? raw[0] : raw;
  if (provided) {
    const check = checkStaffKey(provided);
    if (check === 'ok') return { ok: true, mode: 'header' };
    if (check === 'unconfigured') {
      return { ok: false, status: 503, error: 'Chave administrativa não configurada no servidor.' };
    }
  }
  return { ok: false, status: 401, error: 'Autenticação administrativa obrigatória.' };
}

function sanitizeSessionForClient(session, profileRow = null) {
  if (!session) return null;
  return {
    accountKey: session.accountKey,
    role: session.role,
    staffVerified: Boolean(session.staffVerified),
    provider: session.provider,
    providerId: session.providerId,
    nickname: profileRow?.nickname || session.nickname,
    avatarUrl: profileRow?.avatar_url || session.avatarUrl || null,
    steamId: session.steamId || null,
    discordId: session.discordId || null,
    profile: profileRow
      ? {
          faction: profileRow.faction,
          favoriteWeapon: profileRow.favorite_weapon,
          favoriteWeaponKills: Number(profileRow.favorite_weapon_kills || 0),
          totalKills: Number(profileRow.total_kills || 0),
          totalDeaths: Number(profileRow.total_deaths || 0),
          totalHeadshots: Number(profileRow.total_headshots || 0),
          longestKillM: Number(profileRow.longest_kill_m || 0),
          totalXp: Number(profileRow.total_xp || 250),
          hoursPlayed: Number(profileRow.hours_played || 0),
          matchesWon: Number(profileRow.matches_won || 0),
          matchesPlayed: Number(profileRow.matches_played || 0),
          createdAt: profileRow.created_at,
        }
      : null,
  };
}

export async function handleApiRequest(req, res, { isProduction = false } = {}) {
  applySecurityHeaders(req, res, { isProduction });

  const method = (req.method || 'GET').toUpperCase();
  if (method === 'OPTIONS') {
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-CSRF-Token, X-Staff-Key');
    res.statusCode = 204;
    res.end('');
    return true;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;
  if (!pathname.startsWith('/api/')) {
    return false;
  }

  // Rate limit global na camada de aplicação
  const globalRl = checkRateLimit(req, res, {
    bucket: 'api_global',
    limit: 120,
    windowMs: 60 * 1000,
  });
  if (!globalRl.ok) {
    sendJson(res, 429, {
      ok: false,
      error: `Muitas requisições. Aguarde ${globalRl.retryAfterSec}s e tente novamente.`,
    });
    return true;
  }

  let session = getSessionFromRequest(req);
  if (session?.jti && (await isSessionRevoked(session.jti))) {
    clearSessionCookies(req, res);
    session = null;
  }

  const clientIp = getClientIp(req);
  const rawUa = req.headers['user-agent'];
  const clientUa = Array.isArray(rawUa) ? rawUa[0] : rawUa || '';

  // =========================
  // TELEMETRIA PÚBLICA (READ-ONLY)
  // =========================
  if (pathname === '/api/server-status' && method === 'GET') {
    try {
      const force = url.searchParams.get('force') === '1';
      sendJson(res, 200, await getLiveMcbServerStatus(force));
    } catch (err) {
      sendJson(res, 500, { online: false, error: safePublicError('server-status', err) });
    }
    return true;
  }

  if (pathname === '/api/killfeed' && method === 'GET') {
    try {
      const force = url.searchParams.get('force') === '1';
      sendJson(res, 200, await getLiveKillfeed(force));
    } catch (err) {
      sendJson(res, 500, {
        configured: false,
        error: safePublicError('killfeed', err),
        recentKills: [],
      });
    }
    return true;
  }

  // =========================
  // AUTENTICAÇÃO & SESSÃO HTTPONLY
  // =========================
  if (pathname === '/api/auth/providers' && method === 'GET') {
    sendJson(res, 200, getOAuthProvidersStatus(req));
    return true;
  }

  if (pathname === '/api/auth/session' && method === 'GET') {
    const csrfToken = session?.csrfToken || ensurePreAuthCsrfCookie(req, res);
    const profileRow = session ? await upsertPlayerProfileFromSession(session) : null;
    sendJson(res, 200, {
      ok: true,
      authenticated: Boolean(session),
      user: sanitizeSessionForClient(session, profileRow),
      csrfToken,
    });
    return true;
  }

  if (pathname === '/api/auth/admin-key' && method === 'POST') {
    const rl = checkRateLimit(req, res, {
      bucket: 'auth_admin',
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, {
        ok: false,
        error: `Limite de tentativas atingido. Tente novamente em ${rl.retryAfterSec}s.`,
      });
      return true;
    }

    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }

    const ctCheck = requireJsonContentType(req);
    if (!ctCheck.ok) {
      sendJson(res, 415, { ok: false, error: ctCheck.error });
      return true;
    }

    const parsed = await readJsonBodySafe(req, 4096);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, error: parsed.error });
      return true;
    }

    const extraErr = rejectUnexpectedKeys(parsed.data, ['apiKey']);
    if (extraErr) {
      sendJson(res, 400, { ok: false, error: extraErr });
      return true;
    }

    const apiKey = sanitizeText(parsed.data.apiKey, { min: 8, max: 256 });
    if (!apiKey) {
      sendJson(res, 400, { ok: false, error: 'Formato de API Key inválido.' });
      return true;
    }

    const check = checkStaffKey(apiKey);
    if (check === 'unconfigured') {
      sendJson(res, 503, { ok: false, error: 'STAFF_API_KEY não configurada no servidor.' });
      return true;
    }
    if (check !== 'ok') {
      await recordSecurityAudit({
        eventType: 'LOGIN_ADMIN_FAILED',
        ip: clientIp,
        userAgent: clientUa,
        details: 'Tentativa com STAFF_API_KEY inválida',
      });
      sendJson(res, 401, { ok: false, error: 'API Key administrativa inválida.' });
      return true;
    }

    const newSession = setSessionCookie(req, res, {
      accountKey: 'admin:staff-key',
      role: 'admin',
      staffVerified: true,
      provider: 'admin_key',
      providerId: 'staff-key',
      nickname: 'Admin MCB',
      avatarUrl: null,
      steamId: null,
      discordId: null,
    });

    await recordSecurityAudit({
      eventType: 'LOGIN_ADMIN_SUCCESS',
      accountKey: newSession.accountKey,
      ip: clientIp,
      userAgent: clientUa,
      details: 'Sessão HttpOnly emitida via STAFF_API_KEY',
    });

    const profileRow = await upsertPlayerProfileFromSession(newSession);
    sendJson(res, 200, {
      ok: true,
      user: sanitizeSessionForClient(newSession, profileRow),
      csrfToken: newSession.csrfToken,
    });
    return true;
  }

  if (pathname === '/api/auth/logout' && method === 'POST') {
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }
    if (session?.jti) {
      await revokeSessionJti(session.jti, session.exp);
      await recordSecurityAudit({
        eventType: 'LOGOUT',
        accountKey: session.accountKey,
        ip: clientIp,
        userAgent: clientUa,
      });
    }
    clearSessionCookies(req, res);
    sendJson(res, 200, { ok: true });
    return true;
  }

  if (pathname === '/api/auth/exchange' && method === 'GET') {
    const rl = checkRateLimit(req, res, {
      bucket: 'auth_oauth',
      limit: 20,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Muitas tentativas de login. Aguarde.' });
      return true;
    }

    const ticket = url.searchParams.get('ticket') || '';
    const profile = consumeAuthTicket(ticket);
    if (!profile) {
      sendJson(res, 401, { ok: false, error: 'Ticket de autenticação inválido ou expirado.' });
      return true;
    }

    const accountKey = `${profile.provider}:${profile.providerId}`;
    const newSession = setSessionCookie(req, res, {
      accountKey,
      role: profile.isAdmin ? 'admin' : 'player',
      staffVerified: Boolean(profile.isAdmin),
      provider: profile.provider,
      providerId: profile.providerId,
      nickname: profile.nickname,
      avatarUrl: profile.avatarUrl || null,
      steamId: profile.provider === 'steam' ? profile.providerId : null,
      discordId: profile.provider === 'discord' ? profile.providerId : null,
    });

    const profileRow = await upsertPlayerProfileFromSession(newSession);
    await recordSecurityAudit({
      eventType: 'LOGIN_OAUTH_SUCCESS',
      accountKey: newSession.accountKey,
      ip: clientIp,
      userAgent: clientUa,
      details: `Provider=${profile.provider} Role=${newSession.role}`,
    });
    sendJson(res, 200, {
      ok: true,
      profile,
      user: sanitizeSessionForClient(newSession, profileRow),
      csrfToken: newSession.csrfToken,
    });
    return true;
  }

  if (pathname === '/api/auth/discord/callback' && method === 'GET') {
    const target = await handleDiscordCallback(req, url);
    sendRedirect(res, target);
    return true;
  }

  if (pathname === '/api/auth/discord' && method === 'GET') {
    const rl = checkRateLimit(req, res, {
      bucket: 'auth_oauth',
      limit: 20,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Muitas tentativas de login.' });
      return true;
    }
    const { redirectUrl } = buildDiscordLoginRedirect(req);
    sendRedirect(res, redirectUrl);
    return true;
  }

  if (pathname === '/api/auth/steam/callback' && method === 'GET') {
    const target = await handleSteamCallback(req, url);
    sendRedirect(res, target);
    return true;
  }

  if (pathname === '/api/auth/steam' && method === 'GET') {
    const rl = checkRateLimit(req, res, {
      bucket: 'auth_oauth',
      limit: 20,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Muitas tentativas de login.' });
      return true;
    }
    sendRedirect(res, buildSteamLoginRedirect(req));
    return true;
  }

  // =========================
  // SINCRONIZAÇÃO DO JOGADOR (AUTENTICADA + ANTI-IDOR)
  // =========================
  if (pathname === '/api/player/link-code' && method === 'POST') {
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Faça login para gerar um código de vinculação.' });
      return true;
    }
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }
    const rl = checkRateLimit(req, res, {
      bucket: 'player_sync',
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Aguarde antes de gerar outro código.' });
      return true;
    }

    // Usa EXCLUSIVAMENTE a identidade verificada do cookie HttpOnly (Anti-IDOR)
    const result = await generatePlayerLinkCode({
      accountKey: session.accountKey,
      provider: session.provider,
      providerId: session.providerId,
    });
    sendJson(res, result.ok ? 200 : 400, result);
    return true;
  }

  if (pathname === '/api/player/profile' && (method === 'PATCH' || method === 'POST')) {
    if (!session) {
      sendJson(res, 401, { ok: false, error: 'Autenticação obrigatória.' });
      return true;
    }
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }
    const parsed = await readJsonBodySafe(req, 4096);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, error: parsed.error });
      return true;
    }
    const extraErr = rejectUnexpectedKeys(parsed.data, ['favoriteWeapon']);
    if (extraErr) {
      sendJson(res, 400, { ok: false, error: extraErr });
      return true;
    }
    const favoriteWeapon = sanitizeText(parsed.data.favoriteWeapon, { min: 2, max: 80 });
    if (!favoriteWeapon) {
      sendJson(res, 400, { ok: false, error: 'Nome da arma favorita inválido.' });
      return true;
    }
    await upsertPlayerProfileFromSession(session);
    const updatedRow = await updatePlayerFavoriteWeaponDb(session.accountKey, favoriteWeapon);
    sendJson(res, 200, {
      ok: true,
      user: sanitizeSessionForClient(session, updatedRow),
    });
    return true;
  }

  if (pathname === '/api/player/sync' && method === 'POST') {
    if (!session) {
      sendJson(res, 401, { ok: false, linked: false, error: 'Faça login para sincronizar.' });
      return true;
    }
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, linked: false, error: csrf.error });
      return true;
    }
    const rl = checkRateLimit(req, res, {
      bucket: 'player_sync',
      limit: 20,
      windowMs: 5 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, linked: false, error: 'Muitas sincronizações seguidas. Aguarde.' });
      return true;
    }

    const parsed = await readJsonBodySafe(req, 4096);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, linked: false, error: parsed.error });
      return true;
    }
    const extraErr = rejectUnexpectedKeys(parsed.data, ['force']);
    if (extraErr) {
      sendJson(res, 400, { ok: false, linked: false, error: extraErr });
      return true;
    }

    try {
      // Usa EXCLUSIVAMENTE os dados da sessão assinada (Anti-IDOR)
      const result = await syncPlayerWithGameServer({
        accountKey: session.accountKey,
        provider: session.provider,
        providerId: session.providerId,
        steamId: session.steamId || undefined,
        discordId: session.discordId || undefined,
        force: Boolean(parsed.data.force),
      });
      sendJson(res, result.ok ? 200 : 502, result);
    } catch (err) {
      sendJson(res, 500, { ok: false, linked: false, error: safePublicError('player-sync', err) });
    }
    return true;
  }

  // =========================
  // TICKETS NO BACKEND (SQLITE + RBAC + ANTI-IDOR + CSRF)
  // =========================
  if (pathname === '/api/tickets' && method === 'GET') {
    const result = await listTicketsForSession(session);
    sendJson(res, result.status, result);
    return true;
  }

  if (pathname === '/api/tickets' && method === 'POST') {
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }
    const rl = checkRateLimit(req, res, {
      bucket: 'tickets_write',
      limit: 15,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Limite de abertura de tickets atingido. Aguarde.' });
      return true;
    }
    const parsed = await readJsonBodySafe(req, 16384);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, error: parsed.error });
      return true;
    }
    const result = await createTicketForSession(session, parsed.data);
    sendJson(res, result.status, result);
    return true;
  }

  if (pathname === '/api/tickets/reply' && method === 'POST') {
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }
    const rl = checkRateLimit(req, res, {
      bucket: 'tickets_write',
      limit: 25,
      windowMs: 10 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Muitas mensagens em sequência. Aguarde.' });
      return true;
    }
    const parsed = await readJsonBodySafe(req, 16384);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, error: parsed.error });
      return true;
    }
    const result = await replyTicketForSession(session, parsed.data);
    sendJson(res, result.status, result);
    return true;
  }

  if (pathname === '/api/tickets/status' && (method === 'PATCH' || method === 'POST')) {
    const csrf = verifyCsrf(req, session);
    if (!csrf.ok) {
      sendJson(res, 403, { ok: false, error: csrf.error });
      return true;
    }
    const parsed = await readJsonBodySafe(req, 4096);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, error: parsed.error });
      return true;
    }
    const result = await updateTicketStatusForSession(session, parsed.data);
    sendJson(res, result.status, result);
    return true;
  }

  // =========================
  // ÁREA RESTRITA DA STAFF & RCON (RBAC + CSRF + RATE LIMIT)
  // =========================
  if (pathname === '/api/staff-logs' && method === 'GET') {
    const auth = isStaffAuthorized(req, session);
    if (!auth.ok) {
      sendJson(res, auth.status, { error: auth.error });
      return true;
    }
    try {
      const force = url.searchParams.get('force') === '1';
      sendJson(res, 200, await getStaffLogs(force));
    } catch (err) {
      sendJson(res, 500, { error: safePublicError('staff-logs', err) });
    }
    return true;
  }

  if (pathname === '/api/staff/console-logs' && method === 'GET') {
    const auth = isStaffAuthorized(req, session);
    if (!auth.ok) {
      sendJson(res, auth.status, { error: auth.error });
      return true;
    }
    try {
      const force = url.searchParams.get('force') === '1';
      sendJson(res, 200, await getStaffConsoleAndCrashData(force));
    } catch (err) {
      sendJson(res, 500, { error: safePublicError('staff-console', err) });
    }
    return true;
  }

  if (pathname.startsWith('/api/rcon/')) {
    const auth = isStaffAuthorized(req, session);
    if (!auth.ok) {
      sendJson(res, auth.status, { ok: false, error: auth.error });
      return true;
    }

    if (pathname === '/api/rcon/status' && method === 'GET') {
      sendJson(res, 200, await testRconConnection());
      return true;
    }

    if (method !== 'POST') {
      sendJson(res, 405, { ok: false, error: 'Método não permitido.' });
      return true;
    }

    if (auth.mode === 'session') {
      const csrf = verifyCsrf(req, session);
      if (!csrf.ok) {
        sendJson(res, 403, { ok: false, error: csrf.error });
        return true;
      }
    }

    const rl = checkRateLimit(req, res, {
      bucket: 'rcon_actions',
      limit: 30,
      windowMs: 5 * 60 * 1000,
    });
    if (!rl.ok) {
      sendJson(res, 429, { ok: false, error: 'Limite de comandos RCON atingido. Aguarde.' });
      return true;
    }

    const parsed = await readJsonBodySafe(req, 8192);
    if (!parsed.ok) {
      sendJson(res, parsed.status, { ok: false, error: parsed.error });
      return true;
    }

    let result = { ok: false, error: 'Rota RCON inválida.' };

    if (pathname === '/api/rcon/ban') {
      const extraErr = rejectUnexpectedKeys(parsed.data, ['guid', 'durationSeconds', 'reason']);
      if (extraErr) {
        sendJson(res, 400, { ok: false, error: extraErr });
        return true;
      }
      const guid = sanitizeText(parsed.data.guid, { min: 6, max: 64 });
      const reason = sanitizeText(parsed.data.reason ?? '', { min: 0, max: 160 }) || 'Violação das regras MCB';
      const durationSeconds = Number(parsed.data.durationSeconds || 0);
      if (!guid || !Number.isFinite(durationSeconds) || durationSeconds < 0) {
        sendJson(res, 400, { ok: false, error: 'GUID ou duração de banimento inválidos.' });
        return true;
      }
      result = await rconBanPlayer({ guid, durationSeconds, reason });
    } else if (pathname === '/api/rcon/unban') {
      const extraErr = rejectUnexpectedKeys(parsed.data, ['guid']);
      if (extraErr) {
        sendJson(res, 400, { ok: false, error: extraErr });
        return true;
      }
      const guid = sanitizeText(parsed.data.guid, { min: 6, max: 64 });
      if (!guid) {
        sendJson(res, 400, { ok: false, error: 'GUID inválido.' });
        return true;
      }
      result = await rconUnbanPlayer({ guid });
    } else if (pathname === '/api/rcon/kick') {
      const extraErr = rejectUnexpectedKeys(parsed.data, ['guid']);
      if (extraErr) {
        sendJson(res, 400, { ok: false, error: extraErr });
        return true;
      }
      const guid = sanitizeText(parsed.data.guid, { min: 6, max: 64 });
      if (!guid) {
        sendJson(res, 400, { ok: false, error: 'GUID inválido.' });
        return true;
      }
      result = await rconKickPlayer({ guid });
    } else if (pathname === '/api/rcon/announce') {
      const extraErr = rejectUnexpectedKeys(parsed.data, ['target', 'mode', 'message']);
      if (extraErr) {
        sendJson(res, 400, { ok: false, error: extraErr });
        return true;
      }
      const target = String(parsed.data.target || 'ALL').toUpperCase();
      const mode = String(parsed.data.mode || 'CHAT').toUpperCase();
      const message = sanitizeText(parsed.data.message, { min: 1, max: 200 });
      if (
        !message ||
        !['ALL', 'UK', 'RUS'].includes(target) ||
        !['CHAT', 'POPUP', 'BOTH'].includes(mode)
      ) {
        sendJson(res, 400, { ok: false, error: 'Parâmetros de anúncio inválidos.' });
        return true;
      }
      result = await rconSendAnnouncement({ target, mode, message });
    }

    sendJson(res, result.ok ? 200 : 502, result);
    return true;
  }

  sendJson(res, 404, { ok: false, error: 'Endpoint de API não encontrado.' });
  return true;
}
