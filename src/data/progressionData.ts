import { BadgeDefinition, PlayerProfile } from '../types/mcb';

export interface RankTier {
  minLevel: number;
  title: string;
  code: string;
}

export const MILITARY_RANKS: RankTier[] = [
  { minLevel: 1, title: 'Soldado Recruta', code: 'SD-R' },
  { minLevel: 3, title: 'Soldado Efetivo', code: 'SD-EV' },
  { minLevel: 5, title: 'Cabo Combatente', code: 'CB' },
  { minLevel: 8, title: 'Terceiro-Sargento', code: '3º SGT' },
  { minLevel: 11, title: 'Segundo-Sargento', code: '2º SGT' },
  { minLevel: 14, title: 'Primeiro-Sargento', code: '1º SGT' },
  { minLevel: 15, title: 'Subtenente', code: 'ST' },
  { minLevel: 18, title: 'Aspirante-a-Oficial', code: 'ASP' },
  { minLevel: 21, title: 'Segundo-Tenente', code: '2º TEN' },
  { minLevel: 25, title: 'Primeiro-Tenente', code: '1º TEN' },
  { minLevel: 30, title: 'Capitão de Operações', code: 'CAP' },
  { minLevel: 35, title: 'Major Tático', code: 'MAJ' },
  { minLevel: 38, title: 'Tenente-Coronel', code: 'TC' },
  { minLevel: 40, title: 'Coronel de Comando', code: 'CEL' },
  { minLevel: 50, title: 'General de Brigada', code: 'GEN' },
];

export function getRankForLevel(level: number): RankTier {
  let matched = MILITARY_RANKS[0];
  for (const tier of MILITARY_RANKS) {
    if (level >= tier.minLevel) {
      matched = tier;
    }
  }
  return matched;
}

export function getNextRankTier(level: number): RankTier | null {
  for (const tier of MILITARY_RANKS) {
    if (tier.minLevel > level) {
      return tier;
    }
  }
  return null;
}

export function getXpRequiredForLevel(level: number): number {
  if (level <= 5) return 2000;
  if (level <= 10) return 3500;
  if (level <= 15) return 5000;
  if (level <= 25) return 6500;
  return 8500;
}

export function computeProgressFromTotalXp(totalXp: number): {
  level: number;
  rank: string;
  currentXp: number;
  nextLevelXp: number;
} {
  let remaining = Math.max(0, Math.floor(totalXp));
  let level = 1;
  while (level < 60) {
    const req = getXpRequiredForLevel(level);
    if (remaining < req) {
      return {
        level,
        rank: getRankForLevel(level).title,
        currentXp: remaining,
        nextLevelXp: req,
      };
    }
    remaining -= req;
    level += 1;
  }
  return {
    level,
    rank: getRankForLevel(level).title,
    currentXp: remaining,
    nextLevelXp: getXpRequiredForLevel(level),
  };
}

export function calculateKdRatio(kills: number, deaths: number): string {
  if (deaths <= 0) return kills.toFixed(2);
  return (kills / deaths).toFixed(2);
}

