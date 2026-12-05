import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getStaffLogs } from './killfeedService.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LINKS_DB_PATH = path.resolve(__dirname, '../.mcb-player-links.json');
const CODE_TTL_MS = 15 * 60 * 1000;

function nowBrasilia() {
  return new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function readLinksDb() {
  try {
    if (!fs.existsSync(LINKS_DB_PATH)) {
      return { links: {}, pendingCodes: {} };
    }
    const parsed = JSON.parse(fs.readFileSync(LINKS_DB_PATH, 'utf8'));
    return {
      links: parsed?.links && typeof parsed.links === 'object' ? parsed.links : {},
      pendingCodes:
        parsed?.pendingCodes && typeof parsed.pendingCodes === 'object' ? parsed.pendingCodes : {},
    };
  } catch {
    return { links: {}, pendingCodes: {} };
  }
}

function writeLinksDb(db) {
  try {
    fs.writeFileSync(LINKS_DB_PATH, JSON.stringify(db, null, 2), 'utf8');
  } catch {
    // falha silenciosa caso ambiente seja somente leitura
  }
}

function pruneExpiredCodes(db) {
  const now = Date.now();
  let changed = false;
  for (const [code, entry] of Object.entries(db.pendingCodes)) {
    if (!entry || entry.expiresAt < now) {
      delete db.pendingCodes[code];
      changed = true;
    }
  }
  return changed;
}

function maskGuid(guid) {
  if (!guid || guid.length < 14) return guid || null;
  return `${guid.slice(0, 8)}...${guid.slice(-6)}`;
}

export function generatePlayerLinkCode({ accountKey, provider, providerId }) {
  if (!accountKey || typeof accountKey !== 'string') {
    return { ok: false, error: 'Conta inválida para gerar código de vinculação.' };
  }

  const db = readLinksDb();
  pruneExpiredCodes(db);

  // Remove códigos antigos da mesma conta
  for (const [code, entry] of Object.entries(db.pendingCodes)) {
    if (entry.accountKey === accountKey) {
      delete db.pendingCodes[code];
    }
  }

  const suffix = String(crypto.randomInt(1000, 9999));
  const code = `MCB-${suffix}`;
  const now = Date.now();

  db.pendingCodes[code] = {
    accountKey,
    provider: provider || 'local',
    providerId: providerId || '',
    createdAt: now,
    expiresAt: now + CODE_TTL_MS,
  };

  writeLinksDb(db);

  return {
    ok: true,
    code,
    command: `!vincular ${code}`,
    expiresInMinutes: 15,
  };
}

export async function syncPlayerWithGameServer({
  accountKey,
  provider,
  providerId,
  steamId,
  discordId,
  force = false,
}) {
  if (!accountKey || typeof accountKey !== 'string') {
    return { ok: false, linked: false, error: 'Conta de jogador não informada.' };
  }

  const db = readLinksDb();
  let dbDirty = pruneExpiredCodes(db);

  // Leitura 100% read-only do servidor via killfeedService (apenas interno no backend)
  const serverData = await getStaffLogs(Boolean(force));
  if (!serverData || serverData.error) {
    return {
      ok: false,
      linked: Boolean(db.links[accountKey]),
      error: serverData?.error || 'Não foi possível consultar os logs do servidor no momento.',
    };
  }

  const sessionPlayers = serverData.sessionPlayers || [];
  const chatMessages = serverData.chatMessages || [];
  let link = db.links[accountKey] || null;
  let justLinked = false;

  // 1) Vinculação automática por SteamID64 (Platform ID no console.log do Arma Reforger)
  const effectiveSteamId = steamId || (provider === 'steam' ? providerId : null);
  if (!link && effectiveSteamId) {
    const steamMatch = sessionPlayers.find(
      (sp) => sp.platformId && String(sp.platformId).trim() === String(effectiveSteamId).trim()
    );
    if (steamMatch && steamMatch.bohemiaGuid) {
      link = {
        bohemiaGuid: steamMatch.bohemiaGuid,
        inGameNick: steamMatch.playerName,
        steamId: String(effectiveSteamId),
        discordId: discordId || null,
        linkedVia: 'steam_auto',
        linkedAtBrasilia: nowBrasilia(),
      };
      db.links[accountKey] = link;
      dbDirty = true;
      justLinked = true;
    }
  }

  // 2) Vinculação por código !vincular MCB-XXXX enviado no chat do jogo (Discord ou Console)
  if (!link) {
    const activeCodeEntry = Object.entries(db.pendingCodes).find(
      ([, entry]) => entry.accountKey === accountKey && entry.expiresAt >= Date.now()
    );

    if (activeCodeEntry) {
      const [expectedCode] = activeCodeEntry;
      const upperCode = expectedCode.toUpperCase();

      const chatMatch = chatMessages.find(
        (m) =>
          m.uid &&
          typeof m.message === 'string' &&
          m.message.toUpperCase().includes(upperCode)
      );

      if (chatMatch) {
        link = {
          bohemiaGuid: chatMatch.uid,
          inGameNick: chatMatch.playerName,
          steamId: effectiveSteamId || null,
          discordId: discordId || (provider === 'discord' ? providerId : null),
          linkedVia: 'chat_code',
          linkedAtBrasilia: nowBrasilia(),
        };
        db.links[accountKey] = link;
        delete db.pendingCodes[expectedCode];
        dbDirty = true;
        justLinked = true;
      }
    }
  }

  if (dbDirty) {
    writeLinksDb(db);
  }

  // Caso ainda não esteja vinculado, informa se já há código ativo
  if (!link) {
    const existingPending = Object.entries(db.pendingCodes).find(
      ([, entry]) => entry.accountKey === accountKey && entry.expiresAt >= Date.now()
    );
    return {
      ok: true,
      linked: false,
      justLinked: false,
      syncedAtBrasilia: nowBrasilia(),
      pendingCode: existingPending ? existingPending[0] : null,
      pendingCommand: existingPending ? `!vincular ${existingPending[0]}` : null,
      hint: effectiveSteamId
        ? 'Sua Steam ainda não apareceu na sessão atual do servidor. Entre no servidor MCB e clique em Sincronizar (ou use um código !vincular no chat do jogo).'
        : 'Gere um código de vinculação abaixo e envie no chat dentro do servidor MCB para ligar sua conta ao jogo.',
    };
  }

  // Jogador vinculado: busca estatísticas reais da sessão atual pelo Bohemia GUID
  const livePlayer =
    sessionPlayers.find((sp) => sp.bohemiaGuid === link.bohemiaGuid) || null;

  if (livePlayer && livePlayer.playerName && livePlayer.playerName !== link.inGameNick) {
    link.inGameNick = livePlayer.playerName;
    db.links[accountKey] = link;
    writeLinksDb(db);
  }

  const factionCode = livePlayer?.factionCode || 'NONE';
  const factionLabel =
    factionCode === 'RUS'
      ? 'RUS — Rússia'
      : factionCode === 'UK'
      ? 'UK — Ucrânia'
      : null;

  return {
    ok: true,
    linked: true,
    justLinked,
    linkedVia: link.linkedVia,
    linkedAtBrasilia: link.linkedAtBrasilia,
    syncedAtBrasilia: nowBrasilia(),
    inGameNick: livePlayer?.playerName || link.inGameNick,
    bohemiaGuidMasked: maskGuid(link.bohemiaGuid),
    sessionFolder: serverData.sessionFolder || null,
    inCurrentSession: Boolean(livePlayer),
    status: livePlayer?.status || 'offline',
    lastSeenTime: livePlayer?.lastSeenTime || 'Fora da sessão atual',
    factionCode,
    faction: factionLabel,
    kills: livePlayer?.kills ?? 0,
    deaths: livePlayer?.deaths ?? 0,
    teamkills: livePlayer?.teamkills ?? 0,
    headshots: livePlayer?.headshots ?? 0,
    longestKillM: livePlayer?.longestKillM ?? 0,
  };
}
