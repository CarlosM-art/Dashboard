export type UserRole = 'player' | 'admin';

export type PlayerStatus = 'online' | 'offline' | 'banned';

export type BadgeRarity = 'Comum' | 'Rara' | 'Épica' | 'Lendária';

export type PortalTab =
  | 'home'
  | 'killfeed'
  | 'tutorials'
  | 'wiki'
  | 'vehicles'
  | 'weapons'
  | 'lore'
  | 'staff'
  | 'tickets'
  | 'dashboard'
  | 'admin';

export interface LiveKillEvent {
  id: string;
  time: string;
  kind: 'PVP' | 'TEAMKILL' | 'SUICIDE' | 'ENVIRONMENT';
  killerName: string;
  killerUuid: string | null;
  killerFactionCode: string;
  killerFaction: string;
  victimName: string;
  victimUuid: string;
  victimFactionCode: string;
  victimFaction: string;
  distanceM: number | null;
  damageType: string;
  damageLabel: string;
  hitZone: string;
  hitZoneLabel: string;
  isHeadshot: boolean;
  isTeamkill: boolean;
}

export interface LiveSessionTopKiller {
  uuid: string;
  nickname: string;
  factionCode: string;
  factionLabel: string;
  kills: number;
  deaths: number;
  teamkills: number;
  headshots: number;
  longestKillM: number;
}

export interface PlayerConnectionLog {
  id: string;
  time: string;
  action: 'JOIN' | 'LEAVE';
  playerName: string;
  bohemiaGuid: string | null;
  beGuid: string | null;
  platformId: string | null;
}

export interface LiveChatMessage {
  id: string;
  time: string;
  senderId: number;
  playerName: string;
  uid: string | null;
  channelCode: 'GLOBAL' | 'TEAM' | 'SQUAD' | 'LOCAL' | 'OTHER';
  channelLabel: string;
  message: string;
  factionCode: string;
  factionLabel: string;
}

export interface SessionRosterPlayer {
  playerName: string;
  bohemiaGuid: string | null;
  beGuid: string | null;
  platformId: string | null;
  status: 'online' | 'offline';
  lastSeenTime: string;
}

export interface LiveKillfeedData {
  configured: boolean;
  error?: string;
  syncedAt?: string;
  sessionFolder?: string;
  summary: {
    totalEvents: number;
    afuKills: number;
    afrfKills: number;
    totalHeadshots: number;
    totalTeamkills: number;
    totalJoins?: number;
    totalLeaves?: number;
    longestShot: {
      distanceM: number;
      killer: string | null;
      victim: string | null;
    };
  } | null;
  topKillers: LiveSessionTopKiller[];
  recentKills: LiveKillEvent[];
}

export interface OfficialBanRecord {
  guid: string;
  playerName: string;
  reason: string;
  bannedBy: string;
  bannedAt: string;
  duration: string;
  source: 'CGG' | 'SAT' | 'CGG + SAT';
}

export interface OfficialServerPlayer {
  guid: string | null;
  beGuid: string | null;
  nickname: string;
  factionCode: string;
  kills: number;
  deaths: number;
  teamkills: number;
  status: 'online' | 'offline' | 'banned';
  lastSeenTime: string;
  ban: OfficialBanRecord | null;
}

export interface OfficialModerationLog {
  id: string;
  timestamp: string;
  adminNick: string;
  actionType: string;
  targetNick: string;
  targetGuid: string | null;
  reason: string;
  duration?: string;
}

export interface CrashSuspect {
  name: string;
  occurrences: number;
  confidence: 'Alta' | 'Média' | 'Indício';
}

export interface CrashDiagnosis {
  category: string;
  severity: 'LOW' | 'HIGH' | 'CRITICAL';
  probableCause: string;
  recommendation: string;
  topSuspects: CrashSuspect[];
  criticalEvidence: string[];
}

export interface SavedCrashReport {
  id: string;
  fingerprint: string;
  detectedAtBrasilia: string;
  sessionFolder: string;
  serverOnlineAtDetection: boolean;
  map: string;
  category: string;
  severity: 'LOW' | 'HIGH' | 'CRITICAL';
  probableCause: string;
  recommendation: string;
  topSuspects: CrashSuspect[];
  criticalEvidence: string[];
  lastConsoleLines: string[];
}

export interface ConsoleLogLine {
  id: string;
  level: 'FATAL' | 'ERROR' | 'WARN' | 'INFO';
  text: string;
}

