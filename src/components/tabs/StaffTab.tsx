import React, { useMemo, useState } from 'react';
import {
  Check,
  Copy,
  LifeBuoy,
  LogIn,
  LogOut,
  RefreshCw,
  Search,
  ShieldCheck,
  Terminal,
  Users,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { StaffChatPanel } from '../staff/StaffChatPanel';
import { StaffConsolePanel } from '../staff/StaffConsolePanel';
import { StaffLogsGate } from '../staff/StaffLogsGate';

export const StaffTab: React.FC = () => {
  const { pushToast, setActiveTab, staffLogs, isSyncingStaff, refreshStaffLogs, lockStaffLogs } =
    useServer();

  // Estados do Monitoramento de Conexões & GUID
  const [logViewMode, setLogViewMode] = useState<'events' | 'roster'>('events');
  const [actionFilter, setActionFilter] = useState<'ALL' | 'JOIN' | 'LEAVE'>('ALL');
  const [guidSearch, setGuidSearch] = useState('');
  const [copiedGuidKey, setCopiedGuidKey] = useState<string | null>(null);

  const connectionLogs = staffLogs?.connectionLogs ?? [];
  const sessionPlayers = staffLogs?.sessionPlayers ?? [];

  const filteredConnectionLogs = useMemo(() => {
    const q = guidSearch.trim().toLowerCase();
    return connectionLogs.filter((item) => {
      if (actionFilter !== 'ALL' && item.action !== actionFilter) return false;
      if (!q) return true;
      return (
        item.playerName.toLowerCase().includes(q) ||
        (item.bohemiaGuid && item.bohemiaGuid.toLowerCase().includes(q)) ||
        (item.beGuid && item.beGuid.toLowerCase().includes(q)) ||
        (item.platformId && item.platformId.toLowerCase().includes(q))
      );
    });
  }, [connectionLogs, actionFilter, guidSearch]);

  const filteredRoster = useMemo(() => {
    const q = guidSearch.trim().toLowerCase();
    if (!q) return sessionPlayers;
    return sessionPlayers.filter(
      (item) =>
        item.playerName.toLowerCase().includes(q) ||
        (item.bohemiaGuid && item.bohemiaGuid.toLowerCase().includes(q)) ||
        (item.beGuid && item.beGuid.toLowerCase().includes(q)) ||
        (item.platformId && item.platformId.toLowerCase().includes(q))
    );
  }, [sessionPlayers, guidSearch]);

  const copyGuid = async (guid: string, label: string, uniqueKey: string) => {
    try {
      await navigator.clipboard.writeText(guid);
    } catch {
      const input = document.createElement('input');
      input.value = guid;
      document.body.appendChild(input);
      input.select();
      document.execCommand('copy');
      document.body.removeChild(input);
    }
    setCopiedGuidKey(uniqueKey);
    pushToast({
      type: 'info',
      title: `${label} Copiado`,
      message: guid,
    });
    setTimeout(() => setCopiedGuidKey(null), 2000);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-10">
      {/* PAINEL EM TEMPO REAL: LOGS DE ENTRADA/SAÍDA & GUID DOS JOGADORES */}
      <StaffLogsGate>
      <section className="hud-card hud-corners rounded-lg p-6 space-y-5 border-[#06B6D4]/40">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 border-b border-[#232B35] pb-4">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
              <Terminal className="w-4 h-4 text-[#F59E0B]" /> TELEMETRIA DA STAFF // SESSÃO ATUAL EM
              TEMPO REAL
            </div>
            <h1 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              LOGS DE ENTRADA / SAÍDA E GUID DOS JOGADORES
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Rastreamento automático de conexões (<strong className="text-emerald-400">JOIN</strong>{' '}
              / <strong className="text-amber-300">LEAVE</strong>),{' '}
              <strong className="text-[#06B6D4]">Bohemia Identity GUID</strong> e{' '}
              <strong className="text-slate-200">BattlEye GUID</strong> direto dos logs da RazeHost.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-[#0B0E11] border border-[#232B35] rounded px-3 py-1.5 font-mono text-xs">
              <span className="text-emerald-400 font-bold">
                +{staffLogs?.summary?.totalJoins ?? 0}
              </span>{' '}
              <span className="text-slate-400">Entradas</span>
              <span className="mx-2 text-slate-600">|</span>
              <span className="text-amber-300 font-bold">
                -{staffLogs?.summary?.totalLeaves ?? 0}
              </span>{' '}
              <span className="text-slate-400">Saídas</span>
            </div>

            <button
              type="button"
              onClick={refreshStaffLogs}
              disabled={isSyncingStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs font-semibold border border-[#5B8052] transition-colors"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingStaff ? 'animate-spin' : ''}`} />
              Atualizar Logs
            </button>
            <button
              type="button"
              onClick={lockStaffLogs}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#141920] hover:bg-[#EF4444]/15 text-slate-300 hover:text-red-300 text-xs font-semibold border border-[#232B35] hover:border-[#EF4444]/50 transition-colors"
            >
              Bloquear
            </button>
          </div>
        </div>

        {/* Barra de Controles: Alternar Modo + Filtros + Busca por Nick/GUID */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <div className="bg-[#0B0E11] p-1 rounded border border-[#232B35] flex items-center gap-1">
              <button
                type="button"
                onClick={() => setLogViewMode('events')}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  logViewMode === 'events'
                    ? 'bg-[#1A212B] text-[#06B6D4] border border-[#06B6D4]/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Histórico Entrada / Saída ({connectionLogs.length})
              </button>
              <button
                type="button"
                onClick={() => setLogViewMode('roster')}
                className={`px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                  logViewMode === 'roster'
                    ? 'bg-[#1A212B] text-[#F59E0B] border border-[#F59E0B]/50'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Diretório de GUIDs da Partida ({sessionPlayers.length})
              </button>
            </div>

            {logViewMode === 'events' && (
              <div className="flex items-center gap-1.5">
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: 'JOIN', label: 'Entraram' },
                    { id: 'LEAVE', label: 'Saíram' },
                  ] as const
                ).map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => setActionFilter(f.id)}
                    className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                      actionFilter === f.id
                        ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                        : 'bg-[#0B0E11] text-slate-300 border-[#232B35] hover:border-slate-500'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="relative w-full lg:w-80">
            <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={guidSearch}
              onChange={(e) => setGuidSearch(e.target.value)}
              placeholder="Buscar por Nickname, Bohemia GUID ou BE GUID..."
              className="w-full pl-9 pr-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
            />
          </div>
        </div>

        {/* Lista de Eventos ou Diretório */}
        {logViewMode === 'events' ? (
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {filteredConnectionLogs.length === 0 ? (
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-6 text-center font-mono text-xs text-slate-400">
                Nenhum registro de conexão encontrado para o filtro informado.
              </div>
            ) : (
              filteredConnectionLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-[#0B0E11] border border-[#232B35] hover:border-slate-700 rounded-lg p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3"
                >
                  <div className="flex flex-wrap items-center gap-2.5 min-w-0">
                    <span className="font-mono text-xs text-slate-500">[{log.time}]</span>

                    {log.action === 'JOIN' ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-[11px] font-bold">
                        <LogIn className="w-3 h-3" /> ENTROU
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-amber-500/15 border border-amber-500/40 text-amber-300 font-mono text-[11px] font-bold">
                        <LogOut className="w-3 h-3" /> SAIU
                      </span>
                    )}

                    <span className="font-semibold text-sm text-white truncate">
                      {log.playerName}
                    </span>
                  </div>

                  {/* GUIDs Copiáveis */}
                  <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                    {log.bohemiaGuid ? (
                      <button
                        type="button"
                        onClick={() =>
                          copyGuid(log.bohemiaGuid!, 'Bohemia GUID', `${log.id}-bi`)
                        }
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#06B6D4] text-slate-200 transition-colors"
                        title="Clique para copiar o Bohemia Identity GUID"
                      >
                        <span className="text-slate-500">GUID:</span>
                        <span className="text-[#06B6D4]">{log.bohemiaGuid}</span>
                        {copiedGuidKey === `${log.id}-bi` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    ) : (
                      <span className="px-2.5 py-1 rounded bg-[#141920] border border-[#232B35] text-slate-500">
                        GUID: não registrado antes da saída
                      </span>
                    )}

                    {log.beGuid && (
                      <button
                        type="button"
                        onClick={() => copyGuid(log.beGuid!, 'BattlEye GUID', `${log.id}-be`)}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#F59E0B] text-slate-300 transition-colors"
                        title="Clique para copiar o BattlEye GUID"
                      >
                        <span className="text-slate-500">BE:</span>
                        <span className="text-[#F59E0B]">
                          {log.beGuid.slice(0, 10)}...{log.beGuid.slice(-4)}
                        </span>
                        {copiedGuidKey === `${log.id}-be` ? (
                          <Check className="w-3.5 h-3.5 text-emerald-400" />
                        ) : (
                          <Copy className="w-3 h-3 text-slate-400" />
                        )}
                      </button>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        ) : (
          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {filteredRoster.map((plr, idx) => (
              <div
                key={`${plr.bohemiaGuid || plr.playerName}-${idx}`}
                className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-3 flex flex-col xl:flex-row xl:items-center justify-between gap-3"
              >
                <div className="flex items-center gap-2.5">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded font-mono text-[11px] border ${
                      plr.status === 'online'
                        ? 'bg-emerald-500/15 border-emerald-500/40 text-emerald-300'
                        : 'bg-slate-800 border-[#232B35] text-slate-400'
                    }`}
                  >
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${
                        plr.status === 'online' ? 'bg-emerald-400' : 'bg-slate-500'
                      }`}
                    />
                    {plr.status === 'online' ? 'ONLINE' : `SAIU ${plr.lastSeenTime}`}
                  </span>
                  <span className="font-semibold text-sm text-white">{plr.playerName}</span>
                </div>

                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  {plr.bohemiaGuid && (
                    <button
                      type="button"
                      onClick={() =>
                        copyGuid(plr.bohemiaGuid!, 'Bohemia GUID', `rst-${idx}-bi`)
                      }
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#06B6D4] text-[#06B6D4]"
                    >
                      <span className="text-slate-500">GUID:</span>
                      <span>{plr.bohemiaGuid}</span>
                      {copiedGuidKey === `rst-${idx}-bi` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  )}
                  {plr.beGuid && (
                    <button
                      type="button"
                      onClick={() => copyGuid(plr.beGuid!, 'BattlEye GUID', `rst-${idx}-be`)}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-[#141920] hover:bg-[#1A212B] border border-[#232B35] hover:border-[#F59E0B] text-[#F59E0B]"
                    >
                      <span className="text-slate-500">BE GUID:</span>
                      <span>{plr.beGuid}</span>
                      {copiedGuidKey === `rst-${idx}-be` ? (
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                      ) : (
                        <Copy className="w-3 h-3 text-slate-400" />
                      )}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <StaffChatPanel />
      <StaffConsolePanel />
      </StaffLogsGate>

      {/* SEÇÃO DE EQUIPE / STAFF ATUAL (FASE ALPHA — SEM DADOS FICTÍCIOS) */}
      <section className="hud-card rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-5">
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-emerald-400 flex items-center gap-2">
              <Users className="w-4 h-4 text-[#F59E0B]" /> ALTO COMANDO &amp; MODERAÇÃO MCB
            </div>
            <h2 className="font-display font-bold text-3xl text-white mt-1">
              STAFF OFICIAL — FASE ALPHA
            </h2>
            <p className="text-sm text-slate-300 mt-1 max-w-2xl">
              O quadro nominal da Staff será preenchido com os membros oficiais do MCB. Para
              denúncias, revisões de banimento ou suporte técnico, abra um chamado oficial pela aba
              de Tickets.
            </p>
          </div>

          <button
            type="button"
            onClick={() => setActiveTab('tickets')}
            className="inline-flex items-center gap-2 px-5 py-3 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white text-sm font-semibold border border-[#5B8052] shrink-0 transition-colors"
          >
            <LifeBuoy className="w-4 h-4 text-[#F59E0B]" />
            Abrir Ticket com a Staff
          </button>
        </div>

        <div className="bg-[#0B0E11] border border-[#232B35] rounded-lg p-5 flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#06B6D4] shrink-0 mt-0.5" />
          <div className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            A área técnica acima (Logs de Conexão/GUID, Chat UK/RUS ao vivo e Logs do Console com
            relatório PDF de Crash) é <strong className="text-white">exclusiva para Administradores autenticados</strong>.
          </div>
        </div>
      </section>
    </div>
  );
};
