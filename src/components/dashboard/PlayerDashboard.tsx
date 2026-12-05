import React, { useEffect, useState } from 'react';
import {
  Activity,
  Award,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Crosshair,
  Crown,
  Flame,
  Link2,
  Lock,
  Medal,
  PlusCircle,
  RefreshCw,
  Shield,
  ShieldAlert,
  Skull,
  Sparkles,
  Swords,
  Trophy,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { WEAPONS_DATA } from '../../data/portalContent';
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
  const {
    currentUser,
    playerGameSync,
    isSyncingPlayer,
    handleSyncPlayerWithServer,
    handleGenerateLinkCode,
    handleSimulateMatch,
    handleUpdateFavoriteWeapon,
    setActiveTab,
    pushToast,
  } = useServer();
  const [simulating, setSimulating] = useState(false);
  const [savingWeapon, setSavingWeapon] = useState(false);
  const [generatingCode, setGeneratingCode] = useState(false);
  const [copiedCmd, setCopiedCmd] = useState(false);
  const [lastMatchReport, setLastMatchReport] = useState<SimulatedMatchSummary | null>(null);
  const [selectedBadge, setSelectedBadge] = useState<BadgeDefinition>(BADGE_CATALOG[0]);

  useEffect(() => {
    if (currentUser && !playerGameSync) {
      handleSyncPlayerWithServer(false, true);
    }
  }, [currentUser, playerGameSync, handleSyncPlayerWithServer]);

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

  const favoriteWeaponSpec =
    WEAPONS_DATA.find((w) => w.name === currentUser.favoriteWeapon) ?? WEAPONS_DATA[0];

  const onFavoriteWeaponChange = async (weaponName: string) => {
    setSavingWeapon(true);
    try {
      await handleUpdateFavoriteWeapon(weaponName);
    } finally {
      setSavingWeapon(false);
    }
  };

  const onGenerateCodeClick = async () => {
    setGeneratingCode(true);
    try {
      await handleGenerateLinkCode();
    } finally {
      setGeneratingCode(false);
    }
  };

  const copyCommand = async (cmd: string) => {
    try {
      await navigator.clipboard.writeText(cmd);
    } catch {
      const input = document.createElement('input');
      input.value = cmd;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedCmd(true);
    pushToast({
      type: 'info',
      title: 'Comando Copiado',
      message: `Cole "${cmd}" no chat dentro do servidor Arma Reforger.`,
    });
    setTimeout(() => setCopiedCmd(false), 2000);
  };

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
              {currentUser.avatarUrl ? (
                <img
                  src={currentUser.avatarUrl}
                  alt={currentUser.nickname}
                  className="w-full h-full object-cover rounded-md"
                />
              ) : (
                <>
                  <span className="font-mono text-[10px] text-[#06B6D4] tracking-widest">
                    {currentUser.avatarCode}
                  </span>
                  <span className="font-display font-bold text-2xl text-[#F59E0B] leading-none mt-0.5">
                    {rankTier.code}
                  </span>
                </>
              )}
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
                {currentUser.authProvider === 'discord' && (
                  <span className="px-2 py-0.5 rounded bg-[#5865F2]/20 border border-[#5865F2]/60 text-indigo-200 font-mono text-[11px] uppercase">
                    Discord Vinculado
                  </span>
                )}
                {currentUser.authProvider === 'steam' && (
                  <span className="px-2 py-0.5 rounded bg-[#1b2838] border border-[#66c0f4]/60 text-[#66c0f4] font-mono text-[11px] uppercase">
                    Steam Vinculada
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
                <span className="inline-flex items-center gap-1 font-mono text-xs text-[#06B6D4]">
                  <Crosshair className="w-3.5 h-3.5" />
                  Arma Favorita: <strong className="text-white">{currentUser.favoriteWeapon}</strong>
                </span>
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

      {/* SINCRONIZAÇÃO REAL COM O SERVIDOR ARMA REFORGER */}
      <section
        className={`hud-card hud-corners rounded-lg p-6 space-y-4 ${
          playerGameSync?.linked ? 'border-emerald-500/50' : 'border-[#06B6D4]/50'
        }`}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
              <Link2 className="w-4 h-4 text-[#F59E0B]" /> SINCRONIZAÇÃO COM O SERVIDOR ARMA
              REFORGER
            </div>
            <h2 className="font-display font-bold text-2xl text-white mt-0.5 flex flex-wrap items-center gap-2.5">
              {playerGameSync?.linked ? (
                <>
                  <span>CONTA VINCULADA AO JOGO</span>
                  <span className="font-mono text-xs px-2.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300">
                    {playerGameSync.linkedVia === 'steam_auto'
                      ? 'Automático via SteamID64'
                      : 'Vinculado via Chat (!vincular)'}
                  </span>
                </>
              ) : (
                <span>VINCULAR DASHBOARD AO SERVIDOR MCB</span>
              )}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={isSyncingPlayer}
              onClick={() => handleSyncPlayerWithServer(true, false)}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs font-semibold border border-[#5B8052] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingPlayer ? 'animate-spin' : ''}`} />
              {isSyncingPlayer
                ? 'Sincronizando...'
                : playerGameSync?.linked
                ? 'Sincronizar Agora'
                : 'Verificar Vinculação'}
            </button>

            {!playerGameSync?.linked && (
              <button
                type="button"
                disabled={generatingCode}
                onClick={onGenerateCodeClick}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#06B6D4]/60 text-[#06B6D4] text-xs font-semibold transition-colors"
              >
                <Link2 className="w-3.5 h-3.5" />
                {generatingCode ? 'Gerando...' : 'Gerar Código !vincular'}
              </button>
            )}
          </div>
        </div>

        {playerGameSync?.linked ? (
          <div className="space-y-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5 font-mono text-xs">
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="text-[10px] text-slate-500 uppercase">Nick In-Game</div>
                <div className="text-sm font-bold text-white mt-0.5 truncate">
                  {playerGameSync.inGameNick}
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="text-[10px] text-slate-500 uppercase">Bohemia GUID</div>
                <div className="text-xs font-semibold text-[#06B6D4] mt-1 truncate">
                  {playerGameSync.bohemiaGuidMasked || '—'}
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="text-[10px] text-slate-500 uppercase">Status na Sessão</div>
                <div
                  className={`text-sm font-bold mt-0.5 ${
                    playerGameSync.status === 'online' ? 'text-emerald-400' : 'text-slate-300'
                  }`}
                >
                  {playerGameSync.status === 'online' ? 'Online no Front' : 'Offline'}
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="text-[10px] text-slate-500 uppercase">Kills / Deaths (Sessão)</div>
                <div className="text-sm font-bold text-[#F59E0B] mt-0.5">
                  {playerGameSync.kills ?? 0} / {playerGameSync.deaths ?? 0}
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="text-[10px] text-slate-500 uppercase">Headshots</div>
                <div className="text-sm font-bold text-emerald-300 mt-0.5">
                  {playerGameSync.headshots ?? 0}
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="text-[10px] text-slate-500 uppercase">Maior Tiro</div>
                <div className="text-sm font-bold text-[#06B6D4] mt-0.5">
                  {playerGameSync.longestKillM ? `${playerGameSync.longestKillM}m` : '—'}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px] text-slate-400">
              <span>
                Vinculado em {playerGameSync.linkedAtBrasilia} • Visto: {playerGameSync.lastSeenTime}
              </span>
              {playerGameSync.syncedAtBrasilia && (
                <span>Última leitura: {playerGameSync.syncedAtBrasilia} (Brasília)</span>
              )}
            </div>
          </div>
        ) : (
          <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-4 space-y-3">
            <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
              {currentUser.steamId ? (
                <>
                  Sua conta <strong className="text-[#66c0f4]">Steam</strong> vincula{' '}
                  <strong className="text-emerald-300">automaticamente</strong> assim que você
                  entrar no servidor MCB. Se preferir vincular manualmente agora (ou estiver no
                  console), gere um código abaixo e envie no chat in-game.
                </>
              ) : (
                <>
                  Para sincronizar suas estatísticas reais do Arma Reforger com sua conta{' '}
                  <strong className="text-white">Discord</strong> (ou Console Xbox/PS5), clique em{' '}
                  <strong className="text-[#06B6D4]">Gerar Código !vincular</strong>, envie o
                  comando no chat dentro do servidor MCB e depois clique em{' '}
                  <strong className="text-emerald-300">Verificar Vinculação</strong>.
                </>
              )}
            </p>

            {playerGameSync?.pendingCommand && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#141920] border border-[#F59E0B]/60 rounded-lg p-3.5">
                <div>
                  <div className="font-mono text-[10px] uppercase tracking-wider text-[#F59E0B]">
                    Envie este comando no chat dentro do servidor MCB (válido por 15 min):
                  </div>
                  <div className="font-mono text-lg font-bold text-white mt-0.5">
                    {playerGameSync.pendingCommand}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => copyCommand(playerGameSync.pendingCommand!)}
                  className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#F59E0B] font-mono text-xs text-[#F59E0B] shrink-0"
                >
                  {copiedCmd ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" /> Copiado!
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" /> Copiar Comando
                    </>
                  )}
                </button>
              </div>
            )}
          </div>
        )}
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

          <div className="hud-card rounded-lg p-5 border-[#F59E0B]/40 bg-gradient-to-br from-[#141920] to-[#F59E0B]/5">
            <div className="flex items-center justify-between text-slate-300 text-xs font-mono uppercase">
              <span>Arma Favorita</span>
              <Swords className="w-4 h-4 text-[#F59E0B]" />
            </div>
            <div className="font-display font-bold text-xl text-white mt-2 truncate">
              {currentUser.favoriteWeapon}
            </div>
            <div className="font-mono text-xs text-[#F59E0B] mt-1.5">
              {currentUser.favoriteWeaponKills} abates registrados com este armamento
            </div>
          </div>
        </div>
      </section>

      {/* ARMA FAVORITA DO OPERADOR (LOADOUT PRINCIPAL) */}
      <section className="hud-card hud-corners rounded-lg p-6 border-[#06B6D4]/40 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#232B35] pb-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
              <Crosshair className="w-4 h-4 text-[#F59E0B]" /> ARMAMENTO PRINCIPAL DO OPERADOR
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-0.5">
              ARMA FAVORITA: <span className="text-[#F59E0B]">{currentUser.favoriteWeapon}</span>
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label
              htmlFor="favorite-weapon-select"
              className="font-mono text-[11px] uppercase text-slate-400"
            >
              Alterar Arma Favorita:
            </label>
            <select
              id="favorite-weapon-select"
              disabled={savingWeapon}
              value={currentUser.favoriteWeapon}
              onChange={(e) => onFavoriteWeaponChange(e.target.value)}
              className="px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#F59E0B] focus:outline-none text-xs sm:text-sm text-white font-medium disabled:opacity-60"
            >
              {WEAPONS_DATA.map((w) => (
                <option key={w.id} value={w.name}>
                  {w.name} ({w.caliber})
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => setActiveTab('weapons')}
              className="px-3 py-2 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#06B6D4] font-mono text-xs text-[#06B6D4] transition-colors"
            >
              Ver Arsenal Completo
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
              <span className="px-2.5 py-0.5 rounded bg-[#4B6B43]/25 border border-[#4B6B43] text-emerald-300">
                {favoriteWeaponSpec.category}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-[#0B0E11] border border-[#232B35] text-[#06B6D4]">
                {favoriteWeaponSpec.caliber}
              </span>
              <span className="px-2.5 py-0.5 rounded bg-[#0B0E11] border border-[#232B35] text-slate-300">
                {favoriteWeaponSpec.origin}
              </span>
            </div>

            <p className="text-sm text-slate-300 leading-relaxed">
              {favoriteWeaponSpec.description}
            </p>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 pt-1 font-mono text-xs">
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Abates</div>
                <div className="text-base font-bold text-[#F59E0B] mt-0.5">
                  {currentUser.favoriteWeaponKills}
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Cadência</div>
                <div className="text-base font-bold text-white mt-0.5">
                  {favoriteWeaponSpec.fireRateRpm} RPM
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Alcance Efetivo</div>
                <div className="text-base font-bold text-[#06B6D4] mt-0.5">
                  {favoriteWeaponSpec.effectiveRangeM}m
                </div>
              </div>
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-2.5">
                <div className="text-[10px] text-slate-500 uppercase">Carregador</div>
                <div className="text-xs font-semibold text-slate-200 mt-1 truncate">
                  {favoriteWeaponSpec.magazine}
                </div>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 bg-[#0B0E11] border border-[#232B35] rounded-lg p-4 space-y-3 font-mono text-xs">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">
              Perfil Balístico
            </div>
            {(
              [
                { label: 'Dano', value: favoriteWeaponSpec.stats.damage, color: 'bg-[#EF4444]' },
                { label: 'Cadência', value: favoriteWeaponSpec.stats.fireRate, color: 'bg-[#F59E0B]' },
                { label: 'Alcance', value: favoriteWeaponSpec.stats.range, color: 'bg-[#06B6D4]' },
                {
                  label: 'Controle de Recuo',
                  value: favoriteWeaponSpec.stats.recoilControl,
                  color: 'bg-[#4B6B43]',
                },
              ] as const
            ).map((bar) => (
              <div key={bar.label} className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="text-slate-300">{bar.label}</span>
                  <span className="text-white font-semibold">{bar.value}/100</span>
                </div>
                <div className="h-2 rounded-full bg-[#141920] border border-[#232B35] overflow-hidden">
                  <div
                    className={`h-full ${bar.color} transition-all duration-300`}
                    style={{ width: `${bar.value}%` }}
                  />
                </div>
              </div>
            ))}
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
