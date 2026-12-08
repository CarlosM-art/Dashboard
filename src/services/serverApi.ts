import { SERVER_MAPS } from '../data/portalContent';
import {
  BADGE_CATALOG,
  evaluateUnlockedBadges,
  getRankForLevel,
  getXpRequiredForLevel,
} from '../data/progressionData';
import {
  AuditLogEntry,
  ExternalAuthProfile,
  LiveKillfeedData,
  OAuthProvidersStatus,
  PlayerGameSyncData,
  PlayerLinkCodeResponse,
  PlayerProfile,
  ServerLiveStatus,
  SimulatedMatchSummary,
  StaffConsoleLogsData,
  StaffLogsData,
  SupportTicket,
  TicketCategory,
  TicketStatus,
  UserRole,
} from '../types/mcb';

const STORAGE_DB_KEY = 'mcb_portal_db_v5';
const STORAGE_SESSION_KEY = 'mcb_session_user_id_v5';

export interface RealA2sApiPayload {
  online: boolean;
  name: string;
  connectAddress: string;
  a2sAddress: string;
  map: string;
  game?: string;
  players: number;
  maxPlayers: number;
  bots: number;
  pingMs: number | null;
  version: string | null;
  queriedAt: string;
}

export interface PersistedPortalDatabase {
  serverStatus: ServerLiveStatus;
  players: PlayerProfile[];
  auditLogs: AuditLogEntry[];
}

const delay = (ms = 180) => new Promise((resolve) => setTimeout(resolve, ms));