export const BADGE_CATALOG: BadgeDefinition[] = [
  {
    id: 'beta-tester-20',
    name: 'Beta Tester Fundador (Top 20)',
    description:
      'Condecoração exclusiva e permanente concedida apenas aos 20 primeiros operadores que se alistaram na fase Alpha/Beta do Portal MCB.',
    requirementText: 'Estar entre os 20 primeiros logins oficiais do portal',
    rarity: 'Lendária',
    iconKey: 'crown',
    checkUnlocked: (p) => Boolean(p.betaTesterNumber && p.betaTesterNumber <= 20),
    progressText: (p) =>
      p.betaTesterNumber ? `Pioneiro #${String(p.betaTesterNumber).padStart(2, '0')} / 20` : 'Exclusivo Top 20',
  },
  {
    id: 'batismo-fogo',
    name: 'Batismo de Fogo',
    description: 'Sobreviveu às primeiras operações táticas em zonas de conflito intenso no teatro MCB.',
    requirementText: 'Conclua 10 partidas oficiais no servidor',
    rarity: 'Comum',
    iconKey: 'flame',
    checkUnlocked: (p) => p.matchesPlayed >= 10,
    progressText: (p) => `${Math.min(p.matchesPlayed, 10)} / 10 partidas`,
  },
  {
    id: 'operador-assalto',
    name: 'Operador de Assalto',
    description: 'Condecoração concedida a combatentes de linha de frente com letalidade comprovada.',
    requirementText: 'Alcance 250 abates confirmados',
    rarity: 'Rara',
    iconKey: 'crosshair',
    checkUnlocked: (p) => p.kills >= 250,
    progressText: (p) => `${Math.min(p.kills, 250)} / 250 abates`,
  },
  {
    id: 'especialista-logistica',
    name: 'Sentinela do Donbas',
    description: 'Dedicação contínua em defesa de trincheiras, FOBs e comboios logísticos no front leste.',
    requirementText: 'Jogue por 50 horas em missões ativas',
    rarity: 'Rara',
    iconKey: 'shield',
    checkUnlocked: (p) => p.hoursPlayed >= 50,
    progressText: (p) => `${Math.min(p.hoursPlayed, 50).toFixed(1)} / 50h`,
  },
  {
    id: 'sargento-pelotao',
    name: 'Graduado de Pelotão',
    description: 'Liderança tática reconhecida em operações combinadas no Leste Europeu.',
    requirementText: 'Alcance o Nível 10 (Graduados)',
    rarity: 'Épica',
    iconKey: 'award',
    checkUnlocked: (p) => p.level >= 10,
    progressText: (p) => `Nível ${Math.min(p.level, 10)} / 10`,
  },
  {
    id: 'fantasma-front',
    name: 'Fantasma do Front',
    description: 'Letalidade cirúrgica em incursões noturnas e neutralização de esquadrões hostis.',
    requirementText: 'Alcance 500 abates confirmados',
    rarity: 'Épica',
    iconKey: 'skull',
    checkUnlocked: (p) => p.kills >= 500,
    progressText: (p) => `${Math.min(p.kills, 500)} / 500 abates`,
  },
  {
    id: 'veterano-guerra',
    name: 'Veterano de Guerra',
    description: 'Cem horas de combate real acumuladas sob fogo de artilharia, blindados e infantaria.',
    requirementText: 'Jogue por 100 horas no servidor MCB',
    rarity: 'Épica',
    iconKey: 'clock',
    checkUnlocked: (p) => p.hoursPlayed >= 100,
    progressText: (p) => `${Math.min(p.hoursPlayed, 100).toFixed(1)} / 100h`,
  },
  {
    id: 'subtenente-elite',
    name: 'Subtenente de Operações',
    description: 'Atingiu o topo do quadro de praças com maestria em coordenação de esquadrão.',
    requirementText: 'Alcance o Nível 15 (Patente Subtenente)',
    rarity: 'Lendária',
    iconKey: 'trophy',
    checkUnlocked: (p) => p.level >= 15,
    progressText: (p) => `Nível ${Math.min(p.level, 15)} / 15`,
  },
  {
    id: 'lenda-leste',
    name: 'Lenda do Front Leste',
    description: 'Honraria máxima do MCB reservada a comandantes invictos nas campanhas UK vs RUS.',
    requirementText: 'Vença 60 partidas táticas oficiais',
    rarity: 'Lendária',
    iconKey: 'crown',
    checkUnlocked: (p) => p.matchesWon >= 60,
    progressText: (p) => `${Math.min(p.matchesWon, 60)} / 60 vitórias`,
  },
];

export function evaluateUnlockedBadges(player: PlayerProfile): string[] {
  const unlocked = new Set<string>(player.unlockedBadgeIds);
  for (const badge of BADGE_CATALOG) {
    if (badge.checkUnlocked(player)) {
      unlocked.add(badge.id);
    }
  }
  return Array.from(unlocked);
}
