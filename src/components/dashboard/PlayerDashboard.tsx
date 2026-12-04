import React, { useState } from 'react';
import {
  Activity,
  Award,
  CheckCircle2,
  Clock,
  Crosshair,
  Crown,
  Flame,
  Lock,
  Medal,
  PlusCircle,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import {
  BADGE_CATALOG,
  calculateKdRatio,
  getNextRankTier,
  getRankForLevel,
} from '../../data/progressionData';
import { BadgeDefinition, BadgeRarity, SimulatedMatchSummary } from '../../types/mcb';

function renderBadgeIcon(iconKey: BadgeDefinition['iconKey'], unlocked: boolean) {
  const cls = `w-6 h-6 ${unlocked ? 'text-current' : 'text-slate-500'}`;
  switch (iconKey) {
    case 'skull':
      return <Skull className={cls} />;
    case 'clock':
      return <Clock className={cls} />;
    case 'award':
      return <Award className={cls} />;
    case 'trophy':
      return <Trophy className={cls} />;
    case 'crosshair':
      return <Crosshair className={cls} />;
    case 'shield':
      return <Shield className={cls} />;
    case 'flame':
      return <Flame className={cls} />;
    case 'crown':
      return <Crown className={cls} />;
  }
}

const RARITY_STYLES: Record<
  BadgeRarity,
  { border: string; bg: string; text: string; pill: string }
> = {
  Comum: {
    border: 'border-[#4B6B43]',
    bg: 'bg-[#4B6B43]/15',
    text: 'text-emerald-300',
    pill: 'bg-[#4B6B43]/30 text-emerald-200 border-[#4B6B43]',
  },
  Rara: {
    border: 'border-[#06B6D4]',
    bg: 'bg-[#06B6D4]/15',
    text: 'text-[#06B6D4]',
    pill: 'bg-[#06B6D4]/20 text-cyan-200 border-[#06B6D4]/60',
  },
  Épica: {
    border: 'border-purple-500/80',
    bg: 'bg-purple-500/15',
    text: 'text-purple-300',
    pill: 'bg-purple-500/20 text-purple-200 border-purple-500/60',
  },
  Lendária: {
    border: 'border-[#F59E0B]',
    bg: 'bg-[#F59E0B]/15',
    text: 'text-[#F59E0B]',
    pill: 'bg-[#F59E0B]/20 text-amber-200 border-[#F59E0B]/70',
  },
};

export const PlayerDashboard: React.FC = () => {
  const { currentUser, handleSimulateMatch, setActiveTab } = useServer();
  const [simulating, setSimulating] = useState(false);
  const [lastMatchReport, setLastMatchReport] = useState<SimulatedMatchSummary | null>(null);
  const [selectedBadge, setSelectedBadge] = useState<BadgeDefinition>(BADGE_CATALOG[0]);

  if (!currentUser) return null;

  const xpPercent = Math.min(
    100,
    Math.round((currentUser.currentXp / currentUser.nextLevelXp) * 100)
  );
  const kdRatio = calculateKdRatio(currentUser.kills, currentUser.deaths);
  const winRate =
    currentUser.matchesPlayed > 0
      ? Math.round((currentUser.matchesWon / currentUser.matchesPlayed) * 100)
      : 0;

  const rankTier = getRankForLevel(currentUser.level);
  const nextRank = getNextRankTier(currentUser.level);

  const unlockedBadges = BADGE_CATALOG.filter((b) =>
    currentUser.unlockedBadgeIds.includes(b.id)
  );
  const lockedBadges = BADGE_CATALOG.filter(
    (b) => !currentUser.unlockedBadgeIds.includes(b.id)
  );

  const onSimulateClick = async () => {
    setSimulating(true);
    try {
      const summary = await handleSimulateMatch();
      if (summary) {
        setLastMatchReport(summary);
      }
    } finally {
      setSimulating(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* CABEÇALHO DO PERFIL TÁTICO */}
      <section className="hud-card hud-corners rounded-lg p-6 bg-gradient-to-r from-[#141920] via-[#141920] to-[#1A222C]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Avatar Tático */}
            <div className="relative w-20 h-20 rounded-lg bg-[#0B0E11] border-2 border-[#F59E0B]/80 flex flex-col items-center justify-center shrink-0 shadow-lg">
              <span className="font-mono text-[10px] text-[#06B6D4] tracking-widest">
                {currentUser.avatarCode}
              </span>
              <span className="font-display font-bold text-2xl text-[#F59E0B] leading-none mt-0.5">
                {rankTier.code}
              </span>
              <span className="absolute -bottom-2 px-2 py-0.5 rounded bg-[#4B6B43] text-[10px] font-mono font-semibold text-white border border-[#5B8052]">
                NV.{currentUser.level}
              </span>
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] uppercase">
                  <CheckCircle2 className="w-3.5 h-3.5" /> Conta Ativa // Operacional
                </span>
                <span className="font-mono text-xs text-slate-400">
                  CALLSIGN: <strong className="text-[#06B6D4]">{currentUser.callsign}</strong>
                </span>
                {currentUser.role === 'admin' && (
                  <span className="px-2 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/60 text-red-300 font-mono text-[11px] uppercase">
                    Credencial Admin
                  </span>
                )}
              </div>

              <h1 className="font-display font-bold text-3xl sm:text-4xl text-white tracking-wide">
                {currentUser.nickname}
              </h1>

              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs sm:text-sm">
                <span className="flex items-center gap-1.5 font-semibold text-[#F59E0B]">
                  <Medal className="w-4 h-4" />
                  {currentUser.rank}
                </span>
                <span className="text-slate-500">•</span>
                <span className="text-slate-300">{currentUser.faction}</span>
                <span className="text-slate-500 hidden sm:inline">•</span>
                <span className="font-mono text-xs text-slate-400">
                  Alistado em {currentUser.accountCreatedAt}
                </span>
              </div>
            </div>
          </div>

          {currentUser.role === 'admin' && (
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setActiveTab('admin')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444] text-red-200 text-xs sm:text-sm font-semibold transition-colors"
              >
                <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
                Abrir Painel Administrativo
              </button>
            </div>
          )}
        </div>

        {/* SISTEMA DE NÍVEIS E PROGRESSÃO DE XP */}
        <div className="mt-6 pt-6 border-t border-[#232B35]">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-3">
            <div>
              <div className="font-mono text-[11px] uppercase tracking-widest text-slate-400">
                Progressão de Carreira Militar
              </div>
              <div className="flex flex-wrap items-baseline gap-3 mt-1">
                <span className="font-display font-bold text-2xl text-white">
                  Nível {currentUser.level}
                </span>
                <span className="text-sm font-semibold text-[#F59E0B]">
                  — {currentUser.rank}
                </span>
                {nextRank && (
                  <span className="font-mono text-xs text-slate-400">
                    (Próxima patente: <strong className="text-slate-200">{nextRank.title}</strong> no Nv.{nextRank.minLevel})
                  </span>
                )}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <div className="font-mono text-sm bg-[#0B0E11] border border-[#232B35] px-3 py-1.5 rounded">
                <span className="text-[#06B6D4] font-bold">
                  {currentUser.currentXp.toLocaleString('pt-BR')}
                </span>
                <span className="text-slate-500"> / </span>
                <span className="text-slate-200">
                  {currentUser.nextLevelXp.toLocaleString('pt-BR')} XP
                </span>
                <span className="ml-2 text-xs text-[#F59E0B]">({xpPercent}%)</span>
              </div>

              {/* Botão Discreto "+ Simular Partida (+500 XP)" */}
              <button
                type="button"
                disabled={simulating}
                onClick={onSimulateClick}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded bg-[#4B6B43]/25 hover:bg-[#4B6B43]/45 border border-[#4B6B43] text-xs font-semibold text-emerald-200 transition-all active:scale-95 disabled:opacity-60"
                title="Simula o término de uma operação oficial somando +500 XP, abates e verificando insígnias"
              >
                <PlusCircle className="w-4 h-4 text-emerald-400" />
                {simulating ? 'Registrando...' : '+ Simular Partida (+500 XP)'}
              </button>
            </div>
          </div>

          {/* Barra de Progresso de XP */}
          <div className="w-full h-4 rounded-full bg-[#0B0E11] border border-[#232B35] p-0.5 overflow-hidden">
            <div
              className="h-full rounded-full bg-gradient-to-r from-[#4B6B43] via-[#06B6D4] to-[#F59E0B] transition-all duration-500 relative"
              style={{ width: `${xpPercent}%` }}
            />
          </div>

          {/* Relatório Pós-Simulação */}
          {lastMatchReport && (
            <div className="mt-3 bg-[#0B0E11]/90 border border-[#232B35] rounded px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex flex-wrap items-center gap-2 text-slate-300">
                <Sparkles className="w-4 h-4 text-[#F59E0B]" />
                <span>
                  Última missão simulada:{' '}
                  <strong className="font-mono text-emerald-400">
                    +{lastMatchReport.xpGained} XP
                  </strong>
                  ,{' '}
                  <strong className="font-mono text-[#06B6D4]">
                    +{lastMatchReport.killsAdded} Kills
                  </strong>
                  , <strong className="font-mono">+1.0h</strong> jogada.
                </span>
                {lastMatchReport.leveledUp && (
                  <span className="px-2 py-0.5 rounded bg-[#F59E0B]/20 border border-[#F59E0B]/60 text-[#F59E0B] font-semibold">
                    Subiu para Nível {lastMatchReport.newLevel} ({lastMatchReport.newRank})!
                  </span>
                )}
                {lastMatchReport.newlyUnlockedBadges.length > 0 && (
                  <span className="px-2 py-0.5 rounded bg-purple-500/20 border border-purple-500/60 text-purple-200 font-semibold">
                    Insígnia Desbloqueada: {lastMatchReport.newlyUnlockedBadges.join(', ')}
                  </span>
                )}
              </div>
              <span className="font-mono text-[11px] text-slate-500">
                XP Acumulado Total: {currentUser.totalXp.toLocaleString('pt-BR')} XP
              </span>
            </div>
          )}
        </div>
      </section>

      {/* ESTATÍSTICAS DE COMBATE (SCORE) */}
      <section>
        <div className="flex items-center justify-between mb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#06B6D4]">
              TELEMETRIA BALÍSTICA &amp; HISTÓRICO
            </div>
            <h2 className="font-display font-bold text-2xl text-white">
              ESTATÍSTICAS DE COMBATE (SCORE)
            </h2>
          </div>
          <span className="font-mono text-xs text-slate-400">
            {currentUser.matchesPlayed} Operações Disputadas
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="hud-card rounded-lg p-5 hover:border-[#4B6B43]/70 transition-colors">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Kills (Abates Confirmados)</span>
              <Crosshair className="w-4 h-4 text-[#4B6B43]" />
            </div>
            <div className="font-mono font-bold text-3xl text-white mt-2">
              {currentUser.kills.toLocaleString('pt-BR')}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Neutralizações hostis validadas pelo servidor
            </div>
          </div>

          <div className="hud-card rounded-lg p-5 hover:border-[#232B35] transition-colors">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Deaths (Baixas em Combate)</span>
              <Skull className="w-4 h-4 text-slate-400" />
            </div>
            <div className="font-mono font-bold text-3xl text-slate-200 mt-2">
              {currentUser.deaths.toLocaleString('pt-BR')}
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Quedas sem evacuação médica a tempo
            </div>
          </div>

          <div className="hud-card rounded-lg p-5 border-[#06B6D4]/40 bg-gradient-to-br from-[#141920] to-[#06B6D4]/5">
            <div className="flex items-center justify-between text-slate-300 text-xs font-mono uppercase">
              <span>K/D Ratio (Eficiência)</span>
              <Activity className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <div className="font-mono font-bold text-3xl text-[#06B6D4] mt-2">{kdRatio}</div>
            <div className="text-xs text-slate-400 mt-1">
              Calculado automaticamente ({currentUser.kills} / {currentUser.deaths || 1})
            </div>
          </div>

          <div className="hud-card rounded-lg p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Horas Jogadas</span>
              <Clock className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="font-mono font-bold text-3xl text-white mt-2">
              {currentUser.hoursPlayed.toFixed(1)}h
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Tempo efetivo em patrulha e combate
            </div>
          </div>

          <div className="hud-card rounded-lg p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Partidas Vencidas</span>
              <Trophy className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="flex items-baseline gap-2.5 mt-2">
              <span className="font-mono font-bold text-3xl text-white">
                {currentUser.matchesWon}
              </span>
              <span className="font-mono text-xs px-2 py-0.5 rounded bg-[#4B6B43]/25 text-emerald-300 border border-[#4B6B43]/60">
                {winRate}% Vitória
              </span>
            </div>
            <div className="text-xs text-slate-400 mt-1">
              Campanhas vencidas pela sua facção
            </div>
          </div>

          <div className="hud-card rounded-lg p-5">
            <div className="flex items-center justify-between text-slate-400 text-xs font-mono uppercase">
              <span>Arma Mais Utilizada</span>
              <Swords className="w-4 h-4 text-[#06B6D4]" />
            </div>
            <div className="font-display font-bold text-xl text-white mt-2 truncate">
              {currentUser.favoriteWeapon}
            </div>
            <div className="font-mono text-xs text-[#06B6D4] mt-1.5">
              {currentUser.favoriteWeaponKills} abates registrados com este armamento
            </div>
          </div>
        </div>
      </section>

      {/* RECOMPENSAS DE INSÍGNIAS */}
      <section className="hud-card rounded-lg p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-[#232B35] pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#F59E0B]">
              QUADRO DE HONRARIAS E CONDECORAÇÕES
            </div>
            <h2 className="font-display font-bold text-2xl text-white">
              VITRINE DE INSÍGNIAS ({unlockedBadges.length} / {BADGE_CATALOG.length})
            </h2>
          </div>

          {/* Painel de Inspeção da Insígnia em Foco (Hover ou Clique) */}
          {selectedBadge && (
            <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg px-4 py-3 max-w-md w-full">
              <div className="flex items-center justify-between gap-2">
                <span className="font-semibold text-sm text-white">{selectedBadge.name}</span>
                <span
                  className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded border ${
                    RARITY_STYLES[selectedBadge.rarity].pill
                  }`}
                >
                  {selectedBadge.rarity}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-1">{selectedBadge.description}</p>
              <div className="mt-2 flex items-center justify-between font-mono text-[11px]">
                <span className="text-[#06B6D4]">Requisito: {selectedBadge.requirementText}</span>
                <span className="text-[#F59E0B]">{selectedBadge.progressText(currentUser)}</span>
              </div>
            </div>
          )}
        </div>

        {/* Insígnias Desbloqueadas */}
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-emerald-400 mb-3 flex items-center gap-2">
            <Award className="w-4 h-4" />
            Insígnias Desbloqueadas ({unlockedBadges.length})
          </h3>

          {unlockedBadges.length === 0 ? (
            <div className="bg-[#0B0E11] border border-[#232B35] rounded p-4 text-xs text-slate-400">
              Nenhuma insígnia desbloqueada ainda. Clique em{' '}
              <strong className="text-emerald-300">+ Simular Partida (+500 XP)</strong> para iniciar
              sua progressão!
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {unlockedBadges.map((badge) => {
                const rarity = RARITY_STYLES[badge.rarity];
                const isSelected = selectedBadge?.id === badge.id;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onMouseEnter={() => setSelectedBadge(badge)}
                    onClick={() => setSelectedBadge(badge)}
                    className={`text-left p-4 rounded-lg border ${rarity.border} ${rarity.bg} transition-all hover:-translate-y-0.5 shadow-md ${
                      isSelected ? 'ring-2 ring-[#F59E0B]/60' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div
                        className={`w-11 h-11 rounded-lg bg-[#0B0E11]/80 border ${rarity.border} flex items-center justify-center ${rarity.text}`}
                      >
                        {renderBadgeIcon(badge.iconKey, true)}
                      </div>
                      <span
                        className={`font-mono text-[10px] uppercase px-2 py-0.5 rounded border ${rarity.pill}`}
                      >
                        {badge.rarity}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-white mt-3">{badge.name}</div>
                    <div className="text-xs text-slate-300 mt-1 line-clamp-2">
                      {badge.requirementText}
                    </div>
                    <div className="mt-2 font-mono text-[10px] text-emerald-300 uppercase">
                      ✓ Conquistada
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* Insígnias Bloqueadas */}
        <div>
          <h3 className="font-mono text-xs uppercase tracking-wider text-slate-400 mb-3 flex items-center gap-2">
            <Lock className="w-4 h-4" />
            Insígnias Bloqueadas ({lockedBadges.length}) — Passe o mouse ou clique para inspecionar
          </h3>

          {lockedBadges.length === 0 ? (
            <div className="bg-[#4B6B43]/15 border border-[#4B6B43] rounded p-4 text-xs text-emerald-200">
              Parabéns, Comandante! Você conquistou 100% das condecorações disponíveis nesta temporada.
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
              {lockedBadges.map((badge) => {
                const isSelected = selectedBadge?.id === badge.id;
                return (
                  <button
                    key={badge.id}
                    type="button"
                    onMouseEnter={() => setSelectedBadge(badge)}
                    onClick={() => setSelectedBadge(badge)}
                    className={`text-left p-4 rounded-lg bg-[#0B0E11]/80 border border-[#232B35] grayscale opacity-75 hover:opacity-100 transition-all ${
                      isSelected ? 'ring-1 ring-[#06B6D4]' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="w-11 h-11 rounded-lg bg-[#141920] border border-[#232B35] flex items-center justify-center relative">
                        {renderBadgeIcon(badge.iconKey, false)}
                        <Lock className="w-3.5 h-3.5 text-slate-400 absolute -bottom-1 -right-1 bg-[#0B0E11] rounded-full p-0.5" />
                      </div>
                      <span className="font-mono text-[10px] uppercase px-2 py-0.5 rounded bg-[#141920] border border-[#232B35] text-slate-400">
                        {badge.rarity}
                      </span>
                    </div>
                    <div className="font-semibold text-sm text-slate-300 mt-3">{badge.name}</div>
                    <div className="text-xs text-slate-500 mt-1">{badge.requirementText}</div>
                    <div className="mt-2 font-mono text-[11px] text-slate-400">
                      Progresso: {badge.progressText(currentUser)}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
