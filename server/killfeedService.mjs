import crypto from 'node:crypto';
import { loadLocalEnv } from './envLoader.mjs';

const DAMAGE_LABELS = {
  KINETIC: 'Disparo Balístico',
  FRAGMENTATION: 'Estilhaços / Artilharia',
  EXPLOSIVE: 'Explosão / Granada',
  BLEEDING: 'Hemorragia',
  REGENERATION: 'Sangramento Crítico',
  FIRE: 'Incendiário',
  INCENDIARY: 'Termobárico',
  MELEE: 'Corpo a Corpo',
  COLLISION: 'Colisão / Veículo',
};

const HITZONE_LABELS = {
  Head: 'Cabeça',
  Neck: 'Pescoço',
  Chest: 'Tórax',
  Abdomen: 'Abdômen',
  Pelvis: 'Pelve',
  Hips: 'Quadril',
  LArm: 'Braço Esq.',
  RArm: 'Braço Dir.',
  LForearm: 'Antebraço Esq.',
  RForearm: 'Antebraço Dir.',
  LHand: 'Mão Esq.',
  RHand: 'Mão Dir.',
  LThigh: 'Coxa Esq.',
  RThigh: 'Coxa Dir.',
  LCalf: 'Panturrilha Esq.',
  RCalf: 'Panturrilha Dir.',
  LFoot: 'Pé Esq.',
  RFoot: 'Pé Dir.',
};

const FACTION_JOIN_REGEX =
  /INFO: Faction: player (.+?) \(playerID = \d+ \| UUID = ([0-9a-f-]+)\) has joined faction .*?\(([A-Za-z0-9_-]+)\)/;

const CHAT_LOG_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+SCRIPT\s*:\s+\[GM Tools\]\[ChatMonitor\]\[Log\] Svr:'.*?' \| SenderID:(\d+) \| Name:'(.*?)' \| UID:'(.*?)' \| Chan:'(.*?)' \| Msg:'(.*)'\s*$/;

const CHAT_CHANNELS = {
  Global: { code: 'GLOBAL', label: 'Geral' },
  Faction: { code: 'TEAM', label: 'Equipe' },
  Group: { code: 'SQUAD', label: 'Esquadrão' },
  Local: { code: 'LOCAL', label: 'Local' },
};

function utcTimeToBrasilia(utcTimeStr) {
  if (!utcTimeStr) return utcTimeStr;
  const parts = utcTimeStr.split(':');
  if (parts.length !== 3) return utcTimeStr;
  const utcHour = parseInt(parts[0], 10);
  if (Number.isNaN(utcHour)) return utcTimeStr;
  const brtHour = (utcHour - 3 + 24) % 24;
  return `${String(brtHour).padStart(2, '0')}:${parts[1]}:${parts[2]}`;
}

function formatUnixBrasilia(unixSeconds) {
  if (!unixSeconds || unixSeconds <= 0) return null;
  try {
    return new Date(unixSeconds * 1000).toLocaleString('pt-BR', {
      timeZone: 'America/Sao_Paulo',
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return null;
  }
}

function normalizeFaction(rawFaction) {
  const code = (rawFaction || '').toUpperCase();
  if (
    code === 'US' ||
    code === 'UK' ||
    code === 'AFU' ||
    code === 'UA' ||
    code === 'NATO' ||
    code === 'CDF'
  ) {
    return { code: 'UK', label: 'Ucrânia (UK)' };
  }
  if (
    code === 'USSR' ||
    code === 'RUS' ||
    code === 'RU' ||
    code === 'AFRF' ||
    code.includes('AFRF')
  ) {
    return { code: 'RUS', label: 'Rússia (RUS)' };
  }
  return { code: code || 'OUTRO', label: rawFaction || 'Independente' };
}

const PVP_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+SCRIPT\s*:\s+INFO: KILL ([A-Z_]+): (.+?) \(playerID = \d+ \| UUID = ([0-9a-f-]+)\) from ([A-Za-z0-9_-]+) faction at <[^>]+> was killed by (.+?) \(playerID = \d+ \| UUID = ([0-9a-f-]+)\) from ([A-Za-z0-9_-]+) faction.*?\[([0-9.]+)m away from the corpse\](?:\. With last inflicted damage type ([A-Z_]+) to the '([^']+)' hit zone)?/;

const ENV_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+SCRIPT\s*:\s+INFO: KILL ([A-Z_]+): (.+?) \(playerID = \d+ \| UUID = ([0-9a-f-]+)\) from ([A-Za-z0-9_-]+) faction at <[^>]+> was killed by AI(?:\s+With last inflicted damage type ([A-Z_]+) to the '([^']+)' hit zone)?/;