export interface StaffConsoleLogsData {
  syncedAtBrasilia: string;
  serverOnline: boolean;
  activeSession: string;
  hasCrashFile: boolean;
  liveDiagnosis: CrashDiagnosis;
  consoleLines: ConsoleLogLine[];
  crashReports: SavedCrashReport[];
}

export interface StaffLogsData {
  error?: string;
  syncedAt?: string;
  summary: { totalJoins: number; totalLeaves: number } | null;
  connectionLogs: PlayerConnectionLog[];
  sessionPlayers: SessionRosterPlayer[];
  chatMessages: LiveChatMessage[];
  officialPlayers?: OfficialServerPlayer[];
  officialBans?: OfficialBanRecord[];
  officialModerationLogs?: OfficialModerationLog[];
}

export interface BanDetails {
  reason: string;
  duration: string;
  bannedBy: string;
  bannedAt: string;
  notes?: string;
}

export interface BadgeDefinition {
  id: string;
  name: string;
  description: string;
  requirementText: string;
  rarity: BadgeRarity;
  iconKey:
    | 'skull'
    | 'clock'
    | 'award'
    | 'trophy'
    | 'crosshair'
    | 'shield'
    | 'flame'
    | 'crown';
  checkUnlocked: (player: PlayerProfile) => boolean;
  progressText: (player: PlayerProfile) => string;
}

export interface PlayerProfile {
  id: string;
  nickname: string;
  password: string;
  role: UserRole;
  isOwner?: boolean;
  betaTesterNumber?: number | null;
  callsign: string;
  faction: 'UK — Ucrânia' | 'RUS — Rússia';
  avatarCode: string;
  level: number;
  rank: string;
  currentXp: number;
  nextLevelXp: number;
  totalXp: number;
  kills: number;
  deaths: number;
  hoursPlayed: number;
  matchesWon: number;
  matchesPlayed: number;
  favoriteWeapon: string;
  favoriteWeaponKills: number;
  unlockedBadgeIds: string[];
  status: PlayerStatus;
  accountCreatedAt: string;
  banDetails?: BanDetails;
  authProvider?: 'local' | 'discord' | 'steam';
  discordId?: string;
  steamId?: string;
  avatarUrl?: string;
}

export interface ExternalAuthProfile {
  provider: 'discord' | 'steam';
  providerId: string;
  nickname: string;
  username: string;
  avatarUrl: string | null;
  isAdmin: boolean;
}

export interface OAuthProvidersStatus {
  discordConfigured: boolean;
  steamConfigured: boolean;
  steamHasApiKey: boolean;
  callbacks: {
    discord: string;
    steam: string;
  };
}

export interface PlayerLinkCodeResponse {
  ok: boolean;
  code?: string;
  command?: string;
  expiresInMinutes?: number;
  error?: string;
}

export interface PlayerGameSyncData {
  ok: boolean;
  linked: boolean;
  justLinked?: boolean;
  linkedVia?: 'steam_auto' | 'chat_code';
  linkedAtBrasilia?: string;
  syncedAtBrasilia?: string;
  inGameNick?: string;
  bohemiaGuidMasked?: string | null;
  sessionFolder?: string | null;
  inCurrentSession?: boolean;
  status?: 'online' | 'offline';
  lastSeenTime?: string;
  factionCode?: string;
  faction?: 'UK — Ucrânia' | 'RUS — Rússia' | null;
  kills?: number;
  deaths?: number;
  teamkills?: number;
  headshots?: number;
  longestKillM?: number;
  lifetimeStats?: {
    totalKills: number;
    totalDeaths: number;
    totalHeadshots: number;
    longestKillM: number;
    totalXp: number;
    favoriteWeapon: string;
  };
  pendingCode?: string | null;
  pendingCommand?: string | null;
  hint?: string;
  error?: string;
}

export interface PortalAdminRecord {
  id: number;
  provider: 'steam' | 'discord';
  provider_id: string;
  label: string;
  added_by: string;
  created_at: string;
}

export interface FriendEntry {
  accountKey: string;
  nickname: string;
  avatarUrl: string | null;
  faction: string;
  totalXp: number;
  totalKills: number;
  totalDeaths: number;
  isPlayingNow: boolean;
  currentMap: string | null;
  lastSeenTime: string | null;
  createdAt: string;
}

export interface FriendSearchResult {
  accountKey: string;
  provider: string;
  nickname: string;
  avatarUrl: string | null;
  faction: string;
  totalXp: number;
  totalKills: number;
  totalDeaths: number;
}