function formatCurrentTimestamp(): string {
  const now = new Date();
  return now.toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function createInitialDatabase(): PersistedPortalDatabase {
  const initialPlayers: PlayerProfile[] = [
    {
      id: 'plr-demo-player',
      nickname: 'Sgt_Viana',
      password: '',
      role: 'player',
      callsign: ' LOBO-14',
      faction: 'UK — Ucrânia',
      avatarCode: 'OP-14',
      level: 14,
      rank: 'Primeiro-Sargento',
      currentXp: 3450,
      nextLevelXp: 5000,
      totalXp: 38450,
      kills: 492,
      deaths: 218,
      hoursPlayed: 98.5,
      matchesWon: 39,
      matchesPlayed: 56,
      favoriteWeapon: 'M4A1 Block II SOPMOD 5.56mm',
      favoriteWeaponKills: 284,
      unlockedBadgeIds: [
        'batismo-fogo',
        'operador-assalto',
        'especialista-logistica',
        'sargento-pelotao',
      ],
      status: 'online',
      accountCreatedAt: '14/03/2026',
    },
    {
      id: 'plr-demo-admin',
      nickname: 'Cmd_CarlosM',
      password: '',
      role: 'admin',
      callsign: 'ALFA-01',
      faction: 'UK — Ucrânia',
      avatarCode: 'CMD-01',
      level: 40,
      rank: 'Coronel de Comando',
      currentXp: 6420,
      nextLevelXp: 8500,
      totalXp: 194420,
      kills: 1480,
      deaths: 412,
      hoursPlayed: 342.0,
      matchesWon: 128,
      matchesPlayed: 164,
      favoriteWeapon: 'HK416A5 SOPMOD',
      favoriteWeaponKills: 790,
      unlockedBadgeIds: BADGE_CATALOG.map((b) => b.id),
      status: 'online',
      accountCreatedAt: '02/01/2026',
    },
    {
      id: 'plr-3',
      nickname: 'Ten_Almeida',
      password: '',
      role: 'player',
      callsign: 'FALCAO-02',
      faction: 'UK — Ucrânia',
      avatarCode: 'OP-22',
      level: 22,
      rank: 'Segundo-Tenente',
      currentXp: 4100,
      nextLevelXp: 6500,
      totalXp: 84100,
      kills: 815,
      deaths: 340,
      hoursPlayed: 156.2,
      matchesWon: 67,
      matchesPlayed: 98,
      favoriteWeapon: 'Knight’s M110 SASS DMR',
      favoriteWeaponKills: 410,
      unlockedBadgeIds: BADGE_CATALOG.map((b) => b.id),
      status: 'online',
      accountCreatedAt: '19/02/2026',
    },
    {
      id: 'plr-4',
      nickname: 'Cb_Moraes_BR',
      password: '',
      role: 'player',
      callsign: 'URUTU-07',
      faction: 'UK — Ucrânia',
      avatarCode: 'OP-07',
      level: 7,
      rank: 'Cabo Combatente',
      currentXp: 2150,
      nextLevelXp: 3500,
      totalXp: 14150,
      kills: 164,
      deaths: 129,
      hoursPlayed: 38.4,
      matchesWon: 14,
      matchesPlayed: 29,
      favoriteWeapon: 'FN Minimi Mk3 Tática',
      favoriteWeaponKills: 95,
      unlockedBadgeIds: ['batismo-fogo'],
      status: 'online',
      accountCreatedAt: '10/06/2026',
    },
    {
      id: 'plr-5',
      nickname: 'Ghost_Sniper762',
      password: '',
      role: 'player',
      callsign: 'SOMBRA-09',
      faction: 'RUS — Rússia',
      avatarCode: 'OP-19',
      level: 19,
      rank: 'Aspirante-a-Oficial',
      currentXp: 5120,
      nextLevelXp: 6500,
      totalXp: 68120,
      kills: 734,
      deaths: 245,
      hoursPlayed: 124.8,
      matchesWon: 51,
      matchesPlayed: 85,
      favoriteWeapon: 'Barrett M82A1 Anti-Material',
      favoriteWeaponKills: 388,
      unlockedBadgeIds: [
        'batismo-fogo',
        'operador-assalto',
        'especialista-logistica',
        'sargento-pelotao',
        'fantasma-front',
        'veterano-guerra',
        'subtenente-elite',
      ],
      status: 'online',
      accountCreatedAt: '28/03/2026',
    },
    {
      id: 'plr-6',
      nickname: 'Sd_Pacheco',
      password: '',
      role: 'player',
      callsign: 'BRAVO-11',
      faction: 'UK — Ucrânia',
      avatarCode: 'OP-03',
      level: 4,
      rank: 'Soldado Efetivo',
      currentXp: 1250,
      nextLevelXp: 2000,
      totalXp: 6250,
      kills: 58,
      deaths: 71,
      hoursPlayed: 16.5,
      matchesWon: 6,
      matchesPlayed: 14,
      favoriteWeapon: 'M4A1 Block II SOPMOD 5.56mm',
      favoriteWeaponKills: 41,
      unlockedBadgeIds: ['batismo-fogo'],
      status: 'offline',
      accountCreatedAt: '12/09/2026',
    },
    {
      id: 'plr-7',
      nickname: 'Sub_Kowalski',
      password: '',
      role: 'player',
      callsign: ' JAGUAR-05',
      faction: 'UK — Ucrânia',
      avatarCode: 'OP-16',
      level: 16,
      rank: 'Subtenente',
      currentXp: 1980,
      nextLevelXp: 6500,
      totalXp: 49980,
      kills: 528,
      deaths: 290,
      hoursPlayed: 112.0,
      matchesWon: 44,
      matchesPlayed: 74,
      favoriteWeapon: 'CZ Bren 2 Ms Tático',
      favoriteWeaponKills: 266,
      unlockedBadgeIds: [
        'batismo-fogo',
        'operador-assalto',
        'especialista-logistica',
        'sargento-pelotao',
        'fantasma-front',
        'veterano-guerra',
        'subtenente-elite',
      ],
      status: 'offline',
      accountCreatedAt: '05/04/2026',
    },
    {
      id: 'plr-8',
      nickname: 'Mercenario_Sul',
      password: '',
      role: 'player',
      callsign: 'CORVO-04',
      faction: 'RUS — Rússia',
      avatarCode: 'OP-12',
      level: 12,
      rank: 'Segundo-Sargento',
      currentXp: 2900,
      nextLevelXp: 5000,
      totalXp: 31900,
      kills: 389,
      deaths: 310,
      hoursPlayed: 79.3,
      matchesWon: 29,
      matchesPlayed: 63,
      favoriteWeapon: 'Kalashnikov AK-12 Ratnik',
      favoriteWeaponKills: 245,
      unlockedBadgeIds: [
        'batismo-fogo',
        'operador-assalto',
        'especialista-logistica',
        'sargento-pelotao',
      ],
      status: 'online',
      accountCreatedAt: '21/05/2026',
    },
    {
      id: 'plr-9',
      nickname: 'xX_AimLock_Xx',
      password: '',
      role: 'player',
      callsign: 'NULL-99',
      faction: 'RUS — Rússia',
      avatarCode: 'BN-01',
      level: 3,
      rank: 'Soldado Efetivo',
      currentXp: 400,
      nextLevelXp: 2000,
      totalXp: 3400,
      kills: 142,
      deaths: 4,
      hoursPlayed: 2.4,
      matchesWon: 2,
      matchesPlayed: 3,
      favoriteWeapon: 'Kalashnikov AK-12 Ratnik',
      favoriteWeaponKills: 139,
      unlockedBadgeIds: [],
      status: 'banned',
      accountCreatedAt: '01/12/2026',
      banDetails: {
        reason: 'Uso de Cheats/Hack',
        duration: 'Permanente',
        bannedBy: 'Cap_Ribeiro',
        bannedAt: '02/12/2026, 22:14',
        notes: 'Telemetria detectou disparos anômalos através de terreno sólido.',
      },
    },
    {
      id: 'plr-10',
      nickname: 'RamboSemRadio',
      password: '',
      role: 'player',
      callsign: 'SOLO-00',
      faction: 'UK — Ucrânia',
      avatarCode: 'BN-02',
      level: 6,
      rank: 'Cabo Combatente',
      currentXp: 890,
      nextLevelXp: 3500,
      totalXp: 9890,
      kills: 82,
      deaths: 115,
      hoursPlayed: 21.0,
      matchesWon: 7,
      matchesPlayed: 20,
      favoriteWeapon: 'PKP Pecheneg 7.62mm',
      favoriteWeaponKills: 44,
      unlockedBadgeIds: ['batismo-fogo'],
      status: 'banned',
      accountCreatedAt: '18/10/2026',
      banDetails: {
        reason: 'Anti-RP / Fogo Amigo Intencional',
        duration: '7 dias',
        bannedBy: 'Cmd_CarlosM',
        bannedAt: '03/12/2026, 20:41',
        notes: 'Destruição proposital de helicóptero aliado Mi-8MTV-5 na Main Base.',
      },
    },
  ];

  const initialStatus: ServerLiveStatus = {
    name: '[BRASIL/LATAM] MCB MODERN CONFLICT BRASIL ULTRA HARDCORE #1',
    ip: '45.146.81.11:25723',
    a2sAddress: '45.146.81.11:27077',
    region: 'BR/LATAM',
    tickrate: 60,
    isOnline: true,
    currentMap: 'Orlivka 7',
    availableMaps: ['Orlivka 7', ...SERVER_MAPS],
    onlinePlayers: 0,
    maxPlayers: 128,
    seasonName: 'Temporada 04: Frente Leste — UK vs RUS',
    missionTimeRemaining: 'AO VIVO',
    pingMs: null,
    serverVersion: null,
    isLiveA2S: false,
  };

  const initialLogs: AuditLogEntry[] = [
    {
      id: 'log-init-3',
      timestamp: '04/12/2026, 13:50',
      adminNick: 'Cmd_CarlosM',
      actionType: 'MAP_CHANGE',
      reason: 'Rotação tática programada para Operação Frente de Donbas',
    },
    {
      id: 'log-init-2',
      timestamp: '03/12/2026, 20:41',
      adminNick: 'Cmd_CarlosM',
      actionType: 'BAN',
      targetNick: 'RamboSemRadio',
      reason: 'Anti-RP / Fogo Amigo Intencional',
      duration: '7 dias',
    },
    {
      id: 'log-init-1',
      timestamp: '02/12/2026, 22:14',
      adminNick: 'Cap_Ribeiro',
      actionType: 'BAN',
      targetNick: 'xX_AimLock_Xx',
      reason: 'Uso de Cheats/Hack',
      duration: 'Permanente',
    },
  ];

  return {
    serverStatus: initialStatus,
    players: initialPlayers,
    auditLogs: initialLogs,
  };
}

function readDatabase(): PersistedPortalDatabase {
  try {
    const raw = localStorage.getItem(STORAGE_DB_KEY);
    if (!raw) {
      const seeded = createInitialDatabase();
      localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as PersistedPortalDatabase;
  } catch {
    const fallback = createInitialDatabase();
    localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(fallback));
    return fallback;
  }
}

function writeDatabase(db: PersistedPortalDatabase): void {
  localStorage.setItem(STORAGE_DB_KEY, JSON.stringify(db));
}

// ============================================================================
// CAMADA PÚBLICA ASSÍNCRONA (PRONTA PARA SUBSTITUIÇÃO FUTURA POR API REAL)
// ============================================================================

export async function fetchInitialPortalState(): Promise<{
  db: PersistedPortalDatabase;
  currentUser: PlayerProfile | null;
}> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (GET /api/v1/status & /api/v1/auth/me)
  await delay(120);
  const db = readDatabase();
  const sessionUserId = localStorage.getItem(STORAGE_SESSION_KEY);
  const currentUser = sessionUserId
    ? db.players.find((p) => p.id === sessionUserId && p.status !== 'banned') ?? null
    : null;
  return { db, currentUser };
}

