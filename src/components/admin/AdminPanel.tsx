import React, { useMemo, useState } from 'react';
import {
  Ban,
  CheckCircle2,
  ClipboardList,
  Filter,
  MapPin,
  Search,
  ShieldAlert,
  Unlock,
  Users,
  X,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { calculateKdRatio } from '../../data/progressionData';
import { PlayerProfile, PlayerStatus } from '../../types/mcb';

const BAN_REASONS = [
  'Uso de Cheats/Hack',
  'Anti-RP / Fogo Amigo Intencional',
  'Toxicidade / Ofensas no Rádio',
  'Exploit de Base / Mapa',
  'Stream Sniping / Ghosting',
];

const BAN_DURATIONS = ['24 horas', '7 dias', '30 dias', 'Permanente'];

export const AdminPanel: React.FC = () => {
  const {
    currentUser,
    players,
    serverStatus,
    auditLogs,
    handleBanPlayer,
    handleUnbanPlayer,
    handleChangeMap,
  } = useServer();

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlayerStatus>('all');
  const [banModalTarget, setBanModalTarget] = useState<PlayerProfile | null>(null);
  const [selectedReason, setSelectedReason] = useState(BAN_REASONS[0]);
  const [selectedDuration, setSelectedDuration] = useState(BAN_DURATIONS[1]);
  const [banNotes, setBanNotes] = useState('');
  const [processingId, setProcessingId] = useState<string | null>(null);

  const filteredPlayers = useMemo(() => {
    return players.filter((p) => {
      const matchesNick =
        p.nickname.toLowerCase().includes(searchQuery.trim().toLowerCase()) ||
        p.callsign.toLowerCase().includes(searchQuery.trim().toLowerCase());
      const matchesStatus = statusFilter === 'all' ? true : p.status === statusFilter;
      return matchesNick && matchesStatus;
    });
  }, [players, searchQuery, statusFilter]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="hud-card rounded-lg p-8 border-[#EF4444]/60">
          <ShieldAlert className="w-12 h-12 text-[#EF4444] mx-auto mb-3" />
          <h2 className="font-display font-bold text-2xl text-white">
            ACESSO RESTRITO AO ALTO COMANDO
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Faça login utilizando uma conta com permissão de Administrador para acessar as
            ferramentas de moderação e controle de mapa.
          </p>
        </div>
      </div>
    );
  }

  const counts = {
    total: players.length,
    online: players.filter((p) => p.status === 'online').length,
    offline: players.filter((p) => p.status === 'offline').length,
    banned: players.filter((p) => p.status === 'banned').length,
  };

  const openBanModal = (player: PlayerProfile) => {
    setBanModalTarget(player);
    setSelectedReason(BAN_REASONS[0]);
    setSelectedDuration(BAN_DURATIONS[1]);
    setBanNotes('');
  };

  const confirmBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banModalTarget) return;
    setProcessingId(banModalTarget.id);
    try {
      await handleBanPlayer(banModalTarget.id, selectedReason, selectedDuration, banNotes);
      setBanModalTarget(null);
    } finally {
      setProcessingId(null);
    }
  };

  const triggerUnban = async (player: PlayerProfile) => {
    setProcessingId(player.id);
    try {
      await handleUnbanPlayer(player.id);
    } finally {
      setProcessingId(null);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho Administrativo */}
      <div className="hud-card hud-corners rounded-lg p-6 border-[#EF4444]/40 bg-gradient-to-r from-[#141920] to-[#231417]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#EF4444] flex items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> TERMINAL DE COMANDO &amp; AUDITORIA RCON (SIMULADO)
            </div>
            <h1 className="font-display font-bold text-3xl text-white mt-1">
              ÁREA ADMINISTRATIVA MCB
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Operando como <strong className="text-[#F59E0B]">{currentUser.nickname}</strong> (
              {currentUser.rank}). Todas as ações refletem em tempo real no estado global.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center font-mono">
            <div className="bg-[#0B0E11] border border-[#232B35] rounded px-3.5 py-2">
              <div className="text-lg font-bold text-emerald-400">{counts.online}</div>
              <div className="text-[10px] text-slate-400 uppercase">Contas Online</div>
            </div>
            <div className="bg-[#0B0E11] border border-[#232B35] rounded px-3.5 py-2">
              <div className="text-lg font-bold text-slate-200">{counts.total}</div>
              <div className="text-[10px] text-slate-400 uppercase">Registrados</div>
            </div>
            <div className="bg-[#0B0E11] border border-[#EF4444]/40 rounded px-3.5 py-2">
              <div className="text-lg font-bold text-[#EF4444]">{counts.banned}</div>
              <div className="text-[10px] text-red-300 uppercase">Banidos</div>
            </div>
          </div>
        </div>
      </div>

      {/* CONTROLE RÁPIDO DO SERVIDOR & LOGS DE AUDITORIA */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Controle de Mapa Atual */}
        <div className="lg:col-span-5 hud-card rounded-lg p-6 space-y-4">
          <div className="flex items-center gap-2 text-[#F59E0B] font-mono text-xs uppercase tracking-wider">
            <MapPin className="w-4 h-4" /> Controle Rápido do Servidor
          </div>
          <h2 className="font-display font-bold text-xl text-white">
            ROTAÇÃO DE MAPA EM TEMPO REAL
          </h2>
          <p className="text-xs text-slate-400 leading-relaxed">
            Selecione uma operação abaixo para alterar imediatamente o{' '}
            <strong className="text-slate-200">Mapa Atual</strong> exibido na barra global no topo do
            portal.
          </p>

          <div className="space-y-2 pt-1">
            <label className="block font-mono text-xs uppercase text-slate-300">
              Cenário Ativo no Servidor #01
            </label>
            <select
              value={serverStatus?.currentMap ?? ''}
              onChange={(e) => handleChangeMap(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded bg-[#0B0E11] border border-[#4B6B43] focus:border-[#F59E0B] focus:outline-none text-sm text-white font-medium"
            >
              {(serverStatus?.availableMaps ?? []).map((mapName) => (
                <option key={mapName} value={mapName}>
                  {mapName}
                </option>
              ))}
            </select>
          </div>

          <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3.5 font-mono text-xs space-y-1.5">
            <div className="flex justify-between">
              <span className="text-slate-500">MAPA ATUAL:</span>
              <span className="text-[#F59E0B] truncate max-w-[220px]">
                {serverStatus?.currentMap}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">SLOTS ATIVOS:</span>
              <span className="text-[#06B6D4]">
                {serverStatus?.onlinePlayers} / {serverStatus?.maxPlayers}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">TICKRATE SIMULADO:</span>
              <span className="text-emerald-400">{serverStatus?.tickrate ?? 60} FPS Server</span>
            </div>
          </div>
        </div>

        {/* Lista de Logs de Auditoria */}
        <div className="lg:col-span-7 hud-card rounded-lg p-6 flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <div>
              <div className="flex items-center gap-2 text-[#06B6D4] font-mono text-xs uppercase tracking-wider">
                <ClipboardList className="w-4 h-4" /> Rastreabilidade de Comando
              </div>
              <h2 className="font-display font-bold text-xl text-white">LOGS DE AUDITORIA</h2>
            </div>
            <span className="font-mono text-xs text-slate-400">
              {auditLogs.length} registros
            </span>
          </div>

          <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
            {auditLogs.map((log) => {
              const badgeStyle =
                log.actionType === 'BAN'
                  ? 'bg-[#EF4444]/20 text-red-300 border-[#EF4444]/50'
                  : log.actionType === 'UNBAN'
                  ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50'
                  : 'bg-[#06B6D4]/20 text-cyan-200 border-[#06B6D4]/50';

              return (
                <div
                  key={log.id}
                  className="bg-[#0B0E11] border border-[#232B35] rounded p-3 text-xs font-mono space-y-1"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className={`px-2 py-0.5 rounded border text-[10px] ${badgeStyle}`}>
                        {log.actionType}
                      </span>
                      <span className="text-[#F59E0B] font-semibold">{log.adminNick}</span>
                      {log.targetNick && (
                        <>
                          <span className="text-slate-500">→</span>
                          <span className="text-white font-semibold">{log.targetNick}</span>
                        </>
                      )}
                    </div>
                    <span className="text-slate-500 text-[11px]">{log.timestamp}</span>
                  </div>
                  <div className="text-slate-300 font-sans">
                    {log.reason}
                    {log.duration ? (
                      <span className="ml-2 font-mono text-[11px] text-red-300">
                        [Duração: {log.duration}]
                      </span>
                    ) : null}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* TABELA DE GESTÃO E MODERAÇÃO DE JOGADORES */}
      <section className="hud-card rounded-lg p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs uppercase tracking-wider">
              <Users className="w-4 h-4" /> Banco de Operadores MCB
            </div>
            <h2 className="font-display font-bold text-2xl text-white">
              GESTÃO E MODERAÇÃO DE JOGADORES
            </h2>
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
            {/* Busca por Nick */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar por Nick ou Callsign..."
                className="w-full sm:w-64 pl-9 pr-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
              />
            </div>

            {/* Filtro por Status */}
            <div className="flex items-center gap-1 bg-[#0B0E11] p-1 rounded border border-[#232B35]">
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
                      ? 'bg-[#4B6B43] text-white'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Tabela Responsiva */}
        <div className="overflow-x-auto border border-[#232B35] rounded-lg">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#0B0E11] border-b border-[#232B35] font-mono text-[11px] uppercase tracking-wider text-slate-400">
                <th className="py-3.5 px-4">Operador (Nick / Patente)</th>
                <th className="py-3.5 px-4">Nível</th>
                <th className="py-3.5 px-4">K/D Ratio</th>
                <th className="py-3.5 px-4">Horas Jogadas</th>
                <th className="py-3.5 px-4">Status Atual</th>
                <th className="py-3.5 px-4 text-right">Ação Direta</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#232B35] text-sm">
              {filteredPlayers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 text-xs font-mono">
                    Nenhum jogador encontrado para o filtro selecionado.
                  </td>
                </tr>
              ) : (
                filteredPlayers.map((player) => {
                  const kd = calculateKdRatio(player.kills, player.deaths);
                  const isSelfOrAdmin = player.role === 'admin';

                  return (
                    <tr
                      key={player.id}
                      className={`transition-colors ${
                        player.status === 'banned'
                          ? 'bg-[#EF4444]/5 hover:bg-[#EF4444]/10'
                          : 'hover:bg-[#1A212B]/60'
                      }`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded bg-[#0B0E11] border border-[#232B35] flex items-center justify-center font-mono text-[10px] text-[#F59E0B] shrink-0">
                            {player.avatarCode}
                          </div>
                          <div>
                            <div className="font-semibold text-white flex items-center gap-2">
                              {player.nickname}
                              {player.role === 'admin' && (
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#F59E0B]/20 text-[#F59E0B] border border-[#F59E0B]/40">
                                  ADMIN
                                </span>
                              )}
                            </div>
                            <div className="text-xs text-slate-400">{player.rank}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-[#F59E0B] font-semibold">
                        Nv. {player.level}
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs">
                        <span className="text-[#06B6D4] font-semibold">{kd}</span>
                        <span className="text-slate-500 ml-1.5">
                          ({player.kills}/{player.deaths})
                        </span>
                      </td>

                      <td className="py-3.5 px-4 font-mono text-xs text-slate-200">
                        {player.hoursPlayed.toFixed(1)}h
                      </td>

                      <td className="py-3.5 px-4">
                        {player.status === 'online' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-emerald-500/15 border border-emerald-500/40 text-emerald-300 font-mono text-xs">
                            <span className="w-2 h-2 rounded-full bg-emerald-400" />
                            Online
                          </span>
                        )}
                        {player.status === 'offline' && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-slate-700/30 border border-slate-600/40 text-slate-300 font-mono text-xs">
                            <span className="w-2 h-2 rounded-full bg-slate-500" />
                            Offline
                          </span>
                        )}
                        {player.status === 'banned' && (
                          <div>
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/60 text-red-300 font-mono text-xs">
                              <Ban className="w-3 h-3" />
                              Banido ({player.banDetails?.duration ?? 'Ativo'})
                            </span>
                            {player.banDetails?.reason && (
                              <div className="text-[11px] text-red-300/80 mt-0.5">
                                {player.banDetails.reason}
                              </div>
                            )}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-4 text-right">
                        {isSelfOrAdmin ? (
                          <span className="inline-flex items-center gap-1 font-mono text-[11px] text-slate-500">
                            <CheckCircle2 className="w-3.5 h-3.5 text-[#F59E0B]" /> Protegido
                          </span>
                        ) : player.status === 'banned' ? (
                          <button
                            type="button"
                            disabled={processingId === player.id}
                            onClick={() => triggerUnban(player)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/60 text-emerald-200 text-xs font-semibold transition-colors"
                          >
                            <Unlock className="w-3.5 h-3.5" />
                            Desbanir
                          </button>
                        ) : (
                          <button
                            type="button"
                            disabled={processingId === player.id}
                            onClick={() => openBanModal(player)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#EF4444]/20 hover:bg-[#EF4444] border border-[#EF4444]/70 text-red-200 hover:text-white text-xs font-semibold transition-colors"
                          >
                            <Ban className="w-3.5 h-3.5" />
                            Banir
                          </button>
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

      {/* MODAL DE CONFIRMAÇÃO DE BANIMENTO */}
      {banModalTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="hud-card rounded-lg w-full max-w-md border-[#EF4444] shadow-2xl overflow-hidden">
            <div className="bg-[#241215] px-5 py-4 border-b border-[#EF4444]/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ban className="w-5 h-5 text-[#EF4444]" />
                <h3 className="font-display font-bold text-lg text-white">
                  APLICAR PUNIÇÃO TÁTICA
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBanModalTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={confirmBan} className="p-5 space-y-4">
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3 text-xs">
                <span className="text-slate-400">Operador Alvo:</span>{' '}
                <strong className="font-mono text-white text-sm">{banModalTarget.nickname}</strong>{' '}
                <span className="text-slate-500">({banModalTarget.rank})</span>
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-300 mb-1.5">
                  Motivo do Banimento *
                </label>
                <select
                  value={selectedReason}
                  onChange={(e) => setSelectedReason(e.target.value)}
                  className="w-full px-3 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#EF4444] focus:outline-none text-sm text-white"
                >
                  {BAN_REASONS.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-300 mb-1.5">
                  Duração da Penalidade *
                </label>
                <div className="grid grid-cols-2 gap-2">
                  {BAN_DURATIONS.map((dur) => (
                    <button
                      key={dur}
                      type="button"
                      onClick={() => setSelectedDuration(dur)}
                      className={`py-2 px-3 rounded border font-mono text-xs transition-colors ${
                        selectedDuration === dur
                          ? 'bg-[#EF4444]/25 border-[#EF4444] text-white font-semibold'
                          : 'bg-[#0B0E11] border-[#232B35] text-slate-400 hover:text-white'
                      }`}
                    >
                      {dur}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-300 mb-1.5">
                  Observação Interna (Opcional)
                </label>
                <input
                  type="text"
                  value={banNotes}
                  onChange={(e) => setBanNotes(e.target.value)}
                  placeholder="Ex: Ticket #412 / Evidência em vídeo confirmada"
                  className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#EF4444] focus:outline-none text-xs text-white"
                />
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBanModalTarget(null)}
                  className="px-4 py-2 rounded bg-[#141920] border border-[#232B35] text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={processingId === banModalTarget.id}
                  className="px-4 py-2 rounded bg-[#EF4444] hover:bg-red-600 text-xs font-semibold text-white shadow"
                >
                  Confirmar Banimento
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
