import crypto from 'node:crypto';
import { getDb, queryAll, queryOne, saveDb } from './database.mjs';
import { rejectUnexpectedKeys, sanitizeText, validateSafeHttpUrl } from './security.mjs';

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

function hydrateTickets(db, ticketRows) {
  if (!ticketRows.length) return [];
  const allMessages = queryAll(
    db,
    'SELECT id, ticket_id, sender_nick, sender_role, body, sent_at FROM ticket_messages ORDER BY rowid ASC'
  );
  const byTicket = new Map();
  for (const m of allMessages) {
    const list = byTicket.get(m.ticket_id) || [];
    list.push({
      id: m.id,
      senderNick: m.sender_nick,
      senderRole: m.sender_role,
      body: m.body,
      sentAt: m.sent_at,
    });
    byTicket.set(m.ticket_id, list);
  }

  return ticketRows.map((t) => ({
    id: t.id,
    authorId: t.author_id,
    authorNickname: t.author_nickname,
    authorFaction: t.author_faction,
    category: t.category,
    priority: t.priority,
    subject: t.subject,
    description: t.description,
    reportedPlayer: t.reported_player || undefined,
    evidenceUrl: t.evidence_url || undefined,
    status: t.status,
    assignedAdmin: t.assigned_admin || undefined,
    createdAt: t.created_at,
    updatedAt: t.updated_at,
    messages: byTicket.get(t.id) || [],
  }));
}

async function fetchVisibleTickets(session) {
  const db = await getDb();
  const rows =
    session.role === 'admin'
      ? queryAll(db, 'SELECT * FROM tickets ORDER BY rowid DESC')
      : queryAll(db, 'SELECT * FROM tickets WHERE author_id = ? ORDER BY rowid DESC', [
          session.accountKey,
        ]);
  return hydrateTickets(db, rows);
}

export async function listTicketsForSession(session) {
  if (!session) {
    return { ok: false, status: 401, error: 'Autenticação obrigatória para acessar tickets.' };
  }
  const tickets = await fetchVisibleTickets(session);
  return { ok: true, status: 200, tickets };
}

export async function createTicketForSession(session, rawBody) {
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
      : null;
  if (rawBody.reportedPlayer && !reportedPlayer) {
    return { ok: false, status: 400, error: 'Nick do denunciado inválido (máx. 60 caracteres).' };
  }

  const urlCheck = validateSafeHttpUrl(rawBody.evidenceUrl);
  if (!urlCheck.ok) {
    return { ok: false, status: 400, error: urlCheck.error };
  }

  const faction = rawBody.faction === 'RUS — Rússia' ? 'RUS — Rússia' : 'UK — Ucrânia';

  const db = await getDb();
  const countRow = queryOne(db, 'SELECT COUNT(*) AS c FROM tickets');
  const nextNum = 1001 + Number(countRow?.c || 0);
  const ticketId = `TKT-${nextNum}`;
  const nowStr = nowBrasilia();
  const msgId = `msg-${crypto.randomUUID()}`;
  const senderRole = session.role === 'admin' ? 'admin' : 'player';

  db.run(
    `INSERT INTO tickets
      (id, author_id, author_nickname, author_faction, category, priority, subject, description, reported_player, evidence_url, status, assigned_admin, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      ticketId,
      session.accountKey,
      session.nickname,
      faction,
      category,
      'Média',
      subject,
      description,
      reportedPlayer,
      urlCheck.value ?? null,
      'Aberto',
      null,
      nowStr,
      nowStr,
    ]
  );

  db.run(
    `INSERT INTO ticket_messages (id, ticket_id, sender_nick, sender_role, body, sent_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [msgId, ticketId, session.nickname, senderRole, description, nowStr]
  );

  await saveDb();

  const tickets = await fetchVisibleTickets(session);
  const created = tickets.find((t) => t.id === ticketId) || tickets[0];
  return { ok: true, status: 201, ticket: created, tickets };
}

export async function replyTicketForSession(session, rawBody) {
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

  const db = await getDb();
  const target = queryOne(db, 'SELECT * FROM tickets WHERE id = ?', [ticketId]);
  if (!target) {
    return { ok: false, status: 404, error: 'Ticket não encontrado.' };
  }

  // Proteção contra IDOR: apenas Admin ou o dono do ticket pode responder
  if (session.role !== 'admin' && target.author_id !== session.accountKey) {
    return { ok: false, status: 403, error: 'Acesso negado a este ticket.' };
  }

  if (session.role !== 'admin' && target.status === 'Fechado') {
    return { ok: false, status: 400, error: 'Este ticket está fechado para novas respostas.' };
  }

  const nowStr = nowBrasilia();
  const nextStatus =
    session.role === 'admin' && target.status === 'Aberto' ? 'Em Atendimento' : target.status;
  const nextAssigned =
    session.role === 'admin' ? target.assigned_admin || session.nickname : target.assigned_admin;

  db.run(
    'UPDATE tickets SET status = ?, assigned_admin = ?, updated_at = ? WHERE id = ?',
    [nextStatus, nextAssigned ?? null, nowStr, ticketId]
  );

  db.run(
    `INSERT INTO ticket_messages (id, ticket_id, sender_nick, sender_role, body, sent_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [
      `msg-${crypto.randomUUID()}`,
      ticketId,
      session.nickname,
      session.role === 'admin' ? 'admin' : 'player',
      body,
      nowStr,
    ]
  );

  await saveDb();

  const tickets = await fetchVisibleTickets(session);
  return { ok: true, status: 200, tickets };
}

export async function updateTicketStatusForSession(session, rawBody) {
  if (!session) {
    return { ok: false, status: 401, error: 'Autenticação obrigatória.' };
  }
  if (session.role !== 'admin') {
    return {
      ok: false,
      status: 403,
      error: 'Apenas Administradores podem alterar status de tickets.',
    };
  }

  const extraErr = rejectUnexpectedKeys(rawBody, ['ticketId', 'status']);
  if (extraErr) return { ok: false, status: 400, error: extraErr };

  const ticketId = sanitizeText(rawBody.ticketId, { min: 4, max: 32 });
  const status = typeof rawBody.status === 'string' ? rawBody.status.trim() : '';
  if (!ticketId || !ALLOWED_STATUSES.has(status)) {
    return { ok: false, status: 400, error: 'ID do ticket ou status inválido.' };
  }

  const db = await getDb();
  const target = queryOne(db, 'SELECT * FROM tickets WHERE id = ?', [ticketId]);
  if (!target) {
    return { ok: false, status: 404, error: 'Ticket não encontrado.' };
  }

  db.run(
    'UPDATE tickets SET status = ?, assigned_admin = ?, updated_at = ? WHERE id = ?',
    [status, target.assigned_admin || session.nickname, nowBrasilia(), ticketId]
  );

  await saveDb();

  const tickets = await fetchVisibleTickets(session);
  return { ok: true, status: 200, tickets };
}