export interface GlobalLeaderboardPlayer {
  rankPosition: number;
  accountKey: string;
  nickname: string;
  avatarUrl: string | null;
  faction: string;
  favoriteWeapon: string;
  totalKills: number;
  totalDeaths: number;
  totalHeadshots: number;
  longestKillM: number;
  totalXp: number;
  betaTesterNumber?: number | null;
  isPlayingNow: boolean;
}

export interface LiveServerNode {
  id: string;
  label: string;
  online: boolean;
  name: string;
  connectAddress: string;
  a2sAddress: string;
  map: string;
  players: number;
  maxPlayers: number;
  pingMs: number | null;
  version: string | null;
  queriedAt: string;
}

export interface ServerLiveStatus {
  name: string;
  ip: string;
  a2sAddress?: string;
  region: string;
  tickrate: number;
  isOnline: boolean;
  currentMap: string;
  availableMaps: string[];
  onlinePlayers: number;
  maxPlayers: number;
  seasonName: string;
  missionTimeRemaining: string;
  pingMs?: number | null;
  serverVersion?: string | null;
  isLiveA2S?: boolean;
  lastSyncedAt?: string;
  servers?: LiveServerNode[];
}

export type TicketCategory =
  | 'Denúncia de Jogador'
  | 'Revisão de Banimento'
  | 'Bug / Problema Técnico'
  | 'Dúvida / Suporte Geral'
  | 'Recrutamento / Clã';

export type TicketPriority = 'Baixa' | 'Média' | 'Alta' | 'Urgente';

export type TicketStatus = 'Aberto' | 'Em Atendimento' | 'Resolvido' | 'Fechado';

export interface TicketMessage {
  id: string;
  senderNick: string;
  senderRole: UserRole;
  body: string;
  sentAt: string;
}

export interface SupportTicket {
  id: string;
  authorId: string;
  authorNickname: string;
  authorFaction: string;
  category: TicketCategory;
  priority: TicketPriority;
  subject: string;
  reportedPlayer?: string;
  evidenceUrl?: string;
  status: TicketStatus;
  assignedAdmin?: string;
  createdAt: string;
  updatedAt: string;
  messages: TicketMessage[];
}

export interface AuditLogEntry {
  id: string;
  timestamp: string;
  adminNick: string;
  actionType: 'BAN' | 'UNBAN' | 'MAP_CHANGE' | 'SYSTEM';
  targetNick?: string;
  reason: string;
  duration?: string;
}

export interface TutorialStep {
  id: string;
  stage: 'Iniciante' | 'Tático' | 'Avançado';
  duration: string;
  title: string;
  summary: string;
  steps: string[];
  keybinds?: { keys: string; action: string }[];
  proTip: string;
}

export interface WikiArticle {
  id: string;
  category: 'Regras do Servidor' | 'Mecânicas de Combate' | 'Facções' | 'Construção e Bases';
  code: string;
  title: string;
  summary: string;
  updatedAt: string;
  tags: string[];
  sections: {
    heading: string;
    points: string[];
  }[];
}

export interface VehicleSpec {
  id: string;
  name: string;
  designation: string;
  category: 'Blindados Pesados' | 'Helicópteros' | 'Viaturas Leves' | 'Embarcações';
  faction: string;
  supplyCost: number;
  crew: string;
  primaryArmament: string;
  description: string;
  stats: {
    armor: number;
    speed: number;
    firepower: number;
    capacity: number;
  };
}

export interface WeaponSpec {
  id: string;
  name: string;
  origin: string;
  category: 'Fuzis de Assalto' | 'Precisão/Snipers' | 'Submetralhadoras' | 'Apoio Pesado';
  caliber: string;
  fireRateRpm: number;
  effectiveRangeM: number;
  magazine: string;
  description: string;
  stats: {
    damage: number;
    fireRate: number;
    range: number;
    recoilControl: number;
  };
}

export interface LoreChapter {
  id: string;
  year: string;
  operationCode: string;
  title: string;
  location: string;
  summary: string;
  narrative: string[];
  keyFactions: string[];
}

export interface StaffMember {
  id: string;
  nickname: string;
  callsign: string;
  roleGroup: 'Fundadores' | 'Administradores' | 'Moderadores' | 'Builders';
  roleTitle: string;
  specialty: string;
  shift: string;
  isOnline: boolean;
  bio: string;
}

export interface SimulatedMatchSummary {
  xpGained: number;
  killsAdded: number;
  deathsAdded: number;
  hoursAdded: number;
  won: boolean;
  leveledUp: boolean;
  previousLevel: number;
  newLevel: number;
  newRank: string;
  newlyUnlockedBadges: string[];
}
