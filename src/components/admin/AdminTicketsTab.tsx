import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  Inbox,
  RotateCcw,
  Search,
  Send,
  ShieldAlert,
  ShieldCheck,
  UserCheck,
  XCircle,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { TicketStatus } from '../../types/mcb';

const STATUS_STYLE: Record<TicketStatus, string> = {
  Aberto: 'bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/60',
  'Em Atendimento': 'bg-[#06B6D4]/20 text-cyan-200 border-[#06B6D4]/60',
  Resolvido: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
  Fechado: 'bg-slate-700/40 text-slate-400 border-slate-600/50',
};

type QueueFilter = 'PENDING' | 'ALL' | TicketStatus;

interface AdminTicketsTabProps {
  embedded?: boolean;
}

export const AdminTicketsTab: React.FC<AdminTicketsTabProps> = ({ embedded = false }) => {
  const { currentUser, tickets, handleReplyTicket, handleUpdateTicketStatus } = useServer();

  const [statusFilter, setStatusFilter] = useState<QueueFilter>('PENDING');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sending, setSending] = useState(false);

  const filteredTickets = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return tickets.filter((t) => {
      if (statusFilter === 'PENDING') {
        if (t.status !== 'Aberto' && t.status !== 'Em Atendimento') return false;
      } else if (statusFilter !== 'ALL' && t.status !== statusFilter) {
        return false;
      }
      if (!q) return true;
      return (
        t.id.toLowerCase().includes(q) ||
        t.authorNickname.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        (t.reportedPlayer && t.reportedPlayer.toLowerCase().includes(q))
      );
    });
  }, [tickets, statusFilter, searchTerm]);

  if (!currentUser || currentUser.role !== 'admin') {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="hud-card rounded-lg p-8 border-[#EF4444]/60">
          <ShieldAlert className="w-12 h-12 text-[#EF4444] mx-auto mb-3" />
          <h2 className="font-display font-bold text-2xl text-white">
            ACESSO RESTRITO — TICKETS ABERTOS (SOMENTE ADMIN)
          </h2>
          <p className="text-sm text-slate-400 mt-2">
            Esta fila de atendimento é visível exclusivamente para Administradores do MCB.
          </p>
        </div>
      </div>
    );
  }

  const activeTicket =
    filteredTickets.find((t) => t.id === selectedId) ?? filteredTickets[0] ?? null;

  const counts = {
    open: tickets.filter((t) => t.status === 'Aberto').length,
    inProgress: tickets.filter((t) => t.status === 'Em Atendimento').length,
    resolved: tickets.filter((t) => t.status === 'Resolvido').length,
    total: tickets.length,
  };

  const onReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSending(true);
    try {
      await handleReplyTicket(activeTicket.id, replyText);
      setReplyText('');
    } finally {
      setSending(false);
    }
  };

  return (
    <div className={embedded ? 'space-y-5' : 'max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6'}>
      {/* Cabeçalho Exclusivo Admin */}
      <div
        className={
          embedded
            ? 'hud-card rounded-lg p-5 border-[#F59E0B]/40 flex flex-col md:flex-row md:items-center justify-between gap-4'
            : 'hud-card hud-corners rounded-lg p-6 border-[#EF4444]/40 bg-gradient-to-r from-[#141920] to-[#231417]'
        }
      >
        <div className={embedded ? 'contents' : 'flex flex-col md:flex-row md:items-center justify-between gap-4'}>
          <div>
            <div className="font-mono text-xs uppercase tracking-widest text-[#EF4444] flex items-center gap-2">
              <Inbox className="w-4 h-4 text-[#F59E0B]" /> FILA PRIVADA DE ATENDIMENTO // SOMENTE
              ADMINISTRADORES
            </div>
            <h2 className="font-display font-bold text-2xl sm:text-3xl text-white mt-1">
              TICKETS ABERTOS DOS MEMBROS
            </h2>
            <p className="text-xs sm:text-sm text-slate-300 mt-1">
              Assuma chamados, responda diretamente aos membros e controle o status de cada
              denúncia ou suporte.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 text-center font-mono">
            <div className="bg-[#0B0E11] border border-[#F59E0B]/50 rounded px-3.5 py-2">
              <div className="text-lg font-bold text-[#F59E0B]">{counts.open}</div>
              <div className="text-[10px] text-amber-200 uppercase">Abertos</div>
            </div>
            <div className="bg-[#0B0E11] border border-[#06B6D4]/50 rounded px-3.5 py-2">
              <div className="text-lg font-bold text-[#06B6D4]">{counts.inProgress}</div>
              <div className="text-[10px] text-cyan-200 uppercase">Em Curso</div>
            </div>
            <div className="bg-[#0B0E11] border border-emerald-500/40 rounded px-3.5 py-2">
              <div className="text-lg font-bold text-emerald-400">{counts.resolved}</div>
              <div className="text-[10px] text-emerald-200 uppercase">Resolvidos</div>
            </div>
          </div>
        </div>
      </div>

      {/* Filtros e Busca */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              { id: 'PENDING', label: `Fila Ativa (${counts.open + counts.inProgress})` },
              { id: 'Aberto', label: `Abertos (${counts.open})` },
              { id: 'Em Atendimento', label: `Em Atendimento (${counts.inProgress})` },
              { id: 'Resolvido', label: `Resolvidos (${counts.resolved})` },
              { id: 'Fechado', label: 'Fechados' },
              { id: 'ALL', label: `Todos (${counts.total})` },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`px-3 py-1.5 rounded text-xs font-semibold border transition-colors ${
                statusFilter === f.id
                  ? 'bg-[#4B6B43] text-white border-[#5B8052]'
                  : 'bg-[#141920] text-slate-300 border-[#232B35] hover:border-slate-500'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="relative w-full lg:w-80">
          <Search className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Buscar por ID, autor, denunciado ou assunto..."
            className="w-full pl-9 pr-3 py-2 rounded bg-[#141920] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
          />
        </div>
      </div>

      {/* Mestre-Detalhe */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Lista Lateral de Tickets */}
        <div className="lg:col-span-5 space-y-2.5 max-h-[640px] overflow-y-auto pr-1">
          {filteredTickets.length === 0 ? (
            <div className="hud-card rounded-lg p-6 text-center font-mono text-xs text-slate-400">
              Nenhum ticket nesta fila no momento.
            </div>
          ) : (
            filteredTickets.map((t) => {
              const selected = activeTicket?.id === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedId(t.id)}
                  className={`w-full text-left p-4 rounded-lg border transition-all space-y-1.5 ${
                    selected
                      ? 'bg-[#1A222D] border-[#F59E0B]'
                      : 'bg-[#141920] border-[#232B35] hover:border-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                    <div className="flex items-center gap-2">
                      <span className="text-[#06B6D4] font-bold">{t.id}</span>
                      <span className="text-slate-400">{t.authorNickname}</span>
                    </div>
                    <span className={`px-2 py-0.5 rounded border text-[10px] ${STATUS_STYLE[t.status]}`}>
                      {t.status}
                    </span>
                  </div>
                  <div className="font-semibold text-sm text-white leading-snug">{t.subject}</div>
                  <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[10px] text-slate-400">
                    <span>
                      {t.category} • <strong className="text-[#F59E0B]">{t.priority}</strong>
                    </span>
                    <span>{t.updatedAt}</span>
                  </div>
                </button>
              );
            })
          )}
        </div>

        {/* Painel de Atendimento */}
        <div className="lg:col-span-7">
          {activeTicket ? (
            <div className="hud-card rounded-lg p-6 space-y-5">
              <div className="border-b border-[#232B35] pb-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="text-[#06B6D4] font-bold">{activeTicket.id}</span>
                    <span className={`px-2 py-0.5 rounded border ${STATUS_STYLE[activeTicket.status]}`}>
                      {activeTicket.status}
                    </span>
                    <span className="text-[#F59E0B]">Prioridade {activeTicket.priority}</span>
                  </div>
                  <span className="font-mono text-[11px] text-slate-400">
                    Aberto em {activeTicket.createdAt}
                  </span>
                </div>

                <h2 className="font-display font-bold text-2xl text-white">
                  {activeTicket.subject}
                </h2>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 font-mono text-xs bg-[#0B0E11] border border-[#232B35] rounded p-3">
                  <div>
                    <span className="text-slate-500">AUTOR:</span>{' '}
                    <strong className="text-white">{activeTicket.authorNickname}</strong>{' '}
                    <span className="text-slate-400">({activeTicket.authorFaction})</span>
                  </div>
                  <div>
                    <span className="text-slate-500">RESPONSÁVEL:</span>{' '}
                    <strong className="text-[#F59E0B]">
                      {activeTicket.assignedAdmin || 'Não assumido'}
                    </strong>
                  </div>
                  {activeTicket.reportedPlayer && (
                    <div className="sm:col-span-2 text-red-300">
                      <span className="text-slate-500">JOGADOR DENUNCIADO:</span>{' '}
                      <strong>{activeTicket.reportedPlayer}</strong>
                    </div>
                  )}
                  {activeTicket.evidenceUrl &&
                    /^https?:\/\//i.test(activeTicket.evidenceUrl) && (
                    <div className="sm:col-span-2">
                      <a
                        href={activeTicket.evidenceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#06B6D4] hover:underline"
                      >
                        <ExternalLink className="w-3.5 h-3.5" /> Abrir link de prova anexado
                      </a>
                    </div>
                  )}
                </div>

                {/* Ações Rápidas da Staff */}
                <div className="flex flex-wrap gap-2 pt-1">
                  {activeTicket.status === 'Aberto' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateTicketStatus(activeTicket.id, 'Em Atendimento')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#06B6D4]/20 hover:bg-[#06B6D4]/30 border border-[#06B6D4]/60 text-cyan-200 text-xs font-semibold"
                    >
                      <UserCheck className="w-3.5 h-3.5" />
                      Assumir Atendimento
                    </button>
                  )}
                  {activeTicket.status !== 'Resolvido' && (
                    <button
                      type="button"
                      onClick={() => handleUpdateTicketStatus(activeTicket.id, 'Resolvido')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-emerald-500/20 hover:bg-emerald-500/35 border border-emerald-500/50 text-emerald-200 text-xs font-semibold"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Marcar Resolvido
                    </button>
                  )}
                  {activeTicket.status !== 'Fechado' ? (
                    <button
                      type="button"
                      onClick={() => handleUpdateTicketStatus(activeTicket.id, 'Fechado')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#EF4444]/15 hover:bg-[#EF4444]/30 border border-[#EF4444]/50 text-red-200 text-xs font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      Fechar Ticket
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleUpdateTicketStatus(activeTicket.id, 'Aberto')}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded bg-[#F59E0B]/20 hover:bg-[#F59E0B]/30 border border-[#F59E0B]/60 text-amber-200 text-xs font-semibold"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      Reabrir Ticket
                    </button>
                  )}
                </div>
              </div>

              {/* Conversa */}
              <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
                {activeTicket.messages.map((m) => (
                  <div
                    key={m.id}
                    className={`rounded-lg p-3 border text-xs sm:text-sm ${
                      m.senderRole === 'admin'
                        ? 'bg-[#4B6B43]/15 border-[#4B6B43]/60'
                        : 'bg-[#0B0E11] border-[#232B35]'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1 font-mono text-[11px]">
                      <span className="font-bold text-white flex items-center gap-1.5">
                        {m.senderRole === 'admin' && (
                          <ShieldCheck className="w-3.5 h-3.5 text-[#F59E0B]" />
                        )}
                        {m.senderNick}
                        {m.senderRole === 'admin' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-[#F59E0B]/20 text-[#F59E0B]">
                            STAFF
                          </span>
                        )}
                      </span>
                      <span className="text-slate-500 flex items-center gap-1">
                        <Clock className="w-3 h-3" /> {m.sentAt}
                      </span>
                    </div>
                    <p className="text-slate-200 leading-relaxed">{m.body}</p>
                  </div>
                ))}
              </div>

              {/* Responder como Staff */}
              <form onSubmit={onReplySubmit} className="flex gap-2">
                <input
                  type="text"
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Responder ao membro como Staff MCB..."
                  className="flex-1 px-3 py-2.5 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#F59E0B] focus:outline-none text-xs sm:text-sm text-white"
                />
                <button
                  type="submit"
                  disabled={sending || !replyText.trim()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-50 text-white text-xs font-semibold"
                >
                  <Send className="w-3.5 h-3.5" />
                  Responder
                </button>
              </form>
            </div>
          ) : (
            <div className="hud-card rounded-lg p-10 text-center font-mono text-xs text-slate-400">
              Selecione um ticket na lista ao lado para visualizar e responder.
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
