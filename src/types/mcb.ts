export type UserRole = 'player' | 'admin';

export type PlayerStatus = 'online' | 'offline' | 'banned';

export type BadgeRarity = 'Comum' | 'Rara' | 'Épica' | 'Lendária';

export type PortalTab =
  | 'home'
  | 'tutorials'
  | 'wiki'
  | 'vehicles'
  | 'weapons'
  | 'lore'
  | 'staff'
  | 'dashboard'
  | 'admin';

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
  callsign: string;
  faction:
    | 'AFU — Forças Armadas da Ucrânia'
    | 'LEG — Legião Internacional'
    | 'AFRF — Forças Armadas da Rússia';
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