export async function loginWithCredentials(
  nickname: string,
  password: string
): Promise<PlayerProfile> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (POST /api/v1/auth/login)
  await delay(220);
  const db = readDatabase();
  const normalized = nickname.trim().toLowerCase();
  const found = db.players.find((p) => p.nickname.toLowerCase() === normalized);

  if (!found || found.password !== password) {
    throw new Error('Credenciais inválidas. Verifique seu Nickname e Senha ou use os atalhos de demonstração.');
  }

  if (found.status === 'banned') {
    const reason = found.banDetails?.reason ?? 'Violação de Regras';
    const duration = found.banDetails?.duration ?? 'Indeterminado';
    throw new Error(`Acesso negado: operador banido (${reason} — Duração: ${duration}).`);
  }

  if (found.status === 'offline') {
    found.status = 'online';
    if (!db.serverStatus.isLiveA2S) {
      db.serverStatus.onlinePlayers = Math.min(
        db.serverStatus.maxPlayers,
        db.serverStatus.onlinePlayers + 1
      );
    }
    writeDatabase(db);
  }

  localStorage.setItem(STORAGE_SESSION_KEY, found.id);
  return found;
}

export async function loginAsDemoAccount(role: UserRole): Promise<{
  user: PlayerProfile;
  db: PersistedPortalDatabase;
}> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (Remover atalho demo em produção)
  await delay(160);
  const db = readDatabase();
  const targetId = role === 'admin' ? 'plr-demo-admin' : 'plr-demo-player';
  const user = db.players.find((p) => p.id === targetId);

  if (!user) {
    throw new Error('Perfil de demonstração não encontrado.');
  }

  if (user.status === 'banned') {
    user.status = 'online';
    user.banDetails = undefined;
  } else if (user.status === 'offline') {
    user.status = 'online';
    if (!db.serverStatus.isLiveA2S) {
      db.serverStatus.onlinePlayers = Math.min(
        db.serverStatus.maxPlayers,
        db.serverStatus.onlinePlayers + 1
      );
    }
  }

  writeDatabase(db);
  localStorage.setItem(STORAGE_SESSION_KEY, user.id);
  return { user, db };
}