const AUTH_PLAYER_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+BACKEND\s*:\s+Authenticated player:\s+rplIdentity=(0x[0-9a-fA-F]+)\s+identityId=([0-9a-f-]+)\s+name=(.+)$/;

const BE_PLATFORM_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+DEFAULT\s*:\s+BattlEye Server: Setting GUID for player identity=(0x[0-9a-fA-F]+), GUID=(\S+)$/;

const BE_GUID_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+DEFAULT\s*:\s+BattlEye Server: 'Player #(\d+) (.+) - BE GUID: ([0-9a-fA-F]+)'$/;

const UPDATING_PLAYER_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+NETWORK\s*:\s+### Updating player: PlayerId=\d+, Name=(.+), rplIdentity=(0x[0-9a-fA-F]+), IdentityId=([0-9a-f-]+)$/;

const SAT_JOIN_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+SCRIPT\s*:\s+ServerAdminTools \| Event serveradmintools_player_joined \| player: (.+), identity: ([0-9a-f-]+)$/;

const BE_DISCONNECT_REGEX =
  /^(\d{2}:\d{2}:\d{2})\.\d+\s+DEFAULT\s*:\s+BattlEye Server: 'Player #(\d+) (.+) disconnected'$/;

function parseConsoleKillFeed(logText, logFolderDateStr) {
  const events = [];
  const playerStatsMap = new Map();
  const connectionEvents = [];
  const identityByGuid = new Map();
  const identityByName = new Map();
  const identityByRpl = new Map();
  const identityByBeSlot = new Map();
  const sessionRosterMap = new Map();
  const factionByUuid = new Map();
  const chatRaw = [];

  const upsertIdentity = ({ name, rpl, bohemiaGuid, beGuid, platformId, beSlot, isNewAuth = false }) => {
    const cleanName = name ? name.trim() : '';
    let prev = null;
    if (bohemiaGuid) {
      prev = identityByGuid.get(bohemiaGuid) || null;
    } else if (!isNewAuth) {
      prev =
        (rpl && identityByRpl.get(rpl)) ||
        (beSlot && identityByBeSlot.get(beSlot)) ||
        (cleanName && identityByName.get(cleanName)) ||
        null;
    }

    // Nunca mistura dados entre dois Bohemia GUIDs diferentes (rpl/beSlot são reciclados no Arma)
    if (prev && bohemiaGuid && prev.bohemiaGuid && prev.bohemiaGuid !== bohemiaGuid) {
      prev = null;
    }

    const base = prev || {};
    const merged = {
      name: cleanName || base.name || 'Desconhecido',
      rpl: rpl || base.rpl || null,
      bohemiaGuid: bohemiaGuid || base.bohemiaGuid || null,
      beGuid: beGuid || base.beGuid || null,
      platformId: platformId || base.platformId || null,
      beSlot: beSlot || base.beSlot || null,
    };

    if (merged.bohemiaGuid) identityByGuid.set(merged.bohemiaGuid, merged);
    if (merged.name) identityByName.set(merged.name, merged);
    if (rpl) identityByRpl.set(rpl, merged);
    if (beSlot) identityByBeSlot.set(beSlot, merged);
    return merged;
  };

  let afuKills = 0;
  let afrfKills = 0;
  let totalHeadshots = 0;
  let totalTeamkills = 0;
  let longestShot = { distanceM: 0, killer: null, victim: null };

  const ensurePlayer = (uuid, name, factionObj) => {
    if (!playerStatsMap.has(uuid)) {
      playerStatsMap.set(uuid, {
        uuid,
        nickname: name,
        factionCode: factionObj.code,
        factionLabel: factionObj.label,
        kills: 0,
        deaths: 0,
        teamkills: 0,
        headshots: 0,
        longestKillM: 0,
      });
    } else {
      const existing = playerStatsMap.get(uuid);
      existing.nickname = name;
      existing.factionCode = factionObj.code;
      existing.factionLabel = factionObj.label;
    }
    return playerStatsMap.get(uuid);
  };

  const lines = logText.split(/\r?\n/);
  let seq = 0;
  let connSeq = 0;

  for (const line of lines) {
    // 1. Eventos de Autenticação, GUID e Conexão/Desconexão
    if (
      line.includes('Authenticated player:') ||
      line.includes('BattlEye Server:') ||
      line.includes('### Updating player:') ||
      line.includes('serveradmintools_player_joined')
    ) {
      const authMatch = line.match(AUTH_PLAYER_REGEX);
      if (authMatch) {
        const [, , rpl, bohemiaGuid, name] = authMatch;
        upsertIdentity({ name, rpl: rpl.toLowerCase(), bohemiaGuid, isNewAuth: true });
        continue;
      }

      const platMatch = line.match(BE_PLATFORM_REGEX);
      if (platMatch) {
        const [, , rpl, platformId] = platMatch;
        upsertIdentity({ rpl: rpl.toLowerCase(), platformId });
        continue;
      }

      const beGuidMatch = line.match(BE_GUID_REGEX);
      if (beGuidMatch) {
        const [, , beSlot, name, beGuid] = beGuidMatch;
        const byName = identityByName.get(name.trim());
        if (byName) {
          byName.beGuid = beGuid;
          byName.beSlot = beSlot;
          identityByBeSlot.set(beSlot, byName);
        } else {
          upsertIdentity({ name, beSlot, beGuid });
        }
        continue;
      }

      const updMatch = line.match(UPDATING_PLAYER_REGEX);
      if (updMatch) {
        const [, , name, rpl, bohemiaGuid] = updMatch;
        upsertIdentity({ name, rpl: rpl.toLowerCase(), bohemiaGuid });
        continue;
      }

      const joinMatch = line.match(SAT_JOIN_REGEX);
      if (joinMatch) {
        const [, rawTimeStr, rawName, bohemiaGuid] = joinMatch;
        const timeStr = utcTimeToBrasilia(rawTimeStr);
        const playerName = rawName.trim();
        const idInfo = upsertIdentity({ name: playerName, bohemiaGuid });
        connSeq += 1;
        connectionEvents.push({
          id: `${logFolderDateStr}-conn-${connSeq}`,
          time: timeStr,
          action: 'JOIN',
          playerName,
          bohemiaGuid: idInfo.bohemiaGuid || bohemiaGuid,
          beGuid: idInfo.beGuid,
          platformId: idInfo.platformId,
        });
        sessionRosterMap.set(idInfo.bohemiaGuid || playerName, {
          playerName,
          bohemiaGuid: idInfo.bohemiaGuid || bohemiaGuid,
          beGuid: idInfo.beGuid,
          platformId: idInfo.platformId,
          status: 'online',
          lastSeenTime: timeStr,
        });
        continue;
      }

      const discMatch = line.match(BE_DISCONNECT_REGEX);
      if (discMatch) {
        const [, rawTimeStr, beSlot, rawName] = discMatch;
        const timeStr = utcTimeToBrasilia(rawTimeStr);
        const playerName = rawName.trim();
        const idInfo =
          identityByName.get(playerName) ||
          identityByBeSlot.get(beSlot) || {
            bohemiaGuid: null,
            beGuid: null,
            platformId: null,
          };
        identityByBeSlot.delete(beSlot);
        if (idInfo.rpl) identityByRpl.delete(idInfo.rpl);
        connSeq += 1;
        connectionEvents.push({
          id: `${logFolderDateStr}-conn-${connSeq}`,
          time: timeStr,
          action: 'LEAVE',
          playerName,
          bohemiaGuid: idInfo.bohemiaGuid || null,
          beGuid: idInfo.beGuid || null,
          platformId: idInfo.platformId || null,
        });
        const rosterKey = idInfo.bohemiaGuid || playerName;
        const prevRoster = sessionRosterMap.get(rosterKey);
        sessionRosterMap.set(rosterKey, {
          playerName,
          bohemiaGuid: idInfo.bohemiaGuid || prevRoster?.bohemiaGuid || null,
          beGuid: idInfo.beGuid || prevRoster?.beGuid || null,
          platformId: idInfo.platformId || prevRoster?.platformId || null,
          status: 'offline',
          lastSeenTime: timeStr,
        });
        continue;
      }
    }

    // 2. Mensagens de chat (GM Tools ChatMonitor)
    if (line.includes('[ChatMonitor][Log]')) {
      const chatMatch = line.match(CHAT_LOG_REGEX);
      if (chatMatch) {
        const [, rawTimeStr, senderId, name, uid, chanRaw, msg] = chatMatch;
        const timeStr = utcTimeToBrasilia(rawTimeStr);
        const channel = CHAT_CHANNELS[chanRaw] || { code: 'OTHER', label: chanRaw || 'Outro' };
        chatRaw.push({
          time: timeStr,
          senderId: Number(senderId),
          playerName: name.trim(),
          uid: uid && uid !== 'Unavailable' ? uid : null,
          channelCode: channel.code,
          channelLabel: channel.label,
          message: msg,
        });
      }
      continue;
    }

    // 3. Entrada em facção (mapeia UUID -> UK/RUS para separar o chat por equipe)
    if (line.includes('INFO: Faction: player')) {
      const facMatch = line.match(FACTION_JOIN_REGEX);
      if (facMatch) {
        const [, , uuid, factionKey] = facMatch;
        factionByUuid.set(uuid, normalizeFaction(factionKey));
      }
      continue;
    }

    if (!line.includes('INFO: KILL ')) continue;

    const pvpMatch = line.match(PVP_REGEX);
    if (pvpMatch) {
      const [
        ,
        rawTimeStr,
        rawKind,
        victimName,
        victimUuid,
        victimFactionRaw,
        killerName,
        killerUuid,
        killerFactionRaw,
        distanceStr,
        damageRaw,
        hitZoneRaw,
      ] = pvpMatch;
      const timeStr = utcTimeToBrasilia(rawTimeStr);

      const victimFaction = normalizeFaction(victimFactionRaw);
      const killerFaction = normalizeFaction(killerFactionRaw);
      const distanceM = Number(parseFloat(distanceStr).toFixed(1));
      const isTeamkill =
        rawKind === 'TK' ||
        rawKind === 'FRIENDLY' ||
        (killerFaction.code === victimFaction.code && killerUuid !== victimUuid);
      const isSuicide = killerUuid === victimUuid || rawKind === 'SUICIDE';
      const isHeadshot = hitZoneRaw === 'Head';

      const killerRec = ensurePlayer(killerUuid, killerName.trim(), killerFaction);
      const victimRec = ensurePlayer(victimUuid, victimName.trim(), victimFaction);
      victimRec.deaths += 1;

      if (isTeamkill) {
        totalTeamkills += 1;
        killerRec.teamkills += 1;
      } else if (!isSuicide) {
        killerRec.kills += 1;
        if (isHeadshot) {
          totalHeadshots += 1;
          killerRec.headshots += 1;
        }
        if (distanceM > killerRec.longestKillM) {
          killerRec.longestKillM = distanceM;
        }
        if (distanceM > longestShot.distanceM) {
          longestShot = {
            distanceM,
            killer: killerName.trim(),
            victim: victimName.trim(),
          };
        }
        if (killerFaction.code === 'UK') afuKills += 1;
        if (killerFaction.code === 'RUS') afrfKills += 1;
      }

      seq += 1;
      events.push({
        id: `${logFolderDateStr}-${seq}`,
        time: timeStr,
        kind: isSuicide ? 'SUICIDE' : isTeamkill ? 'TEAMKILL' : 'PVP',
        killerName: killerName.trim(),
        killerUuid,
        killerFactionCode: killerFaction.code,
        killerFaction: killerFaction.label,
        victimName: victimName.trim(),
        victimUuid,
        victimFactionCode: victimFaction.code,
        victimFaction: victimFaction.label,
        distanceM,
        damageType: damageRaw || 'KINETIC',
        damageLabel: DAMAGE_LABELS[damageRaw] || damageRaw || 'Combate',
        hitZone: hitZoneRaw || 'Chest',
        hitZoneLabel: HITZONE_LABELS[hitZoneRaw] || hitZoneRaw || 'Corpo',
        isHeadshot,
        isTeamkill,
      });
      continue;
    }

    const envMatch = line.match(ENV_REGEX);
    if (envMatch) {
      const [, rawTimeStr, , victimName, victimUuid, victimFactionRaw, damageRaw, hitZoneRaw] =
        envMatch;
      const timeStr = utcTimeToBrasilia(rawTimeStr);
      const victimFaction = normalizeFaction(victimFactionRaw);
      const victimRec = ensurePlayer(victimUuid, victimName.trim(), victimFaction);
      victimRec.deaths += 1;

      seq += 1;
      events.push({
        id: `${logFolderDateStr}-${seq}`,
        time: timeStr,
        kind: 'ENVIRONMENT',
        killerName: damageRaw === 'COLLISION' ? 'Acidente / Colisão' : 'Ambiente / IA',
        killerUuid: null,
        killerFactionCode: 'ENV',
        killerFaction: 'Ambiente',
        victimName: victimName.trim(),
        victimUuid,
        victimFactionCode: victimFaction.code,
        victimFaction: victimFaction.label,
        distanceM: null,
        damageType: damageRaw || 'OTHER',
        damageLabel: DAMAGE_LABELS[damageRaw] || 'Baixa em Operação',
        hitZone: hitZoneRaw || '',
        hitZoneLabel: HITZONE_LABELS[hitZoneRaw] || 'Corpo',
        isHeadshot: false,
        isTeamkill: false,
      });
    }
  }

  const topKillers = Array.from(playerStatsMap.values())
    .filter((p) => p.kills > 0 || p.deaths > 0)
    .sort((a, b) => b.kills - a.kills || a.deaths - b.deaths)
    .slice(0, 10);

  const chatMessages = chatRaw
    .slice(-300)
    .map((c, idx) => {
      const fac =
        (c.uid && factionByUuid.get(c.uid)) ||
        (c.uid && playerStatsMap.get(c.uid)
          ? {
              code: playerStatsMap.get(c.uid).factionCode,
              label: playerStatsMap.get(c.uid).factionLabel,
            }
          : null);
      return {
        id: `${logFolderDateStr}-chat-${idx}`,
        ...c,
        factionCode: fac?.code || 'NONE',
        factionLabel: fac?.label || 'Sem equipe',
      };
    })
    .reverse();

  const sessionPlayers = Array.from(sessionRosterMap.values()).map((sp) => {
    const pStats = sp.bohemiaGuid ? playerStatsMap.get(sp.bohemiaGuid) : null;
    const fac = sp.bohemiaGuid ? factionByUuid.get(sp.bohemiaGuid) : null;
    return {
      ...sp,
      factionCode: fac?.code || pStats?.factionCode || 'NONE',
      kills: pStats?.kills ?? 0,
      deaths: pStats?.deaths ?? 0,
      teamkills: pStats?.teamkills ?? 0,
      headshots: pStats?.headshots ?? 0,
      longestKillM: pStats?.longestKillM ?? 0,
    };
  }).sort((a, b) => {
    if (a.status !== b.status) return a.status === 'online' ? -1 : 1;
    return b.lastSeenTime.localeCompare(a.lastSeenTime);
  });

  return {
    sessionFolder: logFolderDateStr,
    summary: {
      totalEvents: events.length,
      afuKills,
      afrfKills,
      totalHeadshots,
      totalTeamkills,
      longestShot,
      totalJoins: connectionEvents.filter((c) => c.action === 'JOIN').length,
      totalLeaves: connectionEvents.filter((c) => c.action === 'LEAVE').length,
    },
    topKillers,
    recentKills: events.slice(-80).reverse(),
    connectionLogs: connectionEvents.slice(-150).reverse(),
    sessionPlayers,
    chatMessages,
  };
}

