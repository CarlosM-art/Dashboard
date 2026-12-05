import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { rejectUnexpectedKeys, sanitizeText, validateSafeHttpUrl } from './security.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const TICKETS_DB_PATH = path.resolve(__dirname, '../.mcb-tickets.json');

const ALLOWED_CATEGORIES = new Set([
  'Denúncia de Jogador',
  'Revisão de Banimento',
  'Bug / Problema Técnico',
  'Dúvida / Suporte Geral',
  'Recrutamento / Clã',
]);

const ALLOWED_STATUSES = new Set(['Aberto', 'Em Atendimento', 'Resolvido', 'Fechado']);

function nowBrasilia() {
  return new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function readTicketsFile() {
  try {
    if (!fs.existsSync(TICKETS_DB_PATH)) {
      return [];
    }
    const parsed = JSON.parse(fs.readFileSync(TICKETS_DB_PATH, 'utf8'));
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeTicketsFile(tickets) {
  fs.writeFileSync(TICKETS_DB_PATH, JSON.stringify(tickets, null, 2), 'utf8');
}

export function listTicketsForSession(session) {
  if (!session) {
    return { ok: false, status: 401, error: 'Autenticação obrigatória para acessar tickets.' };
  }
  const all = readTicketsFile();
  const visible =
    session.role === 'admin'
      ? all
      : all.filter((t) => t.authorId === session.accountKey);

  return { ok: true, status: 200, tickets: visible };
}

export function createTicketForSession(session, rawBody) {
  if (!session) {
    return { ok: false, status: 401, error: 'Faça login para abrir um ticket.' };
  }

  const extraErr = rejectUnexpectedKeys(rawBody, [
    'category',
    'subject',
    'description',
    'reportedPlayer',
    'evidenceUrl',
    'faction',
  ]);
  if (extraErr) return { ok: false, status: 400, error: extraErr };

  const category = typeof rawBody.category === 'string' ? rawBody.category.trim() : '';
  if (!ALLOWED_CATEGORIES.has(category)) {
    return { ok: false, status: 400, error: 'Categoria de ticket inválida.' };
  }

  const subject = sanitizeText(rawBody.subject, { min: 4, max: 140 });
  if (!subject) {
    return { ok: false, status: 400, error: 'Assunto deve ter entre 4 e 140 caracteres.' };
  }

  const description = sanitizeText(rawBody.description, { min: 10, max: 2000 });
  if (!description) {
    return { ok: false, status: 400, error: 'Descrição deve ter entre 10 e 2000 caracteres.' };
  }

  const reportedPlayer =
    rawBody.reportedPlayer !== undefined && rawBody.reportedPlayer !== ''
      ? sanitizeText(rawBody.reportedPlayer, { min: 1, max: 60 })
      : undefined;
  if (rawBody.reportedPlayer && !reportedPlayer) {
    return { ok: false, status: 400, error: 'Nick do denunciado inválido (máx. 60 caracteres).' };
  }

  const urlCheck = validateSafeHttpUrl(rawBody.evidenceUrl);
  if (!urlCheck.ok) {
    return { ok: false, status: 400, error: urlCheck.error };
  }

  const faction =
    rawBody.faction === 'RUS — Rússia' ? 'RUS — Rússia' : 'UK — Ucrânia';

  const tickets = readTicketsFile();
  const nowStr = nowBrasilia();
  const nextNum = 1000 + tickets.length + 1;
  const ticketId = `TKT-${nextNum}`;

  const created = {
    id: ticketId,
    authorId: session.accountKey,
    authorNickname: session.nickname,
    authorFaction: faction,
    category,
    priority: 'Média',
    subject,
    description,
    reportedPlayer,
    evidenceUrl: urlCheck.value,
    status: 'Aberto',
    createdAt: nowStr,
    updatedAt: nowStr,
    messages: [
      {
        id: `msg-${crypto.randomUUID()}`,
        senderNick: session.nickname,
        senderRole: session.role === 'admin' ? 'admin' : 'player',
        body: description,
        sentAt: nowStr,
      },
    ],
  };

  tickets.unshift(created);
  writeTicketsFile(tickets);

  const visible =
    session.role === 'admin'
      ? tickets
      : tickets.filter((t) => t.authorId === session.accountKey);

  return { ok: true, status: 201, ticket: created, tickets: visible };
}

export function replyTicketForSession(session, rawBody) {
  if (!session) {
    return { ok: false, status: 401, error: 'Autenticação obrigatória.' };
  }

  const extraErr = rejectUnexpectedKeys(rawBody, ['ticketId', 'body']);
  if (extraErr) return { ok: false, status: 400, error: extraErr };

  const ticketId = sanitizeText(rawBody.ticketId, { min: 4, max: 32 });
  const body = sanitizeText(rawBody.body, { min: 1, max: 1500 });
  if (!ticketId || !body) {
    return { ok: false, status: 400, error: 'Ticket ou mensagem inválidos.' };
  }

  const tickets = readTicketsFile();
  const idx = tickets.findIndex((t) => t.id === ticketId);
  if (idx === -1) {
    return { ok: false, status: 404, error: 'Ticket não encontrado.' };
  }

  const target = tickets[idx];
  // Proteção contra IDOR: apenas Admin ou o dono do ticket pode responder
  if (session.role !== 'admin' && target.authorId !== session.accountKey) {
    return { ok: false, status: 403, error: 'Acesso negado a este ticket.' };
  }

  if (session.role !== 'admin' && target.status === 'Fechado') {
    return { ok: false, status: 400, error: 'Este ticket está fechado para novas respostas.' };
  }

  const nowStr = nowBrasilia();
  const nextStatus =
    session.role === 'admin' && target.status === 'Aberto' ? 'Em Atendimento' : target.status;

  tickets[idx] = {
    ...target,
    status: nextStatus,
    assignedAdmin:
      session.role === 'admin' ? target.assignedAdmin || session.nickname : target.assignedAdmin,
    updatedAt: nowStr,
    messages: [
      ...(target.messages || []),
      {
        id: `msg-${crypto.randomUUID()}`,
        senderNick: session.nickname,
        senderRole: session.role === 'admin' ? 'admin' : 'player',
        body,
        sentAt: nowStr,
      },
    ],
  };

  writeTicketsFile(tickets);

  const visible =
    session.role === 'admin'
      ? tickets
      : tickets.filter((t) => t.authorId === session.accountKey);

  return { ok: true, status: 200, tickets: visible };
}

export function updateTicketStatusForSession(session, rawBody) {
  if (!session) {
    return { ok: false, status: 401, error: 'Autenticação obrigatória.' };
  }
  if (session.role !== 'admin') {
    return { ok: false, status: 403, error: 'Apenas Administradores podem alterar status de tickets.' };
  }

  const extraErr = rejectUnexpectedKeys(rawBody, ['ticketId', 'status']);
  if (extraErr) return { ok: false, status: 400, error: extraErr };

  const ticketId = sanitizeText(rawBody.ticketId, { min: 4, max: 32 });
  const status = typeof rawBody.status === 'string' ? rawBody.status.trim() : '';
  if (!ticketId || !ALLOWED_STATUSES.has(status)) {
    return { ok: false, status: 400, error: 'ID do ticket ou status inválido.' };
  }

  const tickets = readTicketsFile();
  const idx = tickets.findIndex((t) => t.id === ticketId);
  if (idx === -1) {
    return { ok: false, status: 404, error: 'Ticket não encontrado.' };
  }

  tickets[idx] = {
    ...tickets[idx],
    status,
    assignedAdmin: tickets[idx].assignedAdmin || session.nickname,
    updatedAt: nowBrasilia(),
  };

  writeTicketsFile(tickets);
  return { ok: true, status: 200, tickets };
}