export async function registerOperatorAccount(
  nickname: string,
  password: string,
  faction: PlayerProfile['faction']
): Promise<{
  user: PlayerProfile;
  db: PersistedPortalDatabase;
}> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (POST /api/v1/auth/register)
  await delay(250);
  const cleanNick = nickname.trim();
  if (cleanNick.length < 3 || cleanNick.length > 22) {
    throw new Error('O Nickname tático deve conter entre 3 e 22 caracteres.');
  }
  if (!/^[a-zA-Z0-9_-]+$/.test(cleanNick)) {
    throw new Error('Use apenas letras, números, hífen (-) ou sublinhado (_) no Nickname.');
  }
  if (password.length < 4) {
    throw new Error('A senha precisa ter pelo menos 4 caracteres.');
  }

  const db = readDatabase();
  const exists = db.players.some((p) => p.nickname.toLowerCase() === cleanNick.toLowerCase());
  if (exists) {
    throw new Error('Este Nickname já está registrado no banco da Força Tarefa.');
  }

  const newPlayer: PlayerProfile = {
    id: `plr-${Date.now()}`,
    nickname: cleanNick,
    password,
    role: 'player',
    callsign: `RECRUTA-${Math.floor(10 + Math.random() * 89)}`,
    faction,
    avatarCode: `RC-${Math.floor(10 + Math.random() * 89)}`,
    level: 1,
    rank: getRankForLevel(1).title,
    currentXp: 250,
    nextLevelXp: getXpRequiredForLevel(1),
    totalXp: 250,
    kills: 0,
    deaths: 0,
    hoursPlayed: 0.5,
    matchesWon: 0,
    matchesPlayed: 1,
    favoriteWeapon: 'M4A1 Block II SOPMOD 5.56mm',
    favoriteWeaponKills: 0,
    unlockedBadgeIds: [],
    status: 'online',
    accountCreatedAt: new Date().toLocaleDateString('pt-BR'),
  };

  db.players.unshift(newPlayer);
  if (!db.serverStatus.isLiveA2S) {
    db.serverStatus.onlinePlayers = Math.min(
      db.serverStatus.maxPlayers,
      db.serverStatus.onlinePlayers + 1
    );
  }
  writeDatabase(db);
  localStorage.setItem(STORAGE_SESSION_KEY, newPlayer.id);

  return { user: newPlayer, db };
}

export async function logoutCurrentSession(): Promise<void> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (POST /api/v1/auth/logout)
  await delay(100);
  localStorage.removeItem(STORAGE_SESSION_KEY);
}

export async function simulateCombatMatch(
  playerId: string,
  xpBonus = 500
): Promise<{
  updatedUser: PlayerProfile;
  db: PersistedPortalDatabase;
  summary: SimulatedMatchSummary;
}> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (Webhook pós-partida Enfusion Server)
  await delay(180);
  const db = readDatabase();
  const player = db.players.find((p) => p.id === playerId);
  if (!player) {
    throw new Error('Operador não encontrado para registrar telemetria de combate.');
  }

  const previousLevel = player.level;
  const previousBadges = new Set(player.unlockedBadgeIds);

  const killsAdded = 6;
  const deathsAdded = 2;
  const hoursAdded = 1.0;
  const won = true;

  player.kills += killsAdded;
  player.deaths += deathsAdded;
  player.hoursPlayed = Number((player.hoursPlayed + hoursAdded).toFixed(1));
  player.matchesPlayed += 1;
  if (won) player.matchesWon += 1;
  player.favoriteWeaponKills += 4;

  player.totalXp += xpBonus;
  player.currentXp += xpBonus;

  while (player.currentXp >= player.nextLevelXp) {
    player.currentXp -= player.nextLevelXp;
    player.level += 1;
    player.nextLevelXp = getXpRequiredForLevel(player.level);
  }

  player.rank = getRankForLevel(player.level).title;
  player.unlockedBadgeIds = evaluateUnlockedBadges(player);

  const newlyUnlockedBadgeIds = player.unlockedBadgeIds.filter((id) => !previousBadges.has(id));
  const newlyUnlockedBadges = BADGE_CATALOG.filter((b) => newlyUnlockedBadgeIds.includes(b.id)).map(
    (b) => b.name
  );

  writeDatabase(db);

  return {
    updatedUser: { ...player },
    db,
    summary: {
      xpGained: xpBonus,
      killsAdded,
      deathsAdded,
      hoursAdded,
      won,
      leveledUp: player.level > previousLevel,
      previousLevel,
      newLevel: player.level,
      newRank: player.rank,
      newlyUnlockedBadges,
    },
  };
}

