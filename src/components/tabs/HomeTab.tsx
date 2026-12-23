import React, { useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  Check,
  Copy,
  Crosshair,
  Medal,
  Radio,
  Shield,
  Skull,
  Target,
  Truck,
  Users,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { calculateKdRatio, computeProgressFromTotalXp } from '../../data/progressionData';

export const HomeTab: React.FC = () => {
  const {
    serverStatus,
    killfeed,
    globalLeaderboard,
    currentUser,
    setActiveTab,
    openAuthModal,
    pushToast,
  } = useServer();
  const [copiedHeroIp, setCopiedHeroIp] = useState(false);
  const [rankingTab, setRankingTab] = useState<'global' | 'session'>('global');
  const [selectedBriefingId, setSelectedBriefingId] = useState<string>('ucrania');

  const liveServers = serverStatus?.servers?.length
    ? serverStatus.servers
    : [
        {
          id: 'ucrania',
          label: 'Ucrânia',
          online: serverStatus?.isOnline !== false,
          name: serverStatus?.name ?? 'MCB MODERN CONFLICT BRASIL — UCRÂNIA',
          connectAddress: serverStatus?.ip ?? '45.146.81.11:27080',
          a2sAddress: serverStatus?.a2sAddress ?? '45.146.81.11:25582',
          map: serverStatus?.currentMap ?? 'Orlivka 7',
          players: serverStatus?.onlinePlayers ?? 0,
          maxPlayers: serverStatus?.maxPlayers ?? 128,
          pingMs: serverStatus?.pingMs ?? null,
          version: serverStatus?.serverVersion ?? null,
          queriedAt: '',
        },
        {
          id: 'amazonia',
          label: 'Amazônia',
          online: false,
          name: 'MCB MODERN CONFLICT BRASIL — AMAZÔNIA',
          connectAddress: '45.149.153.59:25636',
          a2sAddress: '45.149.153.59:17777',
          map: 'Sincronizando...',
          players: 0,
          maxPlayers: 128,
          pingMs: null,
          version: null,
          queriedAt: '',
        },
      ];

  const activeBriefing =
    liveServers.find((s) => s.id === selectedBriefingId) ?? liveServers[0];
  const totalOnlineAllServers = liveServers.reduce((acc, s) => acc + (s.online ? s.players : 0), 0);
  const totalMaxAllServers = liveServers.reduce((acc, s) => acc + (s.maxPlayers || 128), 0);

  const liveTopOperators = (killfeed?.topKillers ?? []).slice(0, 5);

  const copyIpDirect = async (customIp?: string) => {
    const ip = customIp || activeBriefing.connectAddress || '45.146.81.11:27080';
    try {
      await navigator.clipboard.writeText(ip);
    } catch {
      // fallback silencioso
    }
    setCopiedHeroIp(true);
    pushToast({
      type: 'success',
      title: 'IP Copiado para Conexão Direta',
      message: `Cole "${ip}" no menu Multiplayer do Arma Reforger.`,
    });
    setTimeout(() => setCopiedHeroIp(false), 2400);
  };

  return (
    <div className="space-y-14 pb-8">
      {/* HERO SECTION IMERSIVA */}
      <section className="relative overflow-hidden border-b border-[#232B35] tactical-grid">
        <div className="absolute inset-0 bg-gradient-to-b from-[#4B6B43]/15 via-[#0B0E11]/85 to-[#0B0E11] pointer-events-none" />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 py-14 sm:py-20 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
          <div className="lg:col-span-7 space-y-6">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded bg-[#141920] border border-[#4B6B43]/80 font-mono text-xs text-emerald-300">
              <Radio className="w-3.5 h-3.5 text-[#F59E0B]" />
              <span>
                {serverStatus?.seasonName ?? 'Temporada 04: Frente Leste — UK vs RUS'} • ATIVA
              </span>
            </div>

            <h1 className="font-display font-bold text-4xl sm:text-6xl leading-[1.05] tracking-wide text-white">
              COMBATE MODERNO <span className="text-[#F59E0B]">UCRÂNIA VS RÚSSIA</span> NA
              COMUNIDADE BRASILEIRA
            </h1>

            <p className="text-slate-300 text-base sm:text-lg leading-relaxed max-w-2xl">
              Bem-vindo ao portal oficial do <strong className="text-white">MCB — Modern Conflict Brasil</strong>.
              Integre esquadrões coordenados de até 128 operadores no front do Leste Europeu, opere
              blindados Bradley, Abrams e T-90M, construa FOBs nas trincheiras do Donbas e
              evolua sua patente militar.
            </p>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {currentUser ? (
                <button
                  type="button"
                  onClick={() => setActiveTab('dashboard')}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white font-semibold text-sm shadow-lg transition-all"
                >
                  <span>Acessar Meu Dashboard (Nv.{currentUser.level})</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  onClick={openAuthModal}
                  className="inline-flex items-center gap-2 px-6 py-3.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white font-semibold text-sm shadow-lg transition-all"
                >
                  <span>Alistar-se / Acessar Painel Tático</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              )}

              <button
                type="button"
                onClick={() => copyIpDirect()}
                className="inline-flex items-center gap-2.5 px-5 py-3.5 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#06B6D4] font-mono text-xs sm:text-sm text-[#06B6D4] transition-all"
              >
                {copiedHeroIp ? (
                  <>
                    <Check className="w-4 h-4 text-emerald-400" />
                    <span className="text-emerald-300">IP Copiado! Pronto para Jogar</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4 text-slate-400" />
                    <span>
                      IP ({activeBriefing.label}): {activeBriefing.connectAddress}
                    </span>
                  </>
                )}
              </button>
            </div>

            {/* Indicadores Rápidos Reais */}
            <div className="grid grid-cols-3 gap-3 pt-4 max-w-xl">
              <div className="bg-[#141920]/90 border border-[#232B35] rounded p-3">
                <div className="font-mono font-bold text-xl sm:text-2xl text-[#06B6D4]">
                  {totalOnlineAllServers}/{totalMaxAllServers}
                </div>
                <div className="font-mono text-[10px] uppercase text-slate-400 mt-0.5">
                  Online (Ucrânia + Amazônia)
                </div>
              </div>
              <div className="bg-[#141920]/90 border border-[#232B35] rounded p-3">
                <div className="font-mono font-bold text-xl sm:text-2xl text-[#F59E0B]">
                  {activeBriefing.pingMs != null ? `${activeBriefing.pingMs} ms` : 'Online'}
                </div>
                <div className="font-mono text-[10px] uppercase text-slate-400 mt-0.5">
                  Latência {activeBriefing.label}
                </div>
              </div>
              <div className="bg-[#141920]/90 border border-[#232B35] rounded p-3">
                <div className="font-mono font-bold text-xl sm:text-2xl text-emerald-400">
                  {liveServers.length} Fronts
                </div>
                <div className="font-mono text-[10px] uppercase text-slate-400 mt-0.5">
                  Ucrânia &amp; Amazônia
                </div>
              </div>
            </div>
          </div>

          {/* Card Tático Lateral: Briefing ao Vivo (Ucrânia + Amazônia) */}
          <div className="lg:col-span-5">
            <div className="hud-card hud-corners rounded-lg p-6 space-y-5 shadow-2xl">
              {/* Abas de Seleção de Servidor A2S */}
              <div className="grid grid-cols-2 gap-2">
                {liveServers.map((srv) => {
                  const selected = srv.id === activeBriefing.id;
                  return (
                    <button
                      key={srv.id}
                      type="button"
                      onClick={() => setSelectedBriefingId(srv.id)}
                      className={`flex items-center justify-between px-3 py-2 rounded border font-mono text-xs transition-all ${
                        selected
                          ? 'bg-[#4B6B43]/30 border-[#4B6B43] text-white'
                          : 'bg-[#0B0E11] border-[#232B35] text-slate-400 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-1.5 font-semibold">
                        <span
                          className={`w-2 h-2 rounded-full ${
                            srv.online ? 'bg-emerald-400 animate-pulse' : 'bg-[#EF4444]'
                          }`}
                        />
                        {srv.label}
                      </span>
                      <span className="text-[#06B6D4]">
                        {srv.players}/{srv.maxPlayers}
                      </span>
                    </button>
                  );
                })}
              </div>

              <div className="flex items-center justify-between border-b border-[#232B35] pb-3 gap-2">
                <div className="min-w-0">
                  <div className="font-mono text-[10px] uppercase tracking-widest text-[#06B6D4]">
                    TELEMETRIA A2S ({activeBriefing.label.toUpperCase()}) // {activeBriefing.a2sAddress}
                  </div>
                  <h2
                    className="font-display font-bold text-lg sm:text-xl text-white mt-0.5 truncate"
                    title={activeBriefing.name}
                  >
                    {activeBriefing.name}
                  </h2>
                </div>
                <span
                  className={`px-2.5 py-1 rounded border font-mono text-[11px] shrink-0 ${
                    activeBriefing.online
                      ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                      : 'bg-[#EF4444]/20 border-[#EF4444]/60 text-red-300'
                  }`}
                >
                  {activeBriefing.online ? 'ONLINE' : 'OFFLINE'}
                </span>
              </div>

              <div className="space-y-3 font-mono text-xs">
                <div className="flex justify-between py-2 px-3 rounded bg-[#0B0E11] border border-[#232B35]">
                  <span className="text-slate-400">MAPA / CENÁRIO REAL:</span>
                  <span className="text-[#F59E0B] font-semibold text-right">
                    {activeBriefing.map}
                  </span>
                </div>
                <div className="flex justify-between py-2 px-3 rounded bg-[#0B0E11] border border-[#232B35]">
                  <span className="text-slate-400">JOGADORES CONECTADOS:</span>
                  <span className="text-[#06B6D4] font-bold">
                    {activeBriefing.players} / {activeBriefing.maxPlayers}
                  </span>
                </div>
                <div className="flex justify-between py-2 px-3 rounded bg-[#0B0E11] border border-[#232B35]">
                  <span className="text-slate-400">IP DE CONEXÃO DIRETA:</span>
                  <button
                    type="button"
                    onClick={() => copyIpDirect(activeBriefing.connectAddress)}
                    className="text-emerald-400 hover:text-emerald-300 underline decoration-dotted"
                  >
                    {activeBriefing.connectAddress}
                  </button>
                </div>
              </div>

              <div className="space-y-2 pt-1">
                <div className="font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  Novos Recrutas — Primeiros Passos
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setActiveTab('tutorials')}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded bg-[#1A212B] hover:bg-[#4B6B43]/30 border border-[#232B35] hover:border-[#4B6B43] text-xs font-semibold text-white transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-[#F59E0B]" />
                    Guia de Instalação
                  </button>
                  <button
                    type="button"
                    onClick={() => setActiveTab('wiki')}
                    className="flex items-center justify-center gap-2 py-2.5 px-3 rounded bg-[#1A212B] hover:bg-[#4B6B43]/30 border border-[#232B35] hover:border-[#4B6B43] text-xs font-semibold text-white transition-colors"
                  >
                    <Shield className="w-4 h-4 text-[#06B6D4]" />
                    Regras (ROE)
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* DESTAQUES DA TEMPORADA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#4B6B43]">
              PILARES OPERACIONAIS MCB
            </div>
            <h2 className="font-display font-bold text-3xl text-white">
              DESTAQUES DA TEMPORADA 04
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setActiveTab('lore')}
            className="text-xs font-mono text-[#06B6D4] hover:underline flex items-center gap-1"
          >
            Conhecer a História Geopolítica (Lore) <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <div className="hud-card rounded-lg p-5 flex flex-col justify-between space-y-4 hover:border-[#4B6B43] transition-colors">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded bg-[#4B6B43]/20 border border-[#4B6B43] flex items-center justify-center text-emerald-300">
                <Crosshair className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-white">
                Arsenal UK vs RUS
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Opere fuzis M4A1 Block II, CZ Bren 2, AK-12 Ratnik e metralhadoras PKP Pecheneg com
                balística realista e óticas termais/holográficas.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('weapons')}
              className="text-left font-mono text-xs text-[#F59E0B] hover:text-amber-300"
            >
              Inspecionar Arsenal →
            </button>
          </div>

          <div className="hud-card rounded-lg p-5 flex flex-col justify-between space-y-4 hover:border-[#4B6B43] transition-colors">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded bg-[#06B6D4]/15 border border-[#06B6D4]/60 flex items-center justify-center text-[#06B6D4]">
                <Truck className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-white">
                Guerra Mecanizada &amp; Aérea
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Duelos de blindados M2A2 Bradley e Leopard 2A6 contra T-90M Proryv, viaturas Humvee
                / Tigr-M e assaltos aéreos com Mi-8 e Mi-24 Hind.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('vehicles')}
              className="text-left font-mono text-xs text-[#06B6D4] hover:text-cyan-300"
            >
              Ver Catálogo de Viaturas →
            </button>
          </div>

          <div className="hud-card rounded-lg p-5 flex flex-col justify-between space-y-4 hover:border-[#4B6B43] transition-colors">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded bg-[#F59E0B]/15 border border-[#F59E0B]/60 flex items-center justify-center text-[#F59E0B]">
                <Award className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-white">
                Carreira, XP &amp; Insígnias
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Suba de Soldado Recruta até General, desbloqueie insígnias raras e acompanhe seu
                K/D Ratio, vitórias e horas operacionais no painel.
              </p>
            </div>
            <button
              type="button"
              onClick={() => (currentUser ? setActiveTab('dashboard') : openAuthModal())}
              className="text-left font-mono text-xs text-[#F59E0B] hover:text-amber-300"
            >
              Abrir Painel de Carreira →
            </button>
          </div>

          <div className="hud-card rounded-lg p-5 flex flex-col justify-between space-y-4 hover:border-[#4B6B43] transition-colors">
            <div className="space-y-3">
              <div className="w-10 h-10 rounded bg-purple-500/15 border border-purple-500/60 flex items-center justify-center text-purple-300">
                <Users className="w-5 h-5" />
              </div>
              <h3 className="font-display font-bold text-xl text-white">
                Moderação Ativa &amp; Fair Play
              </h3>
              <p className="text-xs text-slate-400 leading-relaxed">
                Staff brasileira presente diariamente em campo, auditoria transparente de punições e
                proteção rigorosa contra anti-RP e trapaças.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('staff')}
              className="text-left font-mono text-xs text-purple-300 hover:text-purple-200"
            >
              Conhecer a Staff Atual →
            </button>
          </div>
        </div>
      </section>

      {/* KILLFEED AO VIVO NA HOME (ÚLTIMOS 6 ABATES REAIS DO SERVIDOR) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="hud-card rounded-lg p-6 border-[#EF4444]/30 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#EF4444] flex items-center gap-2">
                <Skull className="w-4 h-4" /> TRANSMISSÃO DE COMBATE EM TEMPO REAL
              </div>
              <h2 className="font-display font-bold text-2xl text-white mt-0.5">
                ÚLTIMOS ABATES NO SERVIDOR
                {killfeed?.summary
                  ? ` (UK ${killfeed.summary.afuKills} × ${killfeed.summary.afrfKills} RUS)`
                  : ''}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('killfeed')}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#1A212B] hover:bg-[#4B6B43]/30 border border-[#232B35] hover:border-[#4B6B43] font-mono text-xs text-[#F59E0B] font-semibold transition-colors self-start sm:self-auto"
            >
              <span>Abrir Killfeed Completo &amp; Top 10 da Partida</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {(killfeed?.recentKills ?? []).slice(0, 6).map((ev) => (
              <div
                key={ev.id}
                className={`rounded p-3 border flex items-center justify-between gap-2 text-xs ${
                  ev.isTeamkill
                    ? 'bg-[#261114] border-[#EF4444]/50'
                    : 'bg-[#0B0E11] border-[#232B35]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="font-mono text-[10px] text-slate-500">[{ev.time}]</span>
                  <span className="font-semibold text-white truncate max-w-[115px]">
                    {ev.killerName}
                  </span>
                  <span className="text-slate-500">→</span>
                  <span className="font-semibold text-slate-300 truncate max-w-[115px]">
                    {ev.victimName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 shrink-0 font-mono text-[10px]">
                  {ev.isTeamkill && (
                    <span className="px-1.5 py-0.5 rounded bg-[#EF4444] text-white font-bold">
                      TK
                    </span>
                  )}
                  {ev.isHeadshot && !ev.isTeamkill && (
                    <span className="px-1.5 py-0.5 rounded bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/50">
                      HS
                    </span>
                  )}
                  {ev.distanceM != null && (
                    <span className="text-[#06B6D4] font-semibold">{ev.distanceM}m</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* TOP GLOBAL DE PLAYERS (SQLITE) + TOP SESSÃO ATUAL */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6">
        <div className="hud-card rounded-lg p-6 space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
                <Target className="w-4 h-4" /> RANKING OFICIAL DO SERVIDOR MCB
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                {rankingTab === 'global'
                  ? 'TOP GLOBAL DE PLAYERS (GERAL)'
                  : 'MELHORES OPERADORES NA SESSÃO ATUAL'}
              </h2>
            </div>

            <div className="flex items-center gap-1 bg-[#0B0E11] p-1 rounded border border-[#232B35] self-start md:self-auto">
              <button
                type="button"
                onClick={() => setRankingTab('global')}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  rankingTab === 'global'
                    ? 'bg-[#F59E0B] text-[#0B0E11]'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Top Global ({globalLeaderboard.length})
              </button>
              <button
                type="button"
                onClick={() => setRankingTab('session')}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  rankingTab === 'session'
                    ? 'bg-[#4B6B43] text-white'
                    : 'text-slate-300 hover:text-white'
                }`}
              >
                Sessão Atual ({liveTopOperators.length})
              </button>
            </div>
          </div>

          {rankingTab === 'global' ? (
            globalLeaderboard.length === 0 ? (
              <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-6 text-center font-mono text-xs text-slate-400">
                Nenhum operador cadastrado no Top Global ainda. Faça login pela Steam ou Discord e
                sincronize sua conta para estrear o ranking!
              </div>
            ) : (
              <div className="overflow-x-auto border border-[#232B35] rounded-lg">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-[#0B0E11] border-b border-[#232B35] font-mono text-[11px] uppercase text-slate-400">
                      <th className="py-3 px-4">#</th>
                      <th className="py-3 px-4">Operador</th>
                      <th className="py-3 px-4">Patente / Nível</th>
                      <th className="py-3 px-4">Kills / Deaths</th>
                      <th className="py-3 px-4">K/D</th>
                      <th className="py-3 px-4">HS</th>
                      <th className="py-3 px-4">Arma Favorita</th>
                      <th className="py-3 px-4 text-right">XP Global</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#232B35] text-xs sm:text-sm">
                    {globalLeaderboard.slice(0, 15).map((op) => {
                      const prog = computeProgressFromTotalXp(op.totalXp);
                      return (
                        <tr key={op.accountKey} className="hover:bg-[#1A212B]/60">
                          <td className="py-3 px-4 font-mono font-bold text-[#F59E0B]">
                            #{op.rankPosition}
                          </td>
                          <td className="py-3 px-4">
                            <div className="flex items-center gap-2.5">
                              {op.avatarUrl ? (
                                <img
                                  src={op.avatarUrl}
                                  alt={op.nickname}
                                  className="w-7 h-7 rounded object-cover border border-[#232B35]"
                                />
                              ) : (
                                <div className="w-7 h-7 rounded bg-[#0B0E11] border border-[#232B35] flex items-center justify-center font-mono text-[10px] text-[#06B6D4]">
                                  {op.nickname.slice(0, 2).toUpperCase()}
                                </div>
                              )}
                              <div>
                                <div className="font-semibold text-white flex items-center gap-1.5">
                                  {op.rankPosition === 1 && (
                                    <Medal className="w-3.5 h-3.5 text-[#F59E0B]" />
                                  )}
                                  {op.nickname}
                                  {op.betaTesterNumber && op.betaTesterNumber <= 20 && (
                                    <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-purple-500/20 border border-purple-400/60 text-purple-200">
                                      BETA #{String(op.betaTesterNumber).padStart(2, '0')}
                                    </span>
                                  )}
                                  {op.isPlayingNow && (
                                    <span className="font-mono text-[9px] px-1.5 py-0.5 rounded bg-emerald-500/20 border border-emerald-500/50 text-emerald-300">
                                      JOGANDO
                                    </span>
                                  )}
                                </div>
                                <div className="font-mono text-[10px] text-slate-500">
                                  {op.faction}
                                </div>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs">
                            <span className="text-[#06B6D4] font-semibold">Nv.{prog.level}</span>{' '}
                            <span className="text-slate-300">{prog.rank}</span>
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-slate-200">
                            {op.totalKills} / {op.totalDeaths}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-[#06B6D4] font-semibold">
                            {calculateKdRatio(op.totalKills, op.totalDeaths)}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-emerald-300">
                            {op.totalHeadshots}
                          </td>
                          <td className="py-3 px-4 text-xs text-slate-300 truncate max-w-[160px]">
                            {op.favoriteWeapon}
                          </td>
                          <td className="py-3 px-4 font-mono text-xs text-right font-bold text-[#F59E0B]">
                            {op.totalXp.toLocaleString('pt-BR')} XP
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )
          ) : liveTopOperators.length === 0 ? (
            <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-6 text-center font-mono text-xs text-slate-400">
              Aguardando os primeiros abates reais da sessão atual no servidor Arma Reforger...
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
              {liveTopOperators.map((op, idx) => (
                <div
                  key={op.uuid || `${op.nickname}-${idx}`}
                  className={`rounded-lg p-4 border ${
                    idx === 0
                      ? 'bg-gradient-to-b from-[#F59E0B]/15 to-[#0B0E11] border-[#F59E0B]/60'
                      : 'bg-[#0B0E11] border-[#232B35]'
                  }`}
                >
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span className={idx === 0 ? 'text-[#F59E0B] font-bold' : 'text-slate-400'}>
                      #{idx + 1} AO VIVO
                    </span>
                    <span
                      className={
                        op.factionCode === 'RUS'
                          ? 'text-red-300'
                          : op.factionCode === 'UK'
                          ? 'text-sky-300'
                          : 'text-slate-400'
                      }
                    >
                      {op.factionCode}
                    </span>
                  </div>
                  <div className="font-semibold text-white text-sm mt-2 truncate flex items-center gap-1.5">
                    {idx === 0 && <Medal className="w-4 h-4 text-[#F59E0B] shrink-0" />}
                    {op.nickname}
                  </div>
                  <div className="text-[11px] text-[#06B6D4] font-mono mt-0.5">
                    {op.kills} Kills • {op.headshots} HS
                  </div>
                  <div className="mt-3 pt-2 border-t border-[#232B35] flex justify-between font-mono text-[11px] text-slate-400">
                    <span>K/D {calculateKdRatio(op.kills, op.deaths)}</span>
                    <span className="text-slate-200">
                      {op.longestKillM > 0 ? `${op.longestKillM}m` : '—'}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
