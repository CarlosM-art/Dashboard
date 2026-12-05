import React, { useMemo, useState } from 'react';
import {
  Ban,
  Check,
  ClipboardList,
  Copy,
  Eye,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  ShieldAlert,
  Users,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { calculateKdRatio } from '../../data/progressionData';
import { PlayerStatus } from '../../types/mcb';
import { StaffLogsGate } from '../staff/StaffLogsGate';

export const AdminPanel: React.FC = () => {
  const {
    currentUser,
    serverStatus,
    staffLogs,
    isSyncingStaff,
    refreshStaffLogs,
    lockStaffLogs,
    pushToast,
  } = useServer();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlayerStatus>('all');
  const [copiedGuidKey, setCopiedGuidKey] = useState<string | null>(null);

  const officialPlayers = staffLogs?.officialPlayers ?? [];
  const officialBans = staffLogs?.officialBans ?? [];
  const officialModLogs = staffLogs?.officialModerationLogs ?? [];

  const filteredPlayers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return officialPlayers.filter((p) => {
      const matchesStatus = statusFilter === 'all' ? true : p.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        p.nickname.toLowerCase().includes(q) ||
        (p.guid && p.guid.toLowerCase().includes(q)) ||
        (p.beGuid && p.beGuid.toLowerCase().includes(q)) ||
        (p.ban?.reason && p.ban.reason.toLowerCase().includes(q)) ||
        (p.ban?.bannedBy && p.ban.bannedBy.toLowerCase().includes(q))
      );
    });
  }, [officialPlayers, searchQuery, statusFilter]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="hud-card rounded-lg p-8 border-[#EF4444]/60">
          <ShieldAlert className="w-12 h-12 text-[#EF4444] mx-auto mb-3" />
          <h2 className="font-display font-bold text-2xl text-white">
            ACESSO RESTRITO AO ALTO COMANDO
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Faça login utilizando uma conta com permissão de Administrador para acessar a gestão de
            jogadores, banimentos oficiais e histórico de moderação.
          </p>
        </div>
      </div>
    );
  }

  const counts = {
    total: officialPlayers.length,
    online: officialPlayers.filter((p) => p.status === 'online').length,
    offline: officialPlayers.filter((p) => p.status === 'offline').length,
    banned: officialPlayers.filter((p) => p.status === 'banned').length,
  };

  const copyGuid = async (guid: string, key: string) => {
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
    setCopiedGuidKey(key);
    pushToast({
      type: 'info',
      title: 'GUID Copiado',
      message: guid,
    });
    setTimeout(() => setCopiedGuidKey(null), 1800);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho Administrativo */}
      <div className="hud-card hud-corners rounded-lg p-6 border-[#EF4444]/40 bg-gradient-to-r from-[#141920] to-[#231417]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#EF4444] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> CENTRAL ADMINISTRATIVA OFICIAL MCB
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#06B6D4]/15 border border-[#06B6D4]/40 text-[#06B6D4]">
                <Eye className="w-3 h-3" /> SOMENTE LEITURA (RAZEHOST INTACTA)
              </span>
            </div>
            <h1 className="font-display font-bold text-3xl text-white mt-1">
              GESTÃO DE JOGADORES &amp; BANIDOS OFICIAIS
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Operando como <strong className="text-[#F59E0B]">{currentUser.nickname}</strong>.
              Dados lidos em tempo real de <code className="font-mono text-xs">ServerAdminTools</code>{' '}
              e <code className="font-mono text-xs">CGG_AdminTools</code> sem modificar nenhum arquivo
              do servidor.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={refreshStaffLogs}
              disabled={isSyncingStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs font-semibold border border-[#5B8052]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingStaff ? 'animate-spin' : ''}`} />
              Atualizar Dados Reais
            </button>
            <button
              type="button"
              onClick={lockStaffLogs}
              className="px-3.5 py-2 rounded bg-[#141920] hover:bg-[#EF4444]/15 text-slate-300 hover:text-red-300 text-xs font-semibold border border-[#232B35] hover:border-[#EF4444]/50"
            >
              Bloquear Chave
            </button>
          </div>
        </div>
      </div>

      <StaffLogsGate>
        {/* KPIs REAIS DO SERVIDOR */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 font-mono">
          <div className="hud-card rounded-lg p-4">
            <div className="text-[10px] text-slate-400 uppercase">Jogadores Online (A2S)</div>
            <div className="text-2xl font-bold text-emerald-400 mt-1">
              {serverStatus?.onlinePlayers ?? counts.online} / {serverStatus?.maxPlayers ?? 128}
            </div>
          </div>
          <div className="hud-card rounded-lg p-4">
            <div className="text-[10px] text-slate-400 uppercase">Online na Lista Oficial</div>
            <div className="text-2xl font-bold text-[#06B6D4] mt-1">{counts.online}</div>
          </div>
          <div className="hud-card rounded-lg p-4 border-[#EF4444]/40">
            <div className="text-[10px] text-red-300 uppercase">Banidos Oficiais (CGG + SAT)</div>
            <div className="text-2xl font-bold text-[#EF4444] mt-1">{officialBans.length}</div>
          </div>
          <div className="hud-card rounded-lg p-4">
            <div className="text-[10px] text-slate-400 uppercase flex items-center gap-1">
              <MapPin className="w-3 h-3 text-[#F59E0B]" /> Mapa Atual Real
            </div>
            <div className="text-lg font-bold text-[#F59E0B] mt-1 truncate">
              {serverStatus?.currentMap ?? 'Orlivka 7'}
            </div>
          </div>
        </div>

        {/* TABELA OFICIAL DE JOGADORES ONLINE, SESSÃO E BANIDOS */}
        <section className="hud-card rounded-lg p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase tracking-wider">
                <Users className="w-4 h-4" /> Lista Oficial do Servidor (Online + Sessão + Banidos)
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                BANCO OFICIAL DE OPERADORES &amp; BANIMENTOS
              </h2>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Buscar por Nick, GUID, motivo ou admin..."
                  className="w-full sm:w-72 pl-9 pr-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1 bg-[#0B0E11] p-1 rounded border border-[#232B35]">
                <Filter className="w-3.5 h-3.5 text-slate-500 ml-1.5 mr-1 hidden sm:block" />
                {(
                  [
                    { id: 'all', label: `Todos (${counts.total})` },
                    { id: 'online', label: `Online (${counts.online})` },
                    { id: 'offline', label: `Offline (${counts.offline})` },
                    { id: 'banned', label: `Banidos (${counts.banned})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setStatusFilter(tab.id)}
                    className={`px-2.5 py-1 rounded text-xs font-medium transition-colors ${
                      statusFilter === tab.id
                        ? tab.id === 'banned'
                          ? 'bg-[#EF4444] text-white'
                          : 'bg-[#4B6B43] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="overflow-x-auto border border-[#232B35] rounded-lg max-h-[560px] overflow-y-auto">
            <table className="w-full text-left border-collapse">
              <thead className="sticky top-0 z-10">
                <tr className="bg-[#0B0E11] border-b border-[#232B35] font-mono text-[11px] uppercase tracking-wider text-slate-400">
                  <th className="py-3.5 px-4">Jogador &amp; Equipe</th>
                  <th className="py-3.5 px-4">Bohemia GUID</th>
                  <th className="py-3.5 px-4">K/D Sessão</th>
                  <th className="py-3.5 px-4">TKs</th>
                  <th className="py-3.5 px-4">Status Oficial &amp; Banimento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#232B35] text-sm">
                {filteredPlayers.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-8 text-center text-slate-400 text-xs font-mono">
                      Nenhum jogador encontrado para o filtro selecionado.
                    </td>
                  </tr>
                ) : (
                  filteredPlayers.map((player, idx) => {
                    const kd = calculateKdRatio(player.kills, player.deaths);
                    const rowKey = `${player.guid || player.nickname}-${idx}`;

                    return (
                      <tr
                        key={rowKey}
                        className={`transition-colors ${
                          player.status === 'banned'
                            ? 'bg-[#EF4444]/5 hover:bg-[#EF4444]/10'
                            : 'hover:bg-[#1A212B]/60'
                        }`}
                      >
                        <td className="py-3 px-4">
                          <div className="flex items-center gap-2">
                            {player.factionCode === 'UK' && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-sky-500/15 border border-sky-400/50 text-sky-300">
                                UK
                              </span>
                            )}
                            {player.factionCode === 'RUS' && (
                              <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444]/15 border border-[#EF4444]/50 text-red-300">
                                RUS
                              </span>
                            )}
                            <div>
                              <div className="font-semibold text-white">{player.nickname}</div>
                              <div className="font-mono text-[10px] text-slate-500">
                                Visto: {player.lastSeenTime}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="py-3 px-4 font-mono text-xs">
                          {player.guid ? (
                            <button
                              type="button"
                              onClick={() => copyGuid(player.guid!, rowKey)}
                              className="inline-flex items-center gap-1.5 px-2 py-1 rounded bg-[#0B0E11] hover:bg-[#141920] border border-[#232B35] hover:border-[#06B6D4] text-[#06B6D4] transition-colors"
                              title="Copiar Bohemia GUID"
                            >
                              <span>
                                {player.guid.slice(0, 8)}...{player.guid.slice(-6)}
                              </span>
                              {copiedGuidKey === rowKey ? (
                                <Check className="w-3.5 h-3.5 text-emerald-400" />
                              ) : (
                                <Copy className="w-3 h-3 text-slate-400" />
                              )}
                            </button>
                          ) : (
                            <span className="text-slate-500">—</span>
                          )}
                        </td>

                        <td className="py-3 px-4 font-mono text-xs">
                          <span className="text-[#06B6D4] font-semibold">{kd}</span>
                          <span className="text-slate-500 ml-1.5">
                            ({player.kills}/{player.deaths})
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono text-xs">
                          {player.teamkills > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#EF4444]/20 text-red-300 border border-[#EF4444]/40 font-bold">
                              {player.teamkills} TK
                            </span>
                          ) : (
                            <span className="text-slate-500">0</span>
                          )}
                        </td>

                        <td className="py-3 px-4">
                          {player.status === 'online' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-xs">
                              <span className="w-2 h-2 rounded-full bg-emerald-400" />
                              Online
                            </span>
                          )}
                          {player.status === 'offline' && (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-slate-700/30 border border-slate-600/40 text-slate-300 font-mono text-xs">
                              <span className="w-2 h-2 rounded-full bg-slate-500" />
                              Offline (Sessão)
                            </span>
                          )}
                          {player.status === 'banned' && player.ban && (
                            <div className="space-y-1 max-w-md">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/60 text-red-300 font-mono text-xs font-semibold">
                                  <Ban className="w-3 h-3" />
                                  Banido ({player.ban.duration})
                                </span>
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B0E11] border border-[#232B35] text-[#F59E0B]">
                                  {player.ban.source}
                                </span>
                                <span className="font-mono text-[10px] text-slate-400">
                                  por <strong className="text-slate-200">{player.ban.bannedBy}</strong>
                                </span>
                              </div>
                              <div className="text-[11px] text-red-200/80 line-clamp-2">
                                {player.ban.reason}
                              </div>
                            </div>
                          )}
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        {/* HISTÓRICO OFICIAL DE MODERAÇÃO (CGG_AdminTools) */}
        <section className="hud-card rounded-lg p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <div className="flex items-center gap-2 text-[#06B6D4] font-mono text-xs uppercase tracking-wider">
                <ClipboardList className="w-4 h-4" /> CGG_AdminTools/moderation_history.json (Brasília)
              </div>
              <h2 className="font-display font-bold text-2xl text-white">
                HISTÓRICO OFICIAL DE MODERAÇÃO DO SERVIDOR
              </h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              {officialModLogs.length} registros recentes
            </span>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {officialModLogs.length === 0 ? (
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-6 text-center font-mono text-xs text-slate-400">
                Nenhum registro de moderação encontrado.
              </div>
            ) : (
              officialModLogs.map((log) => (
                <div
                  key={log.id}
                  className="bg-[#0B0E11] border border-[#232B35] rounded p-3 text-xs font-mono space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span
                        className={`px-2 py-0.5 rounded border text-[10px] font-bold ${
                          log.actionType === 'BAN'
                            ? 'bg-[#EF4444]/20 text-red-300 border-[#EF4444]/50'
                            : log.actionType === 'UNBAN'
                            ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                            : 'bg-[#F59E0B]/20 text-amber-200 border-[#F59E0B]/50'
                        }`}
                      >
                        {log.actionType}
                      </span>
                      <span className="text-[#F59E0B] font-semibold">{log.adminNick}</span>
                      <span className="text-slate-500">→</span>
                      <span className="text-white font-semibold">{log.targetNick}</span>
                      {log.duration && (
                        <span className="text-red-300 text-[10px]">[{log.duration}]</span>
                      )}
                    </div>
                    <span className="text-slate-500 text-[11px]">{log.timestamp}</span>
                  </div>
                  <div className="text-slate-300 font-sans text-xs">{log.reason}</div>
                </div>
              ))
            )}
          </div>
        </section>
      </StaffLogsGate>
    </div>
  );
};
