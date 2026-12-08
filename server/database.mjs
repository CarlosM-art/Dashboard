import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import initSqlJs from 'sql.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DB_FILE_PATH = path.resolve(__dirname, '../.mcb-database.sqlite');
const LEGACY_TICKETS_PATH = path.resolve(__dirname, '../.mcb-tickets.json');
const LEGACY_LINKS_PATH = path.resolve(__dirname, '../.mcb-player-links.json');

let dbPromise = null;
let dbInstance = null;

function nowBrasiliaDate() {
  return new Date().toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' });
}

function nowBrasiliaDateTime() {
  return new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function persistDb(db) {
  const bytes = db.export();
  const tmpPath = `${DB_FILE_PATH}.tmp`;
  fs.writeFileSync(tmpPath, Buffer.from(bytes));
  fs.renameSync(tmpPath, DB_FILE_PATH);
  try {
    fs.chmodSync(DB_FILE_PATH, 0o600);
  } catch {
    // Windows não aplica chmod POSIX
  }
}

function initSchema(db) {
  db.run(`
    CREATE TABLE IF NOT EXISTS player_profiles (
      account_key TEXT PRIMARY KEY,
      provider TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'player',
      nickname TEXT NOT NULL,
      avatar_url TEXT,
      faction TEXT NOT NULL DEFAULT 'UK — Ucrânia',
      favorite_weapon TEXT NOT NULL DEFAULT 'M4A1 Block II SOPMOD 5.56mm',
      favorite_weapon_kills INTEGER NOT NULL DEFAULT 0,
      total_kills INTEGER NOT NULL DEFAULT 0,
      total_deaths INTEGER NOT NULL DEFAULT 0,
      total_headshots INTEGER NOT NULL DEFAULT 0,
      longest_kill_m INTEGER NOT NULL DEFAULT 0,
      total_xp INTEGER NOT NULL DEFAULT 250,
      hours_played REAL NOT NULL DEFAULT 0,
      matches_won INTEGER NOT NULL DEFAULT 0,
      matches_played INTEGER NOT NULL DEFAULT 0,
      last_session_folder TEXT,
      last_session_kills INTEGER NOT NULL DEFAULT 0,
      last_session_deaths INTEGER NOT NULL DEFAULT 0,
      last_session_headshots INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS player_links (
      account_key TEXT PRIMARY KEY,
      bohemia_guid TEXT NOT NULL,
      in_game_nick TEXT NOT NULL,
      steam_id TEXT,
      discord_id TEXT,
      linked_via TEXT NOT NULL,
      linked_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS pending_link_codes (
      code TEXT PRIMARY KEY,
      account_key TEXT NOT NULL,
      provider TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      created_at INTEGER NOT NULL,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS tickets (
      id TEXT PRIMARY KEY,
      author_id TEXT NOT NULL,
      author_nickname TEXT NOT NULL,
      author_faction TEXT NOT NULL,
      category TEXT NOT NULL,
      priority TEXT NOT NULL DEFAULT 'Média',
      subject TEXT NOT NULL,
      description TEXT NOT NULL,
      reported_player TEXT,
      evidence_url TEXT,
      status TEXT NOT NULL DEFAULT 'Aberto',
      assigned_admin TEXT,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS ticket_messages (
      id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      sender_nick TEXT NOT NULL,
      sender_role TEXT NOT NULL,
      body TEXT NOT NULL,
      sent_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS revoked_sessions (
      jti TEXT PRIMARY KEY,
      expires_at INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS security_audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      event_type TEXT NOT NULL,
      account_key TEXT,
      ip TEXT,
      user_agent TEXT,
      details TEXT,
      created_at TEXT NOT NULL
    );

    CREATE INDEX IF NOT EXISTS idx_tickets_author ON tickets(author_id);
    CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON ticket_messages(ticket_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_player_links_guid_unique ON player_links(bohemia_guid);
    CREATE INDEX IF NOT EXISTS idx_security_audit_created ON security_audit_logs(id);
  `);
}

function migrateLegacyJsonIfNeeded(db) {
  let migrated = false;

  // Migra tickets antigos do .mcb-tickets.json se tabela tickets estiver vazia
  const countRes = db.exec('SELECT COUNT(*) AS c FROM tickets');
  const ticketCount = countRes[0]?.values?.[0]?.[0] ?? 0;
  if (ticketCount === 0 && fs.existsSync(LEGACY_TICKETS_PATH)) {
    try {
      const legacyTickets = JSON.parse(fs.readFileSync(LEGACY_TICKETS_PATH, 'utf8'));
      if (Array.isArray(legacyTickets) && legacyTickets.length > 0) {
        for (const t of legacyTickets) {
          db.run(
            `INSERT OR IGNORE INTO tickets
              (id, author_id, author_nickname, author_faction, category, priority, subject, description, reported_player, evidence_url, status, assigned_admin, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              String(t.id),
              String(t.authorId),
              String(t.authorNickname),
              String(t.authorFaction || 'UK — Ucrânia'),
              String(t.category),
              String(t.priority || 'Média'),
              String(t.subject),
              String(t.description || t.messages?.[0]?.body || ''),
              t.reportedPlayer ?? null,
              t.evidenceUrl ?? null,
              String(t.status || 'Aberto'),
              t.assignedAdmin ?? null,
              String(t.createdAt || nowBrasiliaDateTime()),
              String(t.updatedAt || nowBrasiliaDateTime()),
            ]
          );
          for (const m of t.messages || []) {
            db.run(
              `INSERT OR IGNORE INTO ticket_messages (id, ticket_id, sender_nick, sender_role, body, sent_at)
               VALUES (?, ?, ?, ?, ?, ?)`,
              [
                String(m.id),
                String(t.id),
                String(m.senderNick),
                String(m.senderRole || 'player'),
                String(m.body),
                String(m.sentAt || nowBrasiliaDateTime()),
              ]
            );
          }
        }
        migrated = true;
      }
    } catch {
      // ignora erro de migração legada
    }
  }

  // Migra vínculos antigos do .mcb-player-links.json se tabela player_links estiver vazia
  const linkCountRes = db.exec('SELECT COUNT(*) AS c FROM player_links');
  const linkCount = linkCountRes[0]?.values?.[0]?.[0] ?? 0;
  if (linkCount === 0 && fs.existsSync(LEGACY_LINKS_PATH)) {
    try {
      const legacy = JSON.parse(fs.readFileSync(LEGACY_LINKS_PATH, 'utf8'));
      const links = legacy?.links && typeof legacy.links === 'object' ? legacy.links : {};
      for (const [accountKey, l] of Object.entries(links)) {
        if (!l?.bohemiaGuid) continue;
        db.run(
          `INSERT OR IGNORE INTO player_links (account_key, bohemia_guid, in_game_nick, steam_id, discord_id, linked_via, linked_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            accountKey,
            String(l.bohemiaGuid),
            String(l.inGameNick || 'Operador'),
            l.steamId ?? null,
            l.discordId ?? null,
            String(l.linkedVia || 'chat_code'),
            String(l.linkedAtBrasilia || nowBrasiliaDateTime()),
          ]
        );
        migrated = true;
      }
    } catch {
      // ignora erro de migração legada
    }
  }

  if (migrated) {
    persistDb(db);
  }
}

export async function getDb() {
  if (dbInstance) return dbInstance;
  if (!dbPromise) {
    dbPromise = (async () => {
      const SQL = await initSqlJs();
      const db = fs.existsSync(DB_FILE_PATH)
        ? new SQL.Database(fs.readFileSync(DB_FILE_PATH))
        : new SQL.Database();
      initSchema(db);
      migrateLegacyJsonIfNeeded(db);
      if (!fs.existsSync(DB_FILE_PATH)) {
        persistDb(db);
      }
      dbInstance = db;
      return db;
    })();
  }
  return dbPromise;
}

export async function saveDb() {
  const db = await getDb();
  persistDb(db);
}

export function queryAll(db, sql, params = []) {
  const stmt = db.prepare(sql);
  try {
    stmt.bind(params);
    const rows = [];
    while (stmt.step()) {
      rows.push(stmt.getAsObject());
    }
    return rows;
  } finally {
    stmt.free();
  }
}

export function queryOne(db, sql, params = []) {
  const rows = queryAll(db, sql, params);
  return rows[0] ?? null;
}

// =========================
// PERFIL PERSISTENTE DO JOGADOR (SQLITE)
// =========================

export async function upsertPlayerProfileFromSession(session) {
  const db = await getDb();
  const existing = queryOne(
    db,
    'SELECT * FROM player_profiles WHERE account_key = ?',
    [session.accountKey]
  );

  const nowDate = nowBrasiliaDate();
  const nowDt = nowBrasiliaDateTime();

  if (!existing) {
    db.run(
      `INSERT INTO player_profiles
        (account_key, provider, provider_id, role, nickname, avatar_url, faction, favorite_weapon, total_xp, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        session.accountKey,
        session.provider || 'local',
        session.providerId || '',
        session.role === 'admin' ? 'admin' : 'player',
        session.nickname || 'Operador',
        session.avatarUrl ?? null,
        'UK — Ucrânia',
        'M4A1 Block II SOPMOD 5.56mm',
        250,
        nowDate,
        nowDt,
      ]
    );
    persistDb(db);
    return queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [session.accountKey]);
  }

  db.run(
    `UPDATE player_profiles
     SET role = ?, nickname = COALESCE(NULLIF(?, ''), nickname), avatar_url = COALESCE(?, avatar_url), updated_at = ?
     WHERE account_key = ?`,
    [
      session.role === 'admin' ? 'admin' : existing.role,
      session.nickname || '',
      session.avatarUrl ?? null,
      nowDt,
      session.accountKey,
    ]
  );
  persistDb(db);
  return queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [session.accountKey]);
}

export async function getPlayerProfileRow(accountKey) {
  const db = await getDb();
  return queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [accountKey]);
}

export async function updatePlayerFavoriteWeaponDb(accountKey, favoriteWeapon) {
  const db = await getDb();
  db.run(
    'UPDATE player_profiles SET favorite_weapon = ?, updated_at = ? WHERE account_key = ?',
    [favoriteWeapon, nowBrasiliaDateTime(), accountKey]
  );
  persistDb(db);
  return queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [accountKey]);
}

export async function accumulateSessionCombatStatsDb(accountKey, stats) {
  const db = await getDb();
  const row = queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [accountKey]);
  if (!row) return null;

  const sessionFolder = stats.sessionFolder || 'unknown';
  const curKills = Math.max(0, Number(stats.kills || 0));
  const curDeaths = Math.max(0, Number(stats.deaths || 0));
  const curHeadshots = Math.max(0, Number(stats.headshots || 0));
  const curLongest = Math.max(0, Number(stats.longestKillM || 0));

  let deltaKills = 0;
  let deltaDeaths = 0;
  let deltaHeadshots = 0;

  if (row.last_session_folder === sessionFolder) {
    deltaKills = Math.max(0, curKills - Number(row.last_session_kills || 0));
    deltaDeaths = Math.max(0, curDeaths - Number(row.last_session_deaths || 0));
    deltaHeadshots = Math.max(0, curHeadshots - Number(row.last_session_headshots || 0));
  } else {
    deltaKills = curKills;
    deltaDeaths = curDeaths;
    deltaHeadshots = curHeadshots;
  }

  const nextTotalKills = Number(row.total_kills || 0) + deltaKills;
  const nextTotalDeaths = Number(row.total_deaths || 0) + deltaDeaths;
  const nextTotalHeadshots = Number(row.total_headshots || 0) + deltaHeadshots;
  const nextLongest = Math.max(Number(row.longest_kill_m || 0), curLongest);
  // +40 XP por abate + +15 XP extra por headshot real registrado no servidor
  const gainedXp = deltaKills * 40 + deltaHeadshots * 15;
  const nextTotalXp = Number(row.total_xp || 250) + gainedXp;
  const nextNick = stats.inGameNick || row.nickname;
  const nextFaction = stats.faction || row.faction;

  db.run(
    `UPDATE player_profiles
     SET nickname = ?,
         faction = ?,
         total_kills = ?,
         total_deaths = ?,
         total_headshots = ?,
         longest_kill_m = ?,
         total_xp = ?,
         last_session_folder = ?,
         last_session_kills = ?,
         last_session_deaths = ?,
         last_session_headshots = ?,
         updated_at = ?
     WHERE account_key = ?`,
    [
      nextNick,
      nextFaction,
      nextTotalKills,
      nextTotalDeaths,
      nextTotalHeadshots,
      nextLongest,
      nextTotalXp,
      sessionFolder,
      curKills,
      curDeaths,
      curHeadshots,
      nowBrasiliaDateTime(),
      accountKey,
    ]
  );
  persistDb(db);
  return queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [accountKey]);
}

// =========================
// REVOGAÇÃO DE SESSÕES (JTI) & AUDITORIA DE SEGURANÇA
// =========================

export async function revokeSessionJti(jti, expiresAtSec) {
  if (!jti || typeof jti !== 'string') return;
  const db = await getDb();
  const nowSec = Math.floor(Date.now() / 1000);
  db.run('DELETE FROM revoked_sessions WHERE expires_at < ?', [nowSec]);
  db.run('INSERT OR REPLACE INTO revoked_sessions (jti, expires_at) VALUES (?, ?)', [
    jti,
    Number(expiresAtSec || nowSec + 43200),
  ]);
  persistDb(db);
}

export async function isSessionRevoked(jti) {
  if (!jti || typeof jti !== 'string') return false;
  const db = await getDb();
  const row = queryOne(db, 'SELECT jti FROM revoked_sessions WHERE jti = ?', [jti]);
  return Boolean(row);
}

export async function recordSecurityAudit({ eventType, accountKey = null, ip = null, userAgent = null, details = null }) {
  try {
    const db = await getDb();
    db.run(
      `INSERT INTO security_audit_logs (event_type, account_key, ip, user_agent, details, created_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [
        String(eventType || 'UNKNOWN').slice(0, 64),
        accountKey ? String(accountKey).slice(0, 120) : null,
        ip ? String(ip).slice(0, 64) : null,
        userAgent ? String(userAgent).slice(0, 180) : null,
        details ? String(details).slice(0, 300) : null,
        nowBrasiliaDateTime(),
      ]
    );
    // Mantém os últimos 2000 eventos de auditoria para não crescer infinitamente
    db.run(
      'DELETE FROM security_audit_logs WHERE id NOT IN (SELECT id FROM security_audit_logs ORDER BY id DESC LIMIT 2000)'
    );
    persistDb(db);
  } catch {
    // falha de auditoria não derruba requisição
  }
}
