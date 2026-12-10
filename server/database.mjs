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

export const OWNER_STEAM_ID = (process.env.OWNER_STEAM_ID || '76561198874971152').trim();

export function isOwnerIdentity(provider, providerId) {
  return provider === 'steam' && String(providerId || '').trim() === OWNER_STEAM_ID;
}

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
      beta_tester_number INTEGER,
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

    CREATE TABLE IF NOT EXISTS portal_admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      provider TEXT NOT NULL,
      provider_id TEXT NOT NULL,
      label TEXT NOT NULL,
      added_by TEXT NOT NULL,
      created_at TEXT NOT NULL,
      UNIQUE(provider, provider_id)
    );

    CREATE TABLE IF NOT EXISTS player_friends (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      owner_account_key TEXT NOT NULL,
      friend_account_key TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'pending',
      created_at TEXT NOT NULL,
      UNIQUE(owner_account_key, friend_account_key)
    );

    CREATE INDEX IF NOT EXISTS idx_tickets_author ON tickets(author_id);
    CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket ON ticket_messages(ticket_id);
    CREATE UNIQUE INDEX IF NOT EXISTS idx_player_links_guid_unique ON player_links(bohemia_guid);
    CREATE INDEX IF NOT EXISTS idx_security_audit_created ON security_audit_logs(id);
    CREATE INDEX IF NOT EXISTS idx_friends_owner ON player_friends(owner_account_key);
    CREATE INDEX IF NOT EXISTS idx_friends_target ON player_friends(friend_account_key);
  `);

  // Migração segura para bancos já existentes (adiciona coluna beta_tester_number)
  const cols = queryAll(db, 'PRAGMA table_info(player_profiles)');
  if (!cols.some((c) => c.name === 'beta_tester_number')) {
    db.run('ALTER TABLE player_profiles ADD COLUMN beta_tester_number INTEGER');
    // Atribui retroativamente aos primeiros 20 operadores já cadastrados
    const existing = queryAll(
      db,
      "SELECT account_key FROM player_profiles WHERE provider != 'admin_key' ORDER BY rowid ASC LIMIT 20"
    );
    existing.forEach((r, idx) => {
      db.run('UPDATE player_profiles SET beta_tester_number = ? WHERE account_key = ?', [
        idx + 1,
        r.account_key,
      ]);
    });
  }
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
    let betaNum = null;
    if (session.provider !== 'admin_key') {
      const countRow = queryOne(
        db,
        'SELECT COUNT(*) AS c FROM player_profiles WHERE beta_tester_number IS NOT NULL'
      );
      const used = Number(countRow?.c || 0);
      if (used < 20) {
        betaNum = used + 1;
      }
    }

    db.run(
      `INSERT INTO player_profiles
        (account_key, provider, provider_id, role, nickname, avatar_url, faction, favorite_weapon, total_xp, beta_tester_number, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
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
        betaNum,
        nowDate,
        nowDt,
      ]
    );
    persistDb(db);
    return queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [session.accountKey]);
  }

  let betaNum = existing.beta_tester_number ?? null;
  if (betaNum === null && session.provider !== 'admin_key') {
    const countRow = queryOne(
      db,
      'SELECT COUNT(*) AS c FROM player_profiles WHERE beta_tester_number IS NOT NULL'
    );
    const used = Number(countRow?.c || 0);
    if (used < 20) {
      betaNum = used + 1;
    }
  }

  db.run(
    `UPDATE player_profiles
     SET role = ?, nickname = COALESCE(NULLIF(?, ''), nickname), avatar_url = COALESCE(?, avatar_url), beta_tester_number = COALESCE(beta_tester_number, ?), updated_at = ?
     WHERE account_key = ?`,
    [
      session.role === 'admin' ? 'admin' : existing.role,
      session.nickname || '',
      session.avatarUrl ?? null,
      betaNum,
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

// =========================
// GESTÃO DE ADMINISTRADORES (CHAVE MESTRA OWNER)
// =========================

export async function isDynamicAdminInDb(provider, providerId) {
  if (!provider || !providerId) return false;
  const db = await getDb();
  const row = queryOne(
    db,
    'SELECT id FROM portal_admins WHERE provider = ? AND provider_id = ?',
    [String(provider).toLowerCase(), String(providerId).trim()]
  );
  return Boolean(row);
}

export async function listPortalAdminsDb() {
  const db = await getDb();
  return queryAll(db, 'SELECT id, provider, provider_id, label, added_by, created_at FROM portal_admins ORDER BY id DESC');
}

export async function addPortalAdminDb({ provider, providerId, label, addedBy }) {
  const db = await getDb();
  const cleanProvider = String(provider || 'steam').toLowerCase();
  const cleanId = String(providerId || '').trim();
  const cleanLabel = String(label || 'Admin MCB').trim().slice(0, 60);

  if (cleanProvider === 'steam' && cleanId === OWNER_STEAM_ID) {
    return { ok: false, error: 'Este SteamID já é o Fundador (Chave Mestra) do portal.' };
  }

  db.run(
    `INSERT OR REPLACE INTO portal_admins (provider, provider_id, label, added_by, created_at)
     VALUES (?, ?, ?, ?, ?)`,
    [cleanProvider, cleanId, cleanLabel, String(addedBy || 'Owner'), nowBrasiliaDateTime()]
  );

  // Atualiza role no perfil se o usuário já tiver conta no SQLite
  const accountKey = `${cleanProvider}:${cleanId}`;
  db.run('UPDATE player_profiles SET role = ? WHERE account_key = ?', ['admin', accountKey]);
  persistDb(db);
  return { ok: true, admins: await listPortalAdminsDb() };
}

export async function removePortalAdminDb({ provider, providerId }) {
  const cleanProvider = String(provider || '').toLowerCase();
  const cleanId = String(providerId || '').trim();

  if (cleanProvider === 'steam' && cleanId === OWNER_STEAM_ID) {
    return { ok: false, error: 'Não é possível remover o Fundador (Chave Mestra).' };
  }

  const db = await getDb();
  db.run('DELETE FROM portal_admins WHERE provider = ? AND provider_id = ?', [
    cleanProvider,
    cleanId,
  ]);
  const accountKey = `${cleanProvider}:${cleanId}`;
  db.run('UPDATE player_profiles SET role = ? WHERE account_key = ?', ['player', accountKey]);
  persistDb(db);
  return { ok: true, admins: await listPortalAdminsDb() };
}

// =========================
// AMIGOS & TOP GLOBAL DE PLAYERS
// =========================

export async function searchRegisteredPlayersDb(queryText, excludeAccountKey) {
  const db = await getDb();
  const q = `%${String(queryText || '').trim().toLowerCase()}%`;
  const rows = queryAll(
    db,
    `SELECT account_key, provider, nickname, avatar_url, faction, total_xp, total_kills, total_deaths
     FROM player_profiles
     WHERE account_key != ? AND provider != 'admin_key' AND LOWER(nickname) LIKE ?
     ORDER BY total_xp DESC LIMIT 15`,
    [excludeAccountKey || '', q]
  );
  return rows.map((r) => ({
    accountKey: r.account_key,
    provider: r.provider,
    nickname: r.nickname,
    avatarUrl: r.avatar_url || null,
    faction: r.faction,
    totalXp: Number(r.total_xp || 0),
    totalKills: Number(r.total_kills || 0),
    totalDeaths: Number(r.total_deaths || 0),
  }));
}

export async function sendFriendRequestDb(ownerKey, targetKey) {
  if (!ownerKey || !targetKey || ownerKey === targetKey) {
    return { ok: false, error: 'Não é possível adicionar a si mesmo.' };
  }
  const db = await getDb();
  const targetExists = queryOne(
    db,
    'SELECT account_key, nickname FROM player_profiles WHERE account_key = ?',
    [targetKey]
  );
  if (!targetExists) {
    return { ok: false, error: 'Jogador não encontrado no portal.' };
  }

  const existing = queryOne(
    db,
    `SELECT * FROM player_friends
     WHERE (owner_account_key = ? AND friend_account_key = ?)
        OR (owner_account_key = ? AND friend_account_key = ?)`,
    [ownerKey, targetKey, targetKey, ownerKey]
  );

  if (existing) {
    if (existing.status === 'accepted') {
      return { ok: false, error: 'Vocês já são amigos no portal.' };
    }
    if (existing.owner_account_key === targetKey) {
      // Se o outro já mandou pedido, aceita automaticamente!
      db.run('UPDATE player_friends SET status = ? WHERE id = ?', ['accepted', existing.id]);
      persistDb(db);
      return { ok: true, autoAccepted: true, targetNick: targetExists.nickname };
    }
    return { ok: false, error: 'Pedido de amizade já enviado e aguardando resposta.' };
  }

  db.run(
    `INSERT INTO player_friends (owner_account_key, friend_account_key, status, created_at)
     VALUES (?, ?, 'pending', ?)`,
    [ownerKey, targetKey, nowBrasiliaDateTime()]
  );
  persistDb(db);
  return { ok: true, autoAccepted: false, targetNick: targetExists.nickname };
}

export async function respondFriendRequestDb(currentKey, requesterKey, action) {
  const db = await getDb();
  const row = queryOne(
    db,
    `SELECT id FROM player_friends
     WHERE owner_account_key = ? AND friend_account_key = ? AND status = 'pending'`,
    [requesterKey, currentKey]
  );
  if (!row) {
    return { ok: false, error: 'Pedido de amizade não encontrado.' };
  }
  if (action === 'accept') {
    db.run('UPDATE player_friends SET status = ? WHERE id = ?', ['accepted', row.id]);
  } else {
    db.run('DELETE FROM player_friends WHERE id = ?', [row.id]);
  }
  persistDb(db);
  return { ok: true };
}

export async function removeFriendDb(currentKey, otherKey) {
  const db = await getDb();
  db.run(
    `DELETE FROM player_friends
     WHERE (owner_account_key = ? AND friend_account_key = ?)
        OR (owner_account_key = ? AND friend_account_key = ?)`,
    [currentKey, otherKey, otherKey, currentKey]
  );
  persistDb(db);
  return { ok: true };
}

export async function getFriendsAndRequestsDb(currentKey) {
  const db = await getDb();
  const rels = queryAll(
    db,
    `SELECT * FROM player_friends
     WHERE owner_account_key = ? OR friend_account_key = ?
     ORDER BY id DESC`,
    [currentKey, currentKey]
  );

  const otherKeys = new Set();
  for (const r of rels) {
    otherKeys.add(r.owner_account_key === currentKey ? r.friend_account_key : r.owner_account_key);
  }

  const profileMap = new Map();
  const linkMap = new Map();
  for (const k of otherKeys) {
    const p = queryOne(db, 'SELECT * FROM player_profiles WHERE account_key = ?', [k]);
    if (p) profileMap.set(k, p);
    const l = queryOne(db, 'SELECT * FROM player_links WHERE account_key = ?', [k]);
    if (l) linkMap.set(k, l);
  }

  return { rels, profileMap, linkMap };
}

export async function getGlobalLeaderboardDb(limit = 25) {
  const db = await getDb();
  const safeLimit = Math.min(50, Math.max(1, Number(limit || 25)));
  const rows = queryAll(
    db,
    `SELECT p.account_key, p.nickname, p.avatar_url, p.faction, p.favorite_weapon,
            p.total_kills, p.total_deaths, p.total_headshots, p.longest_kill_m, p.total_xp,
            p.beta_tester_number, l.bohemia_guid, l.in_game_nick
     FROM player_profiles p
     LEFT JOIN player_links l ON l.account_key = p.account_key
     WHERE p.provider != 'admin_key'
     ORDER BY p.total_xp DESC, p.total_kills DESC, p.total_headshots DESC
     LIMIT ?`,
    [safeLimit]
  );
  return rows;
}
