import React, { useEffect, useMemo, useState } from 'react';
import {
  Ban,
  Check,
  ClipboardList,
  Copy,
  Crown,
  Filter,
  Inbox,
  MapPin,
  Megaphone,
  Radio,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Unlock,
  UserX,
  Users,
  X,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { calculateKdRatio } from '../../data/progressionData';
import { OfficialServerPlayer, PlayerStatus } from '../../types/mcb';
import { StaffLogsGate } from '../staff/StaffLogsGate';
import { AdminTicketsTab } from './AdminTicketsTab';
import { OwnerAdminsPanel } from './OwnerAdminsPanel';

const BAN_REASONS = [
  'Uso de Cheats / Hack',
  'Teamkill Intencional (TK)',
  'Anti-RP / Quebra de Regras',
  'Toxicidade / Desrespeito',
  'Exploit / Ataque a Main Base',
];

const BAN_DURATIONS: { label: string; seconds: number }[] = [
  { label: '1 hora', seconds: 3600 },
  { label: '24 horas', seconds: 86400 },
  { label: '7 dias', seconds: 604800 },
  { label: '30 dias', seconds: 2592000 },
  { label: 'Permanente', seconds: 0 },
];

export const AdminPanel: React.FC = () => {
  const {
    currentUser,
    serverStatus,
    tickets,
    staffLogs,
    staffUnlocked,
    isSyncingStaff,
    refreshStaffLogs,
    lockStaffLogs,
    rconStatus,
    checkRconStatus,
    executeRconAction,
    sendRconAnnouncement,
    pushToast,
  } = useServer();

  const [adminSection, setAdminSection] = useState<'rcon' | 'tickets' | 'owner-admins'>('rcon');
  const openTicketsCount = tickets.filter(
    (t) => t.status === 'Aberto' || t.status === 'Em Atendimento'
  ).length;

  const [announceTarget, setAnnounceTarget] = useState<'ALL' | 'UK' | 'RUS'>('ALL');
  const [announceMode, setAnnounceMode] = useState<'BOTH' | 'POPUP' | 'CHAT'>('CHAT');
  const [announceMessage, setAnnounceMessage] = useState('');
  const [sendingAnnounce, setSendingAnnounce] = useState(false);

  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | PlayerStatus>('all');
  const [copiedGuidKey, setCopiedGuidKey] = useState<string | null>(null);
  const [banTarget, setBanTarget] = useState<OfficialServerPlayer | null>(null);
  const [banReason, setBanReason] = useState(BAN_REASONS[0]);
  const [customReason, setCustomReason] = useState('');
  const [banDurationSecs, setBanDurationSecs] = useState<number>(86400);
  const [busyGuid, setBusyGuid] = useState<string | null>(null);

  useEffect(() => {
    if (staffUnlocked) {
      checkRconStatus();
    }
  }, [staffUnlocked, checkRconStatus]);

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
            jogadores, banimentos oficiais e comandos RCON.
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
    pushToast({ type: 'info', title: 'GUID Copiado', message: guid });
    setTimeout(() => setCopiedGuidKey(null), 1800);
  };

  const handleConfirmBan = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!banTarget?.guid) return;
    setBusyGuid(banTarget.guid);
    try {
      const finalReason = customReason.trim() || banReason;
      const res = await executeRconAction('ban', {
        guid: banTarget.guid,
        playerName: banTarget.nickname,
        durationSeconds: banDurationSecs,
        reason: finalReason,
      });
      if (res.ok) {
        setBanTarget(null);
        setCustomReason('');
      }
    } finally {
      setBusyGuid(null);
    }
  };

  const handleQuickKick = async (player: OfficialServerPlayer) => {
    if (!player.guid) return;
    setBusyGuid(player.guid);
    try {
      await executeRconAction('kick', { guid: player.guid, playerName: player.nickname });
    } finally {
      setBusyGuid(null);
    }
  };

  const handleQuickUnban = async (player: OfficialServerPlayer) => {
    if (!player.guid) return;
    setBusyGuid(player.guid);
    try {
      await executeRconAction('unban', { guid: player.guid, playerName: player.nickname });
    } finally {
      setBusyGuid(null);
    }
  };

  const handleSendBroadcast = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announceMessage.trim()) return;
    setSendingAnnounce(true);
    try {
      const res = await sendRconAnnouncement({
        target: announceTarget,
        mode: announceMode,
        message: announceMessage.trim(),
      });
      if (res.ok) {
        setAnnounceMessage('');
      }
    } finally {
      setSendingAnnounce(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho Administrativo */}
      <div className="hud-card hud-corners rounded-lg p-6 border-[#EF4444]/40 bg-gradient-to-r from-[#141920] to-[#231417]">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="font-mono text-[11px] uppercase tracking-widest text-[#EF4444] flex flex-wrap items-center gap-2">
              <ShieldAlert className="w-4 h-4" /> CENTRAL ADMINISTRATIVA OFICIAL MCB // RCON &amp; AUDITORIA
            </div>
            <h1 className="font-display font-bold text-3xl text-white mt-1">
              GESTÃO DE JOGADORES, BANIDOS &amp; RCON
            </h1>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Operando como <strong className="text-[#F59E0B]">{currentUser.nickname}</strong>.
              Leitura em tempo real da RazeHost (sem editar arquivos) + comandos diretos via
              BattlEye RCON.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                refreshStaffLogs();
                checkRconStatus();
              }}
              disabled={isSyncingStaff}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-60 text-white text-xs font-semibold border border-[#5B8052]"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isSyncingStaff ? 'animate-spin' : ''}`} />
              Atualizar Dados &amp; RCON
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

      {/* Sub-abas da Área Administrativa */}
      <div className="flex flex-wrap items-center gap-2 border-b border-[#232B35] pb-3">
        <button
          type="button"
          onClick={() => setAdminSection('rcon')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded text-xs sm:text-sm font-semibold border transition-colors ${
            adminSection === 'rcon'
              ? 'bg-[#EF4444]/20 text-white border-[#EF4444]'
              : 'bg-[#141920] text-slate-300 border-[#232B35] hover:border-slate-500'
          }`}
        >
          <ShieldAlert className="w-4 h-4 text-[#EF4444]" />
          Jogadores, Banidos &amp; RCON
        </button>

        <button
          type="button"
          onClick={() => setAdminSection('tickets')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded text-xs sm:text-sm font-semibold border transition-colors ${
            adminSection === 'tickets'
              ? 'bg-[#F59E0B]/20 text-amber-100 border-[#F59E0B]'
              : 'bg-[#141920] text-slate-300 border-[#232B35] hover:border-[#F59E0B]/50'
          }`}
        >
          <Inbox className="w-4 h-4 text-[#F59E0B]" />
          Tickets Abertos
          {openTicketsCount > 0 && (
            <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#EF4444] text-white font-bold">
              {openTicketsCount}
            </span>
          )}
        </button>

        {currentUser.isOwner && (
          <button
            type="button"
            onClick={() => setAdminSection('owner-admins')}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded text-xs sm:text-sm font-semibold border transition-colors ${
              adminSection === 'owner-admins'
                ? 'bg-[#F59E0B]/25 text-amber-100 border-[#F59E0B]'
                : 'bg-[#141920] text-amber-200 border-[#F59E0B]/40 hover:border-[#F59E0B]'
            }`}
          >
            <Crown className="w-4 h-4 text-[#F59E0B]" />
            Gerenciar Admins (Chave Mestra)
          </button>
        )}
      </div>

      {adminSection === 'owner-admins' && currentUser.isOwner ? (
        <OwnerAdminsPanel />
      ) : adminSection === 'tickets' ? (
        <AdminTicketsTab embedded />
      ) : (
      <StaffLogsGate>
        {/* STATUS DO RCON EM TEMPO REAL */}
        <div
          className={`hud-card rounded-lg p-4 border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
            rconStatus?.connected
              ? 'border-emerald-500/50 bg-emerald-500/5'
              : 'border-[#F59E0B]/50 bg-[#F59E0B]/5'
          }`}
        >
          <div className="flex items-start gap-3">
            <Radio
              className={`w-5 h-5 shrink-0 mt-0.5 ${
                rconStatus?.connected ? 'text-emerald-400' : 'text-[#F59E0B]'
              }`}
            />
            <div className="text-xs sm:text-sm">
              <div className="font-mono font-bold uppercase">
                {rconStatus?.connected ? (
                  <span className="text-emerald-400">
                    BattlEye RCON Conectado (45.146.81.11:25577)
                  </span>
                ) : (
                  <span className="text-[#F59E0B]">
                    BattlEye RCON Desativado no Servidor (Aguardando Configuração)
                  </span>
                )}
              </div>
              <p className="text-slate-300 text-xs mt-0.5">
                {rconStatus?.connected
                  ? 'Botões de Kick, Banir e Desbanir estão operacionais em tempo real via UDP RCON.'
                  : 'O log do servidor informou "[RCON] Init failed" porque rcon.address está com o IP externo. Quando você mesmo alterar para "address": "0.0.0.0" no config.json da RazeHost e reiniciar o servidor, os botões RCON ativam automaticamente.'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={checkRconStatus}
            className="px-3 py-1.5 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#232B35] font-mono text-xs text-slate-200 shrink-0"
          >
            Testar RCON
          </button>
        </div>

        {/* PAINEL DE ENVIO DE AVISO IN-GAME VIA RCON */}
        <section className="hud-card rounded-lg p-6 border-[#06B6D4]/40 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
                <Megaphone className="w-4 h-4 text-[#F59E0B]" /> TRANSMISSÃO REMOTA PARA OS JOGADORES
              </div>
              <h2 className="font-display font-bold text-2xl text-white mt-0.5">
                ENVIAR AVISO IN-GAME (SEM ENTRAR NO SERVIDOR)
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-400">
              Script Enfusion: <code className="text-[#06B6D4]">enfusion/MCB_RconAnnounceCommand.c</code>
            </span>
          </div>

          <form onSubmit={handleSendBroadcast} className="space-y-4">
            <div className="flex flex-wrap items-center gap-3">
              {/* Alvo */}
              <div className="flex items-center gap-1.5 bg-[#0B0E11] p-1 rounded border border-[#232B35]">
                <span className="font-mono text-[10px] uppercase text-slate-500 px-2">Alvo:</span>
                {(
                  [
                    { id: 'ALL', label: 'Todos' },
                    { id: 'UK', label: 'Só UK' },
                    { id: 'RUS', label: 'Só RUS' },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => setAnnounceTarget(t.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                      announceTarget === t.id
                        ? t.id === 'RUS'
                          ? 'bg-[#EF4444]/30 text-red-200 border border-[#EF4444]'
                          : t.id === 'UK'
                          ? 'bg-sky-500/30 text-sky-200 border border-sky-400'
                          : 'bg-[#4B6B43] text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>

              {/* Modo de Exibição */}
              <div className="flex items-center gap-1.5 bg-[#0B0E11] p-1 rounded border border-[#232B35]">
                <span className="font-mono text-[10px] uppercase text-slate-500 px-2">Exibir:</span>
                {(
                  [
                    { id: 'CHAT', label: 'Só Chat (Padrão)' },
                    { id: 'POPUP', label: 'Só Pop-up na Tela' },
                    { id: 'BOTH', label: 'Pop-up + Chat' },
                  ] as const
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setAnnounceMode(m.id)}
                    className={`px-3 py-1 rounded text-xs font-semibold transition-colors ${
                      announceMode === m.id
                        ? 'bg-[#1A212B] text-[#06B6D4] border border-[#06B6D4]/50'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Atalhos Rápidos */}
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="font-mono text-slate-500 uppercase">Modelos rápidos:</span>
              {[
                'ATENÇÃO: Proibido atacar ou campar a Main Base inimiga (sujeito a banimento).',
                'EVENTO OFICIAL MCB começando em breve! Organizem seus esquadrões no rádio.',
                'AVISO: Reinício programado do servidor em 10 minutos para manutenção.',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setAnnounceMessage(preset)}
                  className="px-2.5 py-1 rounded bg-[#0B0E11] hover:bg-[#1A212B] border border-[#232B35] text-slate-300 hover:text-white truncate max-w-[260px]"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-3">
              <div className="flex-1 relative">
                <input
                  type="text"
                  maxLength={200}
                  value={announceMessage}
                  onChange={(e) => setAnnounceMessage(e.target.value)}
                  placeholder="Digite o aviso para aparecer na tela/chat dos jogadores in-game..."
                  className="w-full px-3.5 py-2.5 pr-16 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-sm text-white"
                />
                <span className="absolute right-3 top-1/2 -translate-y-1/2 font-mono text-[10px] text-slate-500">
                  {announceMessage.length}/200
                </span>
              </div>

              <button
                type="submit"
                disabled={sendingAnnounce || !announceMessage.trim()}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-50 text-white text-sm font-semibold border border-[#5B8052] shrink-0 transition-colors"
              >
                <Send className="w-4 h-4" />
                {sendingAnnounce ? 'Enviando...' : 'Enviar Aviso In-Game'}
              </button>
            </div>
          </form>
        </section>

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
                BANCO OFICIAL DE OPERADORES &amp; MODERAÇÃO RCON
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
                  <th className="py-3.5 px-4">K/D</th>
                  <th className="py-3.5 px-4">TKs</th>
                  <th className="py-3.5 px-4">Status Oficial</th>
                  <th className="py-3.5 px-4 text-right">Ações RCON</th>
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
                  filteredPlayers.map((player, idx) => {
                    const kd = calculateKdRatio(player.kills, player.deaths);
                    const rowKey = `${player.guid || player.nickname}-${idx}`;
                    const isBusy = Boolean(player.guid && busyGuid === player.guid);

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
                          <span className="text-slate-500 ml-1">
                            ({player.kills}/{player.deaths})
                          </span>
                        </td>

                        <td className="py-3 px-4 font-mono text-xs">
                          {player.teamkills > 0 ? (
                            <span className="px-2 py-0.5 rounded bg-[#EF4444]/20 text-red-300 border border-[#EF4444]/40 font-bold">
                              {player.teamkills}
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
                              Offline
                            </span>
                          )}
                          {player.status === 'banned' && player.ban && (
                            <div className="space-y-1 max-w-sm">
                              <div className="flex flex-wrap items-center gap-1.5">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[#EF4444]/20 border border-[#EF4444]/60 text-red-300 font-mono text-xs font-semibold">
                                  <Ban className="w-3 h-3" />
                                  {player.ban.duration}
                                </span>
                                <span className="font-mono text-[10px] px-1.5 py-0.5 rounded bg-[#0B0E11] border border-[#232B35] text-[#F59E0B]">
                                  {player.ban.source}
                                </span>
                                <span className="font-mono text-[10px] text-slate-400">
                                  por <strong className="text-slate-200">{player.ban.bannedBy}</strong>
                                </span>
                              </div>
                              <div className="text-[11px] text-red-200/80 line-clamp-1">
                                {player.ban.reason}
                              </div>
                            </div>
                          )}
                        </td>

                        <td className="py-3 px-4 text-right">
                          {!player.guid ? (
                            <span className="font-mono text-[10px] text-slate-500">Sem GUID</span>
                          ) : player.status === 'banned' ? (
                            <button
                              type="button"
                              disabled={isBusy}
                              onClick={() => handleQuickUnban(player)}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-emerald-600/20 hover:bg-emerald-600/35 border border-emerald-500/60 text-emerald-200 text-xs font-semibold transition-colors disabled:opacity-50"
                            >
                              <Unlock className="w-3.5 h-3.5" />
                              Desbanir
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              {player.status === 'online' && (
                                <button
                                  type="button"
                                  disabled={isBusy}
                                  onClick={() => handleQuickKick(player)}
                                  className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#F59E0B]/15 hover:bg-[#F59E0B]/30 border border-[#F59E0B]/60 text-amber-200 text-xs font-semibold transition-colors disabled:opacity-50"
                                  title="Expulsar jogador da partida via RCON"
                                >
                                  <UserX className="w-3.5 h-3.5" />
                                  Kick
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => {
                                  setBanTarget(player);
                                  setBanReason(BAN_REASONS[0]);
                                  setCustomReason('');
                                  setBanDurationSecs(86400);
                                }}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded bg-[#EF4444]/20 hover:bg-[#EF4444] border border-[#EF4444]/70 text-red-200 hover:text-white text-xs font-semibold transition-colors disabled:opacity-50"
                                title="Banir jogador via RCON"
                              >
                                <Ban className="w-3.5 h-3.5" />
                                Banir
                              </button>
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
      )}

      {/* MODAL DE BANIMENTO REAL VIA RCON */}
      {banTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="hud-card rounded-lg w-full max-w-md border-[#EF4444] shadow-2xl overflow-hidden">
            <div className="bg-[#241215] px-5 py-4 border-b border-[#EF4444]/40 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Ban className="w-5 h-5 text-[#EF4444]" />
                <h3 className="font-display font-bold text-lg text-white">
                  BANIR JOGADOR VIA RCON
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setBanTarget(null)}
                className="text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleConfirmBan} className="p-5 space-y-4">
              <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3 text-xs space-y-1">
                <div>
                  <span className="text-slate-400">Jogador:</span>{' '}
                  <strong className="font-mono text-white text-sm">{banTarget.nickname}</strong>
                </div>
                <div className="font-mono text-[11px] text-[#06B6D4] break-all">
                  GUID: {banTarget.guid}
                </div>
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-300 mb-1.5">
                  Motivo Padrão
                </label>
                <select
                  value={banReason}
                  onChange={(e) => setBanReason(e.target.value)}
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
                  Motivo Personalizado (Opcional)
                </label>
                <input
                  type="text"
                  value={customReason}
                  onChange={(e) => setCustomReason(e.target.value)}
                  placeholder="Se preencher, substitui o motivo padrão acima"
                  className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#EF4444] focus:outline-none text-xs text-white"
                />
              </div>

              <div>
                <label className="block font-mono text-xs uppercase text-slate-300 mb-1.5">
                  Duração do Banimento
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {BAN_DURATIONS.map((d) => (
                    <button
                      key={d.label}
                      type="button"
                      onClick={() => setBanDurationSecs(d.seconds)}
                      className={`py-2 px-2.5 rounded border font-mono text-xs transition-colors ${
                        banDurationSecs === d.seconds
                          ? 'bg-[#EF4444]/25 border-[#EF4444] text-white font-semibold'
                          : 'bg-[#0B0E11] border-[#232B35] text-slate-400 hover:text-white'
                      }`}
                    >
                      {d.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setBanTarget(null)}
                  className="px-4 py-2 rounded bg-[#141920] border border-[#232B35] text-xs font-semibold text-slate-300 hover:text-white"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={busyGuid === banTarget.guid}
                  className="px-4 py-2 rounded bg-[#EF4444] hover:bg-red-600 disabled:opacity-60 text-xs font-semibold text-white shadow"
                >
                  {busyGuid === banTarget.guid ? 'Enviando RCON...' : 'Confirmar Banimento RCON'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
