import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  ExternalLink,
  LifeBuoy,
  Lock,
  MessageSquare,
  PlusCircle,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useServer } from '../../context/ServerContext';
import { TicketCategory, TicketPriority, TicketStatus } from '../../types/mcb';

const CATEGORIES: TicketCategory[] = [
  'Denúncia de Jogador',
  'Revisão de Banimento',
  'Bug / Problema Técnico',
  'Dúvida / Suporte Geral',
  'Recrutamento / Clã',
];

const PRIORITIES: TicketPriority[] = ['Baixa', 'Média', 'Alta', 'Urgente'];

const STATUS_STYLE: Record<TicketStatus, string> = {
  Aberto: 'bg-[#F59E0B]/20 text-[#F59E0B] border-[#F59E0B]/60',
  'Em Atendimento': 'bg-[#06B6D4]/20 text-cyan-200 border-[#06B6D4]/60',
  Resolvido: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50',
  Fechado: 'bg-slate-700/40 text-slate-400 border-slate-600/50',
};

export const TicketsTab: React.FC = () => {
  const { currentUser, tickets, openAuthModal, handleCreateTicket, handleReplyTicket } =
    useServer();

  const [category, setCategory] = useState<TicketCategory>('Denúncia de Jogador');
  const [priority, setPriority] = useState<TicketPriority>('Média');
  const [subject, setSubject] = useState('');
  const [reportedPlayer, setReportedPlayer] = useState('');
  const [evidenceUrl, setEvidenceUrl] = useState('');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [replyText, setReplyText] = useState('');
  const [sendingReply, setSendingReply] = useState(false);

  // Membros veem EXCLUSIVAMENTE os seus próprios tickets
  const myTickets = useMemo(() => {
    if (!currentUser) return [];
    return tickets.filter((t) => t.authorId === currentUser.id);
  }, [tickets, currentUser]);

  const activeTicket =
    myTickets.find((t) => t.id === selectedId) ?? myTickets[0] ?? null;

  const onCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!subject.trim() || !description.trim()) return;
    setSubmitting(true);
    try {
      const created = await handleCreateTicket({
        category,
        priority,
        subject,
        description,
        reportedPlayer: category === 'Denúncia de Jogador' ? reportedPlayer : undefined,
        evidenceUrl,
      });
      if (created) {
        setSubject('');
        setReportedPlayer('');
        setEvidenceUrl('');
        setDescription('');
        setSelectedId(created.id);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const onReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeTicket || !replyText.trim()) return;
    setSendingReply(true);
    try {
      await handleReplyTicket(activeTicket.id, replyText);
      setReplyText('');
    } finally {
      setSendingReply(false);
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-8">
      {/* Cabeçalho */}
      <div className="hud-card hud-corners rounded-lg p-6 bg-gradient-to-r from-[#141920] to-[#131E26]">
        <div className="font-mono text-xs uppercase tracking-widest text-[#06B6D4] flex items-center gap-2">
          <LifeBuoy className="w-4 h-4 text-[#F59E0B]" /> CENTRAL DE SUPORTE &amp; DENÚNCIAS MCB
        </div>
        <h1 className="font-display font-bold text-3xl text-white mt-1">
          MEUS TICKETS DE ATENDIMENTO
        </h1>
        <p className="text-xs sm:text-sm text-slate-300 mt-1 max-w-2xl">
          Abra chamados privados diretamente com a equipe administrativa para denúncias de TK/hack,
          revisão de banimento, reporte de bugs ou suporte de clãs. Somente você e a Staff podem ver
          suas conversas.
        </p>
      </div>

      {!currentUser ? (
        <div className="hud-card rounded-lg p-8 text-center space-y-4 border-[#4B6B43]/50">
          <Lock className="w-10 h-10 text-[#F59E0B] mx-auto" />
          <h2 className="font-display font-bold text-2xl text-white">
            FAÇA LOGIN PARA ABRIR OU ACOMPANHAR SEUS TICKETS
          </h2>
          <p className="text-sm text-slate-400 max-w-md mx-auto">
            Para manter a privacidade das suas denúncias e respostas da Staff, entre com sua conta
            de operador MCB.
          </p>
          <button
            type="button"
            onClick={openAuthModal}
            className="px-5 py-2.5 rounded bg-[#4B6B43] hover:bg-[#5B8052] text-white text-sm font-semibold border border-[#5B8052]"
          >
            Entrar / Alistar-se
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          {/* Formulário: Abrir Novo Ticket */}
          <section className="lg:col-span-5 hud-card rounded-lg p-6 space-y-4 h-fit">
            <div className="flex items-center gap-2 font-mono text-xs uppercase text-emerald-400">
              <PlusCircle className="w-4 h-4" /> Novo Chamado Privado
            </div>
            <h2 className="font-display font-bold text-2xl text-white">ABRIR NOVO TICKET</h2>

            <form onSubmit={onCreateSubmit} className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-mono text-[11px] uppercase text-slate-400 mb-1">
                    Categoria *
                  </label>
                  <select
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TicketCategory)}
                    className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-xs text-white"
                  >
                    {CATEGORIES.map((c) => (
                      <option key={c} value={c}>
                        {c}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block font-mono text-[11px] uppercase text-slate-400 mb-1">
                    Prioridade *
                  </label>
                  <select
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                    className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-xs text-white"
                  >
                    {PRIORITIES.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-slate-400 mb-1">
                  Assunto *
                </label>
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Ex: Denúncia de TK proposital / Bug de veículo"
                  className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-sm text-white"
                />
              </div>

              {category === 'Denúncia de Jogador' && (
                <div>
                  <label className="block font-mono text-[11px] uppercase text-slate-400 mb-1">
                    Nick / GUID do Jogador Denunciado
                  </label>
                  <input
                    type="text"
                    value={reportedPlayer}
                    onChange={(e) => setReportedPlayer(e.target.value)}
                    placeholder="Ex: NomeDoJogador ou Bohemia GUID"
                    className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
                  />
                </div>
              )}

              <div>
                <label className="block font-mono text-[11px] uppercase text-slate-400 mb-1">
                  Link de Prova / Clipe (Opcional)
                </label>
                <input
                  type="url"
                  value={evidenceUrl}
                  onChange={(e) => setEvidenceUrl(e.target.value)}
                  placeholder="https://youtube.com/... ou link da imagem/clipe"
                  className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs text-white font-mono"
                />
              </div>

              <div>
                <label className="block font-mono text-[11px] uppercase text-slate-400 mb-1">
                  Descrição Detalhada *
                </label>
                <textarea
                  required
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Informe horário aproximado (Brasília), o que aconteceu e detalhes úteis para a Staff..."
                  className="w-full px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#4B6B43] focus:outline-none text-sm text-white resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submitting || !subject.trim() || !description.trim()}
                className="w-full py-2.5 px-4 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-50 text-white text-sm font-semibold border border-[#5B8052] transition-colors"
              >
                {submitting ? 'Enviando Ticket...' : 'Enviar Ticket para a Staff'}
              </button>
            </form>
          </section>

          {/* Lista + Chat dos Meus Tickets */}
          <section className="lg:col-span-7 space-y-4">
            <div className="hud-card rounded-lg p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="font-display font-bold text-xl text-white">
                  MEUS CHAMADOS ({myTickets.length})
                </h2>
                <span className="font-mono text-[11px] text-slate-400">
                  Operador: {currentUser.nickname}
                </span>
              </div>

              {myTickets.length === 0 ? (
                <div className="bg-[#0B0E11] border border-[#232B35] rounded p-6 text-center font-mono text-xs text-slate-400">
                  Você ainda não abriu nenhum ticket. Use o formulário ao lado se precisar da Staff.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto pr-1">
                  {myTickets.map((t) => {
                    const selected = activeTicket?.id === t.id;
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => setSelectedId(t.id)}
                        className={`text-left p-3 rounded-lg border transition-all ${
                          selected
                            ? 'bg-[#1A222D] border-[#06B6D4]'
                            : 'bg-[#0B0E11] border-[#232B35] hover:border-slate-600'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 font-mono text-[10px]">
                          <span className="text-[#06B6D4] font-bold">{t.id}</span>
                          <span className={`px-1.5 py-0.5 rounded border ${STATUS_STYLE[t.status]}`}>
                            {t.status}
                          </span>
                        </div>
                        <div className="font-semibold text-xs sm:text-sm text-white mt-1.5 truncate">
                          {t.subject}
                        </div>
                        <div className="font-mono text-[10px] text-slate-500 mt-1 flex justify-between">
                          <span>{t.category}</span>
                          <span>{t.updatedAt}</span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Conversa do Ticket Selecionado */}
            {activeTicket && (
              <div className="hud-card rounded-lg p-5 space-y-4">
                <div className="border-b border-[#232B35] pb-3 flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-2 font-mono text-xs">
                      <span className="text-[#06B6D4] font-bold">{activeTicket.id}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-slate-300">{activeTicket.category}</span>
                      <span className="text-slate-500">•</span>
                      <span className="text-[#F59E0B]">Prioridade {activeTicket.priority}</span>
                    </div>
                    <h3 className="font-display font-bold text-xl text-white mt-1">
                      {activeTicket.subject}
                    </h3>
                    {activeTicket.reportedPlayer && (
                      <div className="font-mono text-xs text-red-300 mt-1">
                        Denunciado: {activeTicket.reportedPlayer}
                      </div>
                    )}
                    {activeTicket.evidenceUrl && (
                      <a
                        href={activeTicket.evidenceUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 font-mono text-xs text-[#06B6D4] hover:underline mt-1"
                      >
                        <ExternalLink className="w-3 h-3" /> Ver prova anexada
                      </a>
                    )}
                  </div>
                  <span
                    className={`font-mono text-xs px-2.5 py-1 rounded border ${
                      STATUS_STYLE[activeTicket.status]
                    }`}
                  >
                    {activeTicket.status}
                  </span>
                </div>

                {/* Mensagens */}
                <div className="space-y-2.5 max-h-72 overflow-y-auto pr-1">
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

                {/* Caixa de Resposta do Membro */}
                {activeTicket.status === 'Fechado' || activeTicket.status === 'Resolvido' ? (
                  <div className="bg-[#0B0E11] border border-[#232B35] rounded p-3 text-xs font-mono text-slate-400 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Este ticket foi marcado como {activeTicket.status}. Se precisar, abra um novo
                    ticket ao lado.
                  </div>
                ) : (
                  <form onSubmit={onReplySubmit} className="flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Escreva uma resposta adicional para a Staff..."
                      className="flex-1 px-3 py-2 rounded bg-[#0B0E11] border border-[#232B35] focus:border-[#06B6D4] focus:outline-none text-xs sm:text-sm text-white"
                    />
                    <button
                      type="submit"
                      disabled={sendingReply || !replyText.trim()}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded bg-[#4B6B43] hover:bg-[#5B8052] disabled:opacity-50 text-white text-xs font-semibold"
                    >
                      <MessageSquare className="w-3.5 h-3.5 hidden sm:block" />
                      <Send className="w-3.5 h-3.5" />
                      Responder
                    </button>
                  </form>
                )}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