export async function banOperatorByAdmin(params: {
  adminNick: string;
  targetPlayerId: string;
  reason: string;
  duration: string;
  notes?: string;
}): Promise<PersistedPortalDatabase> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (Executar comando RCON #ban + gravar no banco)
  await delay(200);
  const db = readDatabase();
  const target = db.players.find((p) => p.id === params.targetPlayerId);
  if (!target) {
    throw new Error('Operador alvo não localizado.');
  }
  if (target.role === 'admin') {
    throw new Error('Operação bloqueada: não é permitido banir uma patente Administrativa pelo painel rápido.');
  }

  const wasOnline = target.status === 'online';
  target.status = 'banned';
  target.banDetails = {
    reason: params.reason,
    duration: params.duration,
    bannedBy: params.adminNick,
    bannedAt: formatCurrentTimestamp(),
    notes: params.notes?.trim() || undefined,
  };

  if (wasOnline && !db.serverStatus.isLiveA2S && db.serverStatus.onlinePlayers > 0) {
    db.serverStatus.onlinePlayers -= 1;
  }

  db.auditLogs.unshift({
    id: `log-${Date.now()}`,
    timestamp: formatCurrentTimestamp(),
    adminNick: params.adminNick,
    actionType: 'BAN',
    targetNick: target.nickname,
    reason: params.reason,
    duration: params.duration,
  });

  writeDatabase(db);
  return db;
}

export async function unbanOperatorByAdmin(params: {
  adminNick: string;
  targetPlayerId: string;
}): Promise<PersistedPortalDatabase> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (Executar comando RCON #unban)
  await delay(180);
  const db = readDatabase();
  const target = db.players.find((p) => p.id === params.targetPlayerId);
  if (!target) {
    throw new Error('Operador alvo não localizado.');
  }

  target.status = 'offline';
  target.banDetails = undefined;

  db.auditLogs.unshift({
    id: `log-${Date.now()}`,
    timestamp: formatCurrentTimestamp(),
    adminNick: params.adminNick,
    actionType: 'UNBAN',
    targetNick: target.nickname,
    reason: 'Revogação manual de banimento pelo Comando Administrativo',
  });

  writeDatabase(db);
  return db;
}

export async function updateActiveServerMap(params: {
  adminNick: string;
  newMap: string;
}): Promise<PersistedPortalDatabase> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (Enviar missão/cenário via RCON #mission)
  await delay(160);
  const db = readDatabase();
  db.serverStatus.currentMap = params.newMap;
  db.serverStatus.missionTimeRemaining = '02:30:00';

  db.auditLogs.unshift({
    id: `log-${Date.now()}`,
    timestamp: formatCurrentTimestamp(),
    adminNick: params.adminNick,
    actionType: 'MAP_CHANGE',
    reason: `Mapa ativo alterado em tempo real para "${params.newMap}"`,
  });

  writeDatabase(db);
  return db;
}

export async function fetchLiveServerA2S(force = false): Promise<ServerLiveStatus | null> {
  try {
    const endpoint = force ? '/api/server-status?force=1' : '/api/server-status';
    const response = await fetch(endpoint, { cache: 'no-store' });
    if (!response.ok) return null;
    const payload = (await response.json()) as RealA2sApiPayload;

    const db = readDatabase();
    const allMaps = Array.from(
      new Set([payload.map, ...db.serverStatus.availableMaps].filter(Boolean))
    );

    const updatedStatus: ServerLiveStatus = {
      ...db.serverStatus,
      name: payload.name || db.serverStatus.name,
      ip: payload.connectAddress || '45.146.81.11:25723',
      a2sAddress: payload.a2sAddress || '45.146.81.11:27077',
      region: payload.pingMs != null ? `BR/LATAM (${payload.pingMs}ms)` : 'BR/LATAM',
      isOnline: Boolean(payload.online),
      currentMap: payload.online && payload.map ? payload.map : db.serverStatus.currentMap,
      availableMaps: allMaps,
      onlinePlayers: payload.online ? payload.players : 0,
      maxPlayers: payload.maxPlayers || db.serverStatus.maxPlayers,
      pingMs: payload.pingMs,
      serverVersion: payload.version,
      isLiveA2S: true,
      lastSyncedAt: new Date().toLocaleTimeString('pt-BR', { timeZone: 'America/Sao_Paulo' }),
    };

    db.serverStatus = updatedStatus;
    writeDatabase(db);
    return updatedStatus;
  } catch {
    return null;
  }
}

