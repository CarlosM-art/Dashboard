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

function parseConsoleKillFeed(logText, logFolderDateStr) {
  const events = [];
  const playerStatsMap = new Map();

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

  for (const line of lines) {
    if (!line.includes('INFO: KILL ')) continue;

    const pvpMatch = line.match(PVP_REGEX);
    if (pvpMatch) {
      const [
        ,
        timeStr,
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
      const [, timeStr, , victimName, victimUuid, victimFactionRaw, damageRaw, hitZoneRaw] =
        envMatch;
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

  return {
    sessionFolder: logFolderDateStr,
    summary: {
      totalEvents: events.length,
      afuKills,
      afrfKills,
      totalHeadshots,
      totalTeamkills,
      longestShot,
    },
    topKillers,
    recentKills: events.slice(-80).reverse(),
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

export async function getLiveKillfeed(force = false) {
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