let cachedKillfeed = null;
let cachedAt = 0;
let cachedLogDir = null;
let cachedLogDirAt = 0;
let inflightKillfeed = null;

const KILLFEED_CACHE_TTL_MS = 10000;
const LOG_DIR_CACHE_TTL_MS = 60000;

async function resolveLatestLogDir(baseApiUrl, headers, force) {
  const now = Date.now();
  if (!force && cachedLogDir && now - cachedLogDirAt < LOG_DIR_CACHE_TTL_MS) {
    return cachedLogDir;
  }
  const res = await fetch(`${baseApiUrl}/files/list?directory=%2Fprofile%2Flogs`, { headers });
  if (!res.ok) {
    throw new Error(`Falha ao listar /profile/logs (HTTP ${res.status})`);
  }
  const json = await res.json();
  const dirs = (json.data || [])
    .map((item) => item.attributes)
    .filter((attr) => !attr.is_file && attr.name.startsWith('logs_'))
    .sort((a, b) => new Date(b.modified_at) - new Date(a.modified_at));

  if (!dirs.length) {
    throw new Error('Nenhum diretório ativo de logs encontrado no servidor.');
  }
  cachedLogDir = dirs[0].name;
  cachedLogDirAt = now;
  return cachedLogDir;
}

async function fetchKillfeedOnce(force = false) {
  loadLocalEnv();
  const panelUrl = (process.env.RAZEHOST_PANEL_URL || 'https://painel.razehost.com.br').replace(
    /\/+$/,
    ''
  );
  const serverId = process.env.RAZEHOST_SERVER_ID || '758ff45d';
  const apiKey = process.env.RAZEHOST_API_KEY;

  if (!apiKey || apiKey === 'COLE_SUA_CHAVE_PTLC_AQUI') {
    return {
      configured: false,
      error: 'Chave RAZEHOST_API_KEY não configurada no arquivo .env.',
      recentKills: [],
      topKillers: [],
      summary: null,
    };
  }

  const baseApiUrl = `${panelUrl}/api/client/servers/${serverId}`;
  const headers = {
    Authorization: `Bearer ${apiKey}`,
    Accept: 'application/json',
  };

  let logDirName = await resolveLatestLogDir(baseApiUrl, headers, force);
  let dlRes = await fetch(
    `${baseApiUrl}/files/download?file=${encodeURIComponent(`/profile/logs/${logDirName}/console.log`)}`,
    { headers }
  );

  if (!dlRes.ok) {
    logDirName = await resolveLatestLogDir(baseApiUrl, headers, true);
    dlRes = await fetch(
      `${baseApiUrl}/files/download?file=${encodeURIComponent(`/profile/logs/${logDirName}/console.log`)}`,
      { headers }
    );
  }

  if (!dlRes.ok) {
    throw new Error(`Não foi possível obter URL do console.log (HTTP ${dlRes.status})`);
  }

  const dlJson = await dlRes.json();
  const signedUrl = dlJson.attributes?.url;
  if (!signedUrl) {
    throw new Error('URL assinada de leitura ausente na resposta da RazeHost.');
  }

  const fileRes = await fetch(signedUrl);
  if (!fileRes.ok) {
    throw new Error(`Erro ao ler console.log (HTTP ${fileRes.status})`);
  }

  const logText = await fileRes.text();
  const parsed = parseConsoleKillFeed(logText, logDirName);

  return {
    configured: true,
    syncedAt: new Date().toISOString(),
    ...parsed,
  };
}

