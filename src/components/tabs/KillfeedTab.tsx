import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Crosshair,
  Flame,
  RefreshCw,
  Search,
  Skull,
  Target,
  Trophy,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';

type KillFilter = 'ALL' | 'PVP' | 'HEADSHOT' | 'EXPLOSIVE' | 'TEAMKILL';

function FactionPill({ code, label }: { code: string; label: string }) {
  if (code === 'AFU') {
    return (
      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/50 text-sky-300 shrink-0">
        AFU
      </span>
    );
  }
  if (code === 'AFRF') {
    return (
      <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 border border-[#EF4444]/50 text-red-300 shrink-0">
        AFRF
      </span>
    );
  }
  return (
    <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 border border-[#232B35] text-slate-400 shrink-0">
      {label}
    </span>
  );
}

export const KillfeedTab: React.FC = () => {
  const { killfeed, isSyncingKillfeed, refreshKillfeed, serverStatus } = useServer();
  const [filter, setFilter] = useState<KillFilter>('ALL');
  const [searchNick, setSearchNick] = useState('');

  const recentKills = killfeed?.recentKills ?? [];
  const topKillers = killfeed?.topKillers ?? [];
  const summary = killfeed?.summary;

  const filteredKills = useMemo(() => {
    const q = searchNick.trim().toLowerCase();
    return recentKills.filter((ev) => {
      if (q) {
        const matchesPlayer =
          ev.killerName.toLowerCase().includes(q) || ev.victimName.toLowerCase().includes(q);
        if (!matchesPlayer) return false;
      }
      if (filter === 'PVP') return ev.kind === 'PVP';
      if (filter === 'HEADSHOT') return ev.isHeadshot && !ev.isTeamkill;
      if (filter === 'EXPLOSIVE')
        return ev.damageType === 'FRAGMENTATION' || ev.damageType === 'EXPLOSIVE';
      if (filter === 'TEAMKILL') return ev.isTeamkill;
      return true;
    });
  }, [recentKills, filter, searchNick]);

  const totalFactionKills = (summary?.afuKills ?? 0) + (summary?.afrfKills ?? 0);
  const afuPct =
    totalFactionKills > 0 ? Math.round(((summary?.afuKills ?? 0) / totalFactionKills) * 100) : 50;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* CABEÇALHO DO KILLFEED EM TEMPO REAL */}
      <div className="hud-card hud-corners rounded-lg p-6 space-y-6 bg-gradient-to-r from-[#141920] via-[#141920] to-[#1C1619]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest text-[#EF4444]">
              <span className="relative flex h-2.5 w-2.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#EF4444] opacity-75" />
                <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-[#EF4444]" />
              </span>
              TELEMETRIA DE COMBATE EM TEMPO REAL // LOGS OFICIAIS DO SERVIDOR
            </div>
            <h1 className="font-display font-bold text-3xl sm:text-4xl text-white mt-1">
              KILLFEED AO VIVO — {serverStatus?.currentMap ?? 'OPERAÇÃO ATIVA'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Sincronizado automaticamente a cada 12 segundos direto da instância ativa do MCB.
            </p>
          </div>

          <button
            type="button"
            onClick={refreshKillfeed}
            disabled={isSyncingKillfeed}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs sm:text-sm font-semibold border border-[#5B8052] transition-colors self-start lg:self-auto"
          >
            <RefreshCw className={`w-4 h-4 ${isSyncingKillfeed ? 'animate-spin' : ''}`} />
            {isSyncingKillfeed ? 'Sincronizando Logs...' : 'Atualizar Killfeed Agora'}
          </button>
        </div>

        {/* Barra de Domínio de Baixas na Partida: AFU vs AFRF */}
        {summary && (
          <div className="space-y-2.5 pt-2 border-t border-[#232B35]">
            <div className="flex items-center justify-between font-mono text-xs sm:text-sm">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-sm bg-sky-400" />
                <span className="text-sky-300 font-bold">
                  UCRÂNIA (AFU): {summary.afuKills} ABATES
                </span>
              </div>
              <span className="text-slate-400 text-xs hidden sm:inline">
                PLACAR DE ELIMINAÇÕES PVP NA PARTIDA ATUAL
              </span>
              <div className="flex items-center gap-2">
                <span className="text-red-300 font-bold">
                  RÚSSIA (AFRF): {summary.afrfKills} ABATES
                </span>
                <span className="w-2.5 h-2.5 rounded-sm bg-[#EF4444]" />
              </div>
            </div>

            <div className="w-full h-3.5 rounded-full bg-[#EF4444]/80 border border-[#232B35] overflow-hidden flex">
              <div
                className="h-full bg-sky-500 transition-all duration-500"
                style={{ width: `${afuPct}%` }}
              />
            </div>

            {/* Cards Rápidos da Sessão */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="font-mono text-[10px] text-slate-400 uppercase flex items-center justify-between">
                  <span>Baixas na Partida</span>
                  <Skull className="w-3.5 h-3.5 text-slate-400" />
                </div>
                <div className="font-mono font-bold text-2xl text-white mt-1">
                  {summary.totalEvents}
                </div>
              </div>

              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="font-mono text-[10px] text-slate-400 uppercase flex items-center justify-between">
                  <span>Headshots Confirmados</span>
                  <Target className="w-3.5 h-3.5 text-[#F59E0B]" />
                </div>
                <div className="font-mono font-bold text-2xl text-[#F59E0B] mt-1">
                  {summary.totalHeadshots}
                </div>
              </div>

              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3">
                <div className="font-mono text-[10px] text-slate-400 uppercase flex items-center justify-between">
                  <span>Abate Mais Longo</span>
                  <Crosshair className="w-3.5 h-3.5 text-[#06B6D4]" />
                </div>
                <div className="font-mono font-bold text-xl text-[#06B6D4] mt-1">
                  {summary.longestShot.distanceM > 0 ? `${summary.longestShot.distanceM}m` : '—'}
                </div>
                {summary.longestShot.killer && (
                  <div className="text-[11px] text-slate-400 truncate">
                    por {summary.longestShot.killer}
                  </div>
                )}
              </div>

              <div className="bg-[#0B0E11] border border-[#EF4444]/40 rounded p-3">
                <div className="font-mono text-[10px] text-red-300 uppercase flex items-center justify-between">
                  <span>Teamkills (Fogo Amigo)</span>
                  <AlertTriangle className="w-3.5 h-3.5 text-[#EF4444]" />
                </div>
                <div className="font-mono font-bold text-2xl text-[#EF4444] mt-1">
                  {summary.totalTeamkills}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* GRID PRINCIPAL: STREAM DE ABATES + TOP ARTILHEIROS DA PARTIDA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Coluna Principal: Feed de Abates */}
        <div className="lg:col-span-8 hud-card rounded-lg p-5 sm:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="font-display font-bold text-2xl text-white flex items-center gap-2">
              <Crosshair className="w-5 h-5 text-[#F59E0B]" />
              REGISTRO DE ABATES EM TEMPO REAL
            </h2>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchNick}
                onChange={(e) => setSearchNick(e.target.value)}
                placeholder="Filtrar jogador..."
                className="w-full pl-9 pr-3 py-1.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
              />
            </div>
          </div>

          {/* Filtros Rápidos */}
          <div className="flex flex-wrap gap-2">
            {(
              [
                { id: 'ALL', label: 'Todos Recentes' },
                { id: 'PVP', label: 'Apenas PvP' },
                { id: 'HEADSHOT', label: 'Headshots 🎯' },
                { id: 'EXPLOSIVE', label: 'Artilharia / Explosão 💥' },
                { id: 'TEAMKILL', label: 'Teamkills 🚨' },
              ] as const
            ).map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilter(btn.id)}
                className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                  filter === btn.id
                    ? btn.id === 'TEAMKILL'
                      ? 'bg-[#EF4444] text-white border-[#EF4444]'
                      : 'bg-[#4B6B43] text-white border-[#5B8052]'
                    : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-slate-500'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>

          {/* Lista Cronológica */}
          <div className="space-y-2 max-h-[680px] overflow-y-auto pr-1">
            {filteredKills.length === 0 ? (
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-8 text-center font-mono text-xs text-slate-400">
                {killfeed?.error
                  ? `Aviso de conexão: ${killfeed.error}`
                  : 'Nenhum abate correspondente ao filtro selecionado no momento.'}
              </div>
            ) : (
              filteredKills.map((ev) => (
                <div
                  key={ev.id}
                  className={`rounded-lg p-3 border transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 ${
                    ev.isTeamkill
                      ? 'bg-[#261114] border-[#EF4444]/60'
                      : ev.isHeadshot
                      ? 'bg-[#0B0E11] border-[#F59E0B]/50'
                      : 'bg-[#0B0E11] border-[#232B35] hover:border-slate-700'
                  }`}
                >
                  {/* Esquerda: Horário + Atirador -> Vítima */}
                  <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm min-w-0">
                    <span className="font-mono text-[11px] text-slate-500 shrink-0">
                      [{ev.time}]
                    </span>

                    {ev.kind === 'ENVIRONMENT' ? (
                      <>
                        <FactionPill code={ev.victimFactionCode} label={ev.victimFaction} />
                        <span className="font-semibold text-slate-200">{ev.victimName}</span>
                        <span className="text-slate-500 text-xs">morreu em operação</span>
                      </>
                    ) : (
                      <>
                        <FactionPill code={ev.killerFactionCode} label={ev.killerFaction} />
                        <span className="font-semibold text-white truncate max-w-[160px]">
                          {ev.killerName}
                        </span>

                        <span className="font-mono text-xs px-1.5 py-0.5 rounded bg-[#141920] border border-[#232B35] text-slate-400 flex items-center gap-1">
                          {ev.damageType === 'FRAGMENTATION' || ev.damageType === 'EXPLOSIVE' ? (
                            <Flame className="w-3 h-3 text-orange-400" />
                          ) : (
                            <Crosshair className="w-3 h-3 text-[#06B6D4]" />
                          )}
                          <span>→</span>
                        </span>

                        <FactionPill code={ev.victimFactionCode} label={ev.victimFaction} />
                        <span className="font-semibold text-slate-300 truncate max-w-[160px]">
                          {ev.victimName}
                        </span>
                      </>
                    )}
                  </div>

                  {/* Direita: Distância, Zona Corporal, Tags */}
                  <div className="flex flex-wrap items-center gap-1.5 shrink-0 font-mono text-[11px]">
                    {ev.isTeamkill && (
                      <span className="px-2 py-0.5 rounded bg-[#EF4444] text-white font-bold uppercase">
                        TEAMKILL
                      </span>
                    )}
                    {ev.isHeadshot && !ev.isTeamkill && (
                      <span className="px-2 py-0.5 rounded bg-[#F59E0B]/20 border border-[#F59E0B] text-[#F59E0B] font-bold">
                        HEADSHOT
                      </span>
                    )}
                    <span className="px-2 py-0.5 rounded bg-[#141920] border border-[#232B35] text-slate-300">
                      {ev.damageLabel} • {ev.hitZoneLabel}
                    </span>
                    {ev.distanceM != null && (
                      <span className="px-2 py-0.5 rounded bg-[#141920] border border-[#06B6D4]/40 text-[#06B6D4] font-semibold">
                        {ev.distanceM}m
                      </span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Coluna Lateral: Top 10 Operadores da Partida Atual */}
        <div className="lg:col-span-4 hud-card rounded-lg p-5 sm:p-6 space-y-4 h-fit">
          <div>
            <div className="font-mono text-[10px] uppercase tracking-widest text-[#F59E0B] flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5" /> LÍDERES DA PARTIDA AO VIVO
            </div>
            <h2 className="font-display font-bold text-xl text-white mt-0.5">
              TOP 10 ABATES NA SESSÃO
            </h2>
          </div>

          <div className="space-y-2.5">
            {topKillers.length === 0 ? (
              <div className="text-xs text-slate-400 font-mono py-4 text-center">
                Aguardando dados da sessão atual...
              </div>
            ) : (
              topKillers.map((plr, idx) => {
                const kd = plr.deaths > 0 ? (plr.kills / plr.deaths).toFixed(2) : plr.kills.toFixed(2);
                return (
                  <div
                    key={plr.uuid}
                    className={`rounded-lg p-3 border ${
                      idx === 0
                        ? 'bg-gradient-to-r from-[#F59E0B]/15 to-[#0B0E11] border-[#F59E0B]/60'
                        : 'bg-[#0B0E11] border-[#232B35]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`font-mono text-xs font-bold ${
                            idx === 0 ? 'text-[#F59E0B]' : 'text-slate-400'
                          }`}
                        >
                          #{idx + 1}
                        </span>
                        <FactionPill code={plr.factionCode} label={plr.factionLabel} />
                        <button
                          type="button"
                          onClick={() => setSearchNick(plr.nickname)}
                          className="font-semibold text-xs sm:text-sm text-white hover:text-[#06B6D4] truncate text-left"
                          title="Clique para filtrar os abates deste jogador"
                        >
                          {plr.nickname}
                        </button>
                      </div>
                      <span className="font-mono font-bold text-sm text-emerald-400 shrink-0">
                        {plr.kills} Kills
                      </span>
                    </div>

                    <div className="mt-2 pt-2 border-t border-[#232B35]/80 flex items-center justify-between font-mono text-[11px] text-slate-400">
                      <span>
                        K/D <strong className="text-[#06B6D4]">{kd}</strong> ({plr.kills}/
                        {plr.deaths})
                      </span>
                      <span>
                        HS: <strong className="text-[#F59E0B]">{plr.headshots}</strong> • Máx:{' '}
                        <strong className="text-slate-200">{plr.longestKillM}m</strong>
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