export async function fetchLiveKillfeedApi(force = false): Promise<LiveKillfeedData | null> {
  try {
    const endpoint = force ? '/api/killfeed?force=1' : '/api/killfeed';
    const response = await fetch(endpoint, { cache: 'no-store' });
    if (!response.ok) return null;
    return (await response.json()) as LiveKillfeedData;
  } catch {
    return null;
  }
}

export interface ServerPersistedProfile {
  faction: 'UK — Ucrânia' | 'RUS — Rússia';
  favoriteWeapon: string;
  favoriteWeaponKills: number;
  totalKills: number;
  totalDeaths: number;
  totalHeadshots: number;
  longestKillM: number;
  totalXp: number;
  hoursPlayed: number;
  matchesWon: number;
  matchesPlayed: number;
  createdAt: string;
}

export interface ServerSessionUser {
  accountKey: string;
  role: UserRole;
  staffVerified: boolean;
  provider: 'discord' | 'steam' | 'admin_key' | 'local';
  providerId: string;
  nickname: string;
  avatarUrl: string | null;
  steamId: string | null;
  discordId: string | null;
  profile?: ServerPersistedProfile | null;
}

export interface ServerSessionResponse {
  ok: boolean;
  authenticated: boolean;
  user: ServerSessionUser | null;
  csrfToken: string;
}

export async function fetchServerSessionApi(): Promise<ServerSessionResponse | null> {
  try {
    const res = await fetch('/api/auth/session', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return null;
    return (await res.json()) as ServerSessionResponse;
  } catch {
    return null;
  }
}

export async function loginAdminApiKeyApi(
  apiKey: string,
  csrfToken: string
): Promise<{ ok: boolean; user?: ServerSessionUser; csrfToken?: string; error?: string }> {
  const res = await fetch('/api/auth/admin-key', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify({ apiKey }),
  });
  return (await res.json()) as {
    ok: boolean;
    user?: ServerSessionUser;
    csrfToken?: string;
    error?: string;
  };
}

export async function logoutServerSessionApi(csrfToken: string): Promise<void> {
  try {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'X-CSRF-Token': csrfToken,
      },
    });
  } catch {
    // fallback silencioso
  }
}

export async function fetchStaffLogsApi(force = false): Promise<StaffLogsData> {
  const response = await fetch(force ? '/api/staff-logs?force=1' : '/api/staff-logs', {
    cache: 'no-store',
    credentials: 'include',
  });
  if (response.status === 401) throw new Error('Sessão administrativa expirada ou não autorizada.');
  if (response.status === 503) {
    throw new Error('O servidor do portal ainda não tem STAFF_API_KEY configurada no .env.');
  }
  if (!response.ok) throw new Error(`Falha ao carregar logs da staff (HTTP ${response.status}).`);
  return (await response.json()) as StaffLogsData;
}

export interface RconActionResult {
  ok: boolean;
  connected?: boolean;
  response?: string;
  error?: string;
}

export async function checkRconStatusApi(): Promise<RconActionResult> {
  const res = await fetch('/api/rcon/status', {
    cache: 'no-store',
    credentials: 'include',
  });
  return (await res.json()) as RconActionResult;
}

export async function rconModerationApi(
  csrfToken: string,
  action: 'ban' | 'unban' | 'kick',
  payload: { guid: string; durationSeconds?: number; reason?: string }
): Promise<RconActionResult> {
  const res = await fetch(`/api/rcon/${action}`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify(payload),
  });
  return (await res.json()) as RconActionResult;
}

export async function rconAnnounceApi(
  csrfToken: string,
  payload: { target: 'ALL' | 'UK' | 'RUS'; mode: 'BOTH' | 'POPUP' | 'CHAT'; message: string }
): Promise<RconActionResult> {
  const res = await fetch('/api/rcon/announce', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify(payload),
  });
  return (await res.json()) as RconActionResult;
}

export async function fetchStaffConsoleLogsApi(force = false): Promise<StaffConsoleLogsData> {
  const response = await fetch(
    force ? '/api/staff/console-logs?force=1' : '/api/staff/console-logs',
    {
      cache: 'no-store',
      credentials: 'include',
    }
  );
  if (!response.ok) {
    throw new Error(`Falha ao carregar logs do console (HTTP ${response.status}).`);
  }
  return (await response.json()) as StaffConsoleLogsData;
}

export async function fetchSupportTickets(): Promise<SupportTicket[]> {
  try {
    const res = await fetch('/api/tickets', {
      cache: 'no-store',
      credentials: 'include',
    });
    if (!res.ok) return [];
    const json = (await res.json()) as { ok: boolean; tickets?: SupportTicket[] };
    return json.ok && Array.isArray(json.tickets) ? json.tickets : [];
  } catch {
    return [];
  }
}