async function getFullKillfeed(force = false) {
  const now = Date.now();
  if (!force && cachedKillfeed && now - cachedAt < KILLFEED_CACHE_TTL_MS) {
    return cachedKillfeed;
  }
  if (inflightKillfeed) {
    return inflightKillfeed;
  }

  inflightKillfeed = fetchKillfeedOnce(force)
    .then((result) => {
      cachedKillfeed = result;
      cachedAt = Date.now();
      inflightKillfeed = null;
      return result;
    })
    .catch((err) => {
      inflightKillfeed = null;
      if (cachedKillfeed) {
        return { ...cachedKillfeed, stale: true };
      }
      return {
        configured: true,
        error: err instanceof Error ? err.message : String(err),
        recentKills: [],
        topKillers: [],
        summary: null,
      };
    });

  return inflightKillfeed;
}

// ---------------------------------------------------------------------------
// Camada pública x privada
// Chat, GUIDs e histórico de conexões só saem pelo endpoint da staff.
// ---------------------------------------------------------------------------

export async function getLiveKillfeed(force = false) {
  const full = await getFullKillfeed(force);
  const {
    connectionLogs: _connectionLogs,
    sessionPlayers: _sessionPlayers,
    chatMessages: _chatMessages,
    ...publicData
  } = full;
  if (publicData.summary) {
    const { totalJoins: _j, totalLeaves: _l, ...safeSummary } = publicData.summary;
    publicData.summary = safeSummary;
  }
  return publicData;
}

let cachedAdminFiles = null;
let cachedAdminFilesAt = 0;
const ADMIN_FILES_CACHE_TTL_MS = 15000;

async function readRazeTextGet(baseApiUrl, apiKey, filePath) {
  const res = await fetch(
    `${baseApiUrl}/files/contents?file=${encodeURIComponent(filePath)}`,
    {
      method: 'GET',
      headers: { Authorization: `Bearer ${apiKey}`, Accept: 'text/plain' },
    }
  );
  if (!res.ok) return null;
  return res.text();
}

async function fetchOfficialAdminFilesReadOnly(force = false) {
  const now = Date.now();
  if (!force && cachedAdminFiles && now - cachedAdminFilesAt < ADMIN_FILES_CACHE_TTL_MS) {
    return cachedAdminFiles;
  }

  loadLocalEnv();
  const panelUrl = (process.env.RAZEHOST_PANEL_URL || 'https://painel.razehost.com.br').replace(
    /\/+$/,
    ''
  );
  const serverId = process.env.RAZEHOST_SERVER_ID || '758ff45d';
  const apiKey = process.env.RAZEHOST_API_KEY;
  if (!apiKey || apiKey === 'COLE_SUA_CHAVE_PTLC_AQUI') {
    return { bans: [], moderationHistory: [], onlineMap: {} };
  }

  const baseApiUrl = `${panelUrl}/api/client/servers/${serverId}`;

  // Leituras estritamente GET (somente leitura)
  const [cggBansRaw, cggHistRaw, satCfgRaw, satStatsRaw] = await Promise.all([
    readRazeTextGet(baseApiUrl, apiKey, '/profile/profile/CGG_AdminTools/bans.json').catch(() => null),
    readRazeTextGet(baseApiUrl, apiKey, '/profile/profile/CGG_AdminTools/moderation_history.json').catch(() => null),
    readRazeTextGet(baseApiUrl, apiKey, '/profile/profile/ServerAdminTools_Config.json').catch(() => null),
    readRazeTextGet(baseApiUrl, apiKey, '/profile/profile/ServerAdminTools_Stats.json').catch(() => null),
  ]);

  const bansByGuid = new Map();

  // 1. CGG_AdminTools/bans.json
  if (cggBansRaw) {
    try {
      const parsed = JSON.parse(cggBansRaw);
      const list = Array.isArray(parsed.bans) ? parsed.bans : [];
      for (const b of list) {
        const guid = b.identityId || b.guid || '';
        if (!guid) continue;
        const expiresStr = b.expiresAtUnix > 0 ? `Até ${formatUnixBrasilia(b.expiresAtUnix)}` : 'Permanente';
        bansByGuid.set(guid, {
          guid,
          playerName: b.playerName || 'Desconhecido',
          reason: b.reason || 'Sem motivo registrado',
          bannedBy: b.issuedByName || 'Staff MCB',
          bannedAt: formatUnixBrasilia(b.issuedAtUnix) || '—',
          duration: expiresStr,
          source: 'CGG',
        });
      }
    } catch {
      // ignora erro de parse
    }
  }

  // 2. ServerAdminTools_Config.json -> bans
  if (satCfgRaw) {
    try {
      const parsed = JSON.parse(satCfgRaw);
      const satBans = parsed.bans && typeof parsed.bans === 'object' ? parsed.bans : {};
      for (const [guid, rawLabel] of Object.entries(satBans)) {
        const label = String(rawLabel || '');
        const dashIdx = label.lastIndexOf(' - ');
        const playerName = dashIdx !== -1 ? label.slice(0, dashIdx).trim() : label.trim() || 'Desconhecido';
        const bannedBy = dashIdx !== -1 ? label.slice(dashIdx + 3).trim() : 'ServerAdminTools';

        if (bansByGuid.has(guid)) {
          const existing = bansByGuid.get(guid);
          existing.source = 'CGG + SAT';
        } else {
          bansByGuid.set(guid, {
            guid,
            playerName,
            reason: 'Banimento ativo (ServerAdminTools)',
            bannedBy,
            bannedAt: '—',
            duration: 'Permanente',
            source: 'SAT',
          });
        }
      }
    } catch {
      // ignora erro de parse
    }
  }

  // 3. CGG_AdminTools/moderation_history.json
  const ACTION_TYPES = {
    1: 'AVISO',
    2: 'KICK',
    3: 'BAN',
    4: 'UNBAN',
  };
  let moderationHistory = [];
  if (cggHistRaw) {
    try {
      const parsed = JSON.parse(cggHistRaw);
      const recs = Array.isArray(parsed.records) ? parsed.records : [];
      // Deduplica registros duplicados gerados no mesmo segundo/alvo e pega os mais recentes
      const seen = new Set();
      moderationHistory = recs
        .slice()
        .reverse()
        .filter((r) => {
          const dedupeKey = `${r.identityId}-${r.actionType}-${r.issuedByName}-${Math.floor((r.issuedAtUnix || 0) / 10)}`;
          if (seen.has(dedupeKey)) return false;
          seen.add(dedupeKey);
          return true;
        })
        .slice(0, 60)
        .map((r) => ({
          id: `cgg-hist-${r.id}`,
          timestamp: formatUnixBrasilia(r.issuedAtUnix) || '—',
          adminNick: r.issuedByName || 'Staff',
          actionType: ACTION_TYPES[r.actionType] || `AÇÃO #${r.actionType}`,
          targetNick: r.playerName || 'Desconhecido',
          targetGuid: r.identityId || null,
          reason: r.detailText || 'Sem detalhes',
          duration: r.metaValue ? `${r.metaValue}h` : undefined,
        }));
    } catch {
      // ignora erro de parse
    }
  }

  // 4. ServerAdminTools_Stats.json -> connectedPlayers / players
  let onlineMap = {};
  if (satStatsRaw) {
    try {
      const parsed = JSON.parse(satStatsRaw);
      if (parsed.players && typeof parsed.players === 'object') {
        onlineMap = parsed.players;
      } else if (parsed.connectedPlayers && typeof parsed.connectedPlayers === 'object') {
        onlineMap = parsed.connectedPlayers;
      }
    } catch {
      // ignora erro de parse
    }
  }

  cachedAdminFiles = {
    bans: Array.from(bansByGuid.values()),
    moderationHistory,
    onlineMap,
  };
  cachedAdminFilesAt = Date.now();
  return cachedAdminFiles;
}