export async function createSupportTicketApi(params: {
  csrfToken: string;
  faction: string;
  category: TicketCategory;
  subject: string;
  description: string;
  reportedPlayer?: string;
  evidenceUrl?: string;
}): Promise<{ ticket: SupportTicket; tickets: SupportTicket[] }> {
  const res = await fetch('/api/tickets', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': params.csrfToken,
    },
    body: JSON.stringify({
      category: params.category,
      subject: params.subject.trim(),
      description: params.description.trim(),
      reportedPlayer: params.reportedPlayer?.trim() || undefined,
      evidenceUrl: params.evidenceUrl?.trim() || undefined,
      faction: params.faction,
    }),
  });
  const json = (await res.json()) as {
    ok: boolean;
    ticket?: SupportTicket;
    tickets?: SupportTicket[];
    error?: string;
  };
  if (!res.ok || !json.ok || !json.ticket) {
    throw new Error(json.error || 'Falha ao criar ticket.');
  }
  return { ticket: json.ticket, tickets: json.tickets || [] };
}

export async function replySupportTicketApi(params: {
  csrfToken: string;
  ticketId: string;
  body: string;
}): Promise<SupportTicket[]> {
  const res = await fetch('/api/tickets/reply', {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': params.csrfToken,
    },
    body: JSON.stringify({
      ticketId: params.ticketId,
      body: params.body.trim(),
    }),
  });
  const json = (await res.json()) as { ok: boolean; tickets?: SupportTicket[]; error?: string };
  if (!res.ok || !json.ok) {
    throw new Error(json.error || 'Falha ao enviar resposta no ticket.');
  }
  return json.tickets || [];
}

export async function updateSupportTicketStatusApi(params: {
  csrfToken: string;
  ticketId: string;
  status: TicketStatus;
}): Promise<SupportTicket[]> {
  const res = await fetch('/api/tickets/status', {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': params.csrfToken,
    },
    body: JSON.stringify({
      ticketId: params.ticketId,
      status: params.status,
    }),
  });
  const json = (await res.json()) as { ok: boolean; tickets?: SupportTicket[]; error?: string };
  if (!res.ok || !json.ok) {
    throw new Error(json.error || 'Falha ao atualizar status do ticket.');
  }
  return json.tickets || [];
}

export async function fetchOAuthProvidersStatus(): Promise<OAuthProvidersStatus | null> {
  try {
    const res = await fetch('/api/auth/providers', { cache: 'no-store' });
    if (!res.ok) return null;
    return (await res.json()) as OAuthProvidersStatus;
  } catch {
    return null;
  }
}

export async function exchangeOAuthTicket(
  ticket: string
): Promise<{
  ok: boolean;
  profile?: ExternalAuthProfile;
  user?: ServerSessionUser;
  csrfToken?: string;
  error?: string;
}> {
  try {
    const res = await fetch(`/api/auth/exchange?ticket=${encodeURIComponent(ticket)}`, {
      cache: 'no-store',
      credentials: 'include',
    });
    return (await res.json()) as {
      ok: boolean;
      profile?: ExternalAuthProfile;
      user?: ServerSessionUser;
      csrfToken?: string;
      error?: string;
    };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro ao validar sessão.' };
  }
}

export async function loginWithExternalProvider(profile: ExternalAuthProfile): Promise<{
  user: PlayerProfile;
  db: PersistedPortalDatabase;
  isNewAccount: boolean;
}> {
  const db = readDatabase();
  const isDiscord = profile.provider === 'discord';

  let user = db.players.find((p) =>
    isDiscord ? p.discordId === profile.providerId : p.steamId === profile.providerId
  );

  let isNewAccount = false;

  if (user) {
    user.nickname = profile.nickname || user.nickname;
    user.avatarUrl = profile.avatarUrl || user.avatarUrl;
    user.authProvider = profile.provider;
    if (profile.isAdmin) user.role = 'admin';
    if (user.status === 'offline') user.status = 'online';
  } else {
    isNewAccount = true;
    const prefix = isDiscord ? 'DC' : 'ST';
    const shortId = profile.providerId.slice(-4) || String(Math.floor(1000 + Math.random() * 8999));
    user = {
      id: `plr-${profile.provider}-${profile.providerId}`,
      nickname: profile.nickname,
      password: '',
      role: profile.isAdmin ? 'admin' : 'player',
      callsign: `${prefix}-${shortId}`,
      faction: 'UK — Ucrânia',
      avatarCode: `${prefix}-${shortId.slice(-2)}`,
      level: 1,
      rank: getRankForLevel(1).title,
      currentXp: 250,
      nextLevelXp: getXpRequiredForLevel(1),
      totalXp: 250,
      kills: 0,
      deaths: 0,
      hoursPlayed: 0,
      matchesWon: 0,
      matchesPlayed: 0,
      favoriteWeapon: 'M4A1 Block II SOPMOD 5.56mm',
      favoriteWeaponKills: 0,
      unlockedBadgeIds: [],
      status: 'online',
      accountCreatedAt: new Date().toLocaleDateString('pt-BR'),
      authProvider: profile.provider,
      discordId: isDiscord ? profile.providerId : undefined,
      steamId: !isDiscord ? profile.providerId : undefined,
      avatarUrl: profile.avatarUrl || undefined,
    };
    db.players.unshift(user);
  }

  writeDatabase(db);
  localStorage.setItem(STORAGE_SESSION_KEY, user.id);
  return { user: { ...user }, db, isNewAccount };
}