export async function getStaffLogs(force = false) {
  const [full, adminFiles] = await Promise.all([
    getFullKillfeed(force),
    fetchOfficialAdminFilesReadOnly(force),
  ]);

  const bansByGuid = new Map(adminFiles.bans.map((b) => [b.guid, b]));
  const rosterByGuid = new Map();

  for (const sp of full.sessionPlayers ?? []) {
    const key = sp.bohemiaGuid || sp.playerName;
    const isOnlineInStats = sp.bohemiaGuid ? Boolean(adminFiles.onlineMap[sp.bohemiaGuid]) : false;
    const banInfo = sp.bohemiaGuid ? bansByGuid.get(sp.bohemiaGuid) : null;
    rosterByGuid.set(key, {
      guid: sp.bohemiaGuid || null,
      beGuid: sp.beGuid || null,
      nickname: sp.playerName,
      factionCode: sp.factionCode || 'NONE',
      kills: sp.kills ?? 0,
      deaths: sp.deaths ?? 0,
      teamkills: sp.teamkills ?? 0,
      status: banInfo ? 'banned' : isOnlineInStats || sp.status === 'online' ? 'online' : 'offline',
      lastSeenTime: sp.lastSeenTime,
      ban: banInfo || null,
    });
  }

  // Garante jogadores presentes no ServerAdminTools_Stats.json
  for (const [guid, name] of Object.entries(adminFiles.onlineMap)) {
    if (!rosterByGuid.has(guid)) {
      const banInfo = bansByGuid.get(guid) || null;
      rosterByGuid.set(guid, {
        guid,
        beGuid: null,
        nickname: String(name),
        factionCode: 'NONE',
        kills: 0,
        deaths: 0,
        teamkills: 0,
        status: banInfo ? 'banned' : 'online',
        lastSeenTime: 'Online',
        ban: banInfo,
      });
    }
  }

  // Garante todos os banidos oficiais (CGG + SAT) na tabela
  for (const ban of adminFiles.bans) {
    if (!rosterByGuid.has(ban.guid)) {
      rosterByGuid.set(ban.guid, {
        guid: ban.guid,
        beGuid: null,
        nickname: ban.playerName,
        factionCode: 'NONE',
        kills: 0,
        deaths: 0,
        teamkills: 0,
        status: 'banned',
        lastSeenTime: ban.bannedAt || '—',
        ban,
      });
    }
  }

  const officialPlayers = Array.from(rosterByGuid.values()).sort((a, b) => {
    const rank = { online: 0, banned: 1, offline: 2 };
    if (rank[a.status] !== rank[b.status]) return rank[a.status] - rank[b.status];
    return b.kills - a.kills || a.nickname.localeCompare(b.nickname);
  });

  return {
    configured: full.configured,
    error: full.error,
    stale: full.stale,
    syncedAt: full.syncedAt,
    sessionFolder: full.sessionFolder,
    summary: full.summary
      ? { totalJoins: full.summary.totalJoins ?? 0, totalLeaves: full.summary.totalLeaves ?? 0 }
      : null,
    connectionLogs: full.connectionLogs ?? [],
    sessionPlayers: full.sessionPlayers ?? [],
    chatMessages: full.chatMessages ?? [],
    officialPlayers,
    officialBans: adminFiles.bans,
    officialModerationLogs: adminFiles.moderationHistory,
  };
}

// Retorna 'ok' | 'invalid' | 'unconfigured'
export function checkStaffKey(provided) {
  loadLocalEnv();
  const expected = process.env.STAFF_API_KEY;
  if (!expected || expected.length < 16) return 'unconfigured';
  if (typeof provided !== 'string' || provided.length === 0) return 'invalid';
  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length) return 'invalid';
  return crypto.timingSafeEqual(a, b) ? 'ok' : 'invalid';
}