export function getPlayerAccountKey(user: PlayerProfile): string {
  if (user.steamId) return `steam:${user.steamId}`;
  if (user.discordId) return `discord:${user.discordId}`;
  return `local:${user.id}`;
}

export async function requestPlayerLinkCodeApi(
  csrfToken: string
): Promise<PlayerLinkCodeResponse> {
  try {
    const res = await fetch('/api/player/link-code', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({}),
    });
    return (await res.json()) as PlayerLinkCodeResponse;
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Erro ao gerar código.' };
  }
}

export async function syncPlayerWithServerApi(
  csrfToken: string,
  force = false
): Promise<PlayerGameSyncData> {
  try {
    const res = await fetch('/api/player/sync', {
      method: 'POST',
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        'X-CSRF-Token': csrfToken,
      },
      body: JSON.stringify({ force }),
    });
    return (await res.json()) as PlayerGameSyncData;
  } catch (err) {
    return {
      ok: false,
      linked: false,
      error: err instanceof Error ? err.message : 'Erro ao sincronizar com o servidor.',
    };
  }
}

export function applyGameSyncToPlayer(
  playerId: string,
  sync: PlayerGameSyncData
): { updatedUser: PlayerProfile | null; db: PersistedPortalDatabase } {
  const db = readDatabase();
  const user = db.players.find((p) => p.id === playerId) ?? null;
  if (!user || !sync.linked) {
    return { updatedUser: user ? { ...user } : null, db };
  }

  if (sync.inGameNick) user.nickname = sync.inGameNick;
  if (sync.faction) user.faction = sync.faction;
  if (sync.inCurrentSession) {
    if (typeof sync.kills === 'number') user.kills = Math.max(user.kills, sync.kills);
    if (typeof sync.deaths === 'number') user.deaths = Math.max(user.deaths, sync.deaths);
    if (sync.status === 'online' || sync.status === 'offline') {
      user.status = sync.status;
    }
  }

  writeDatabase(db);
  return { updatedUser: { ...user }, db };
}

export async function updateServerFavoriteWeaponApi(
  csrfToken: string,
  favoriteWeapon: string
): Promise<{ ok: boolean; user?: ServerSessionUser; error?: string }> {
  const res = await fetch('/api/player/profile', {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-CSRF-Token': csrfToken,
    },
    body: JSON.stringify({ favoriteWeapon }),
  });
  return (await res.json()) as { ok: boolean; user?: ServerSessionUser; error?: string };
}

export function applyServerProfileToPlayer(
  user: PlayerProfile,
  serverProfile?: ServerPersistedProfile | null
): PlayerProfile {
  if (!serverProfile) return user;
  return {
    ...user,
    faction: serverProfile.faction || user.faction,
    favoriteWeapon: serverProfile.favoriteWeapon || user.favoriteWeapon,
    kills: Math.max(user.kills, serverProfile.totalKills || 0),
    deaths: Math.max(user.deaths, serverProfile.totalDeaths || 0),
    totalXp: Math.max(user.totalXp, serverProfile.totalXp || 0),
    accountCreatedAt: serverProfile.createdAt || user.accountCreatedAt,
  };
}

export async function updatePlayerFavoriteWeapon(
  playerId: string,
  favoriteWeapon: string
): Promise<{
  updatedUser: PlayerProfile;
  db: PersistedPortalDatabase;
}> {
  await delay(100);
  const db = readDatabase();
  const user = db.players.find((p) => p.id === playerId);
  if (!user) {
    throw new Error('Operador não encontrado para atualizar arma favorita.');
  }
  user.favoriteWeapon = favoriteWeapon;
  writeDatabase(db);
  return { updatedUser: { ...user }, db };
}

export async function resetSimulationState(): Promise<{
  db: PersistedPortalDatabase;
  currentUser: PlayerProfile | null;
}> {
  // TODO: Conectar com API do Servidor / RCON / Discord OAuth (Apenas utilitário local de demonstração)
  await delay(150);
  localStorage.removeItem(STORAGE_DB_KEY);
  const freshDb = readDatabase();
  const sessionUserId = localStorage.getItem(STORAGE_SESSION_KEY);
  const currentUser = sessionUserId
    ? freshDb.players.find((p) => p.id === sessionUserId) ?? null
    : null;
  return { db: freshDb, currentUser };
}
