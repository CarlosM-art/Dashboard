import crypto from 'node:crypto';
import {
  accumulateSessionCombatStatsDb,
  getDb,
  queryOne,
  saveDb,
} from './database.mjs';
import { getStaffLogs } from './killfeedService.mjs';

const CODE_TTL_MS = 15 * 60 * 1000;

function nowBrasilia() {
  return new Date().toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function maskGuid(guid) {
  if (!guid || guid.length < 14) return guid || null;
  return `${guid.slice(0, 8)}...${guid.slice(-6)}`;
}

export async function unlinkPlayerFromGameServer(accountKey) {
  if (!accountKey || typeof accountKey !== 'string') {
    return { ok: false, error: 'Conta inválida.' };
  }
  const db = await getDb();
  db.run('DELETE FROM player_links WHERE account_key = ?', [accountKey]);
  db.run('DELETE FROM pending_link_codes WHERE account_key = ?', [accountKey]);
  await saveDb();
  return { ok: true };
}

export async function generatePlayerLinkCode({ accountKey, provider, providerId }) {
  if (!accountKey || typeof accountKey !== 'string') {
    return { ok: false, error: 'Conta inválida para gerar código de vinculação.' };
  }

  const db = await getDb();
  const now = Date.now();

  // Remove códigos expirados e códigos anteriores da mesma conta
  db.run('DELETE FROM pending_link_codes WHERE expires_at < ? OR account_key = ?', [
    now,
    accountKey,
  ]);

  const suffix = String(crypto.randomInt(1000, 9999));
  const code = `MCB-${suffix}`;

  db.run(
    `INSERT OR REPLACE INTO pending_link_codes (code, account_key, provider, provider_id, created_at, expires_at)
     VALUES (?, ?, ?, ?, ?, ?)`,
    [code, accountKey, provider || 'local', providerId || '', now, now + CODE_TTL_MS]
  );
  await saveDb();

  return {
    ok: true,
    code,
    command: `!vincular ${code}`,
    expiresInMinutes: 15,
  };
}

export async function syncPlayerWithGameServer({
  accountKey,
  provider,
  providerId,
  steamId,
  discordId,
  force = false,
}) {
  if (!accountKey || typeof accountKey !== 'string') {
    return { ok: false, linked: false, error: 'Conta de jogador não informada.' };
  }

  const db = await getDb();
  const now = Date.now();
  db.run('DELETE FROM pending_link_codes WHERE expires_at < ?', [now]);

  // Leitura 100% read-only do servidor via killfeedService (apenas interno no backend)
  const serverData = await getStaffLogs(Boolean(force));
  if (!serverData || serverData.error) {
    const existingLink = queryOne(db, 'SELECT * FROM player_links WHERE account_key = ?', [
      accountKey,
    ]);
    return {
      ok: false,
      linked: Boolean(existingLink),
      error: serverData?.error || 'Não foi possível consultar os logs do servidor no momento.',
    };
  }

  const sessionPlayers = serverData.sessionPlayers || [];
  const chatMessages = serverData.chatMessages || [];
  let linkRow = queryOne(db, 'SELECT * FROM player_links WHERE account_key = ?', [accountKey]);
  let justLinked = false;

  // 1) Vinculação automática por SteamID64 (Platform ID no console.log do Arma Reforger)
  const effectiveSteamId = steamId || (provider === 'steam' ? providerId : null);
  if (!linkRow && effectiveSteamId) {
    const steamMatch = sessionPlayers.find(
      (sp) => sp.platformId && String(sp.platformId).trim() === String(effectiveSteamId).trim()
    );
    if (steamMatch && steamMatch.bohemiaGuid) {
      const ownerOfGuid = queryOne(
        db,
        'SELECT account_key FROM player_links WHERE bohemia_guid = ?',
        [steamMatch.bohemiaGuid]
      );
      if (ownerOfGuid && ownerOfGuid.account_key !== accountKey) {
        return {
          ok: false,
          linked: false,
          error: 'Este Bohemia GUID já está vinculado a outra conta oficial no portal.',
        };
      }
      const linkedAt = nowBrasilia();
      db.run(
        `INSERT OR REPLACE INTO player_links
          (account_key, bohemia_guid, in_game_nick, steam_id, discord_id, linked_via, linked_at)
         VALUES (?, ?, ?, ?, ?, ?, ?)`,
        [
          accountKey,
          steamMatch.bohemiaGuid,
          steamMatch.playerName,
          String(effectiveSteamId),
          discordId ?? null,
          'steam_auto',
          linkedAt,
        ]
      );
      await saveDb();
      linkRow = queryOne(db, 'SELECT * FROM player_links WHERE account_key = ?', [accountKey]);
      justLinked = true;
    }
  }

  // 2) Vinculação por código !vincular MCB-XXXX enviado no chat do jogo (Discord ou Console)
  if (!linkRow) {
    const pending = queryOne(
      db,
      'SELECT * FROM pending_link_codes WHERE account_key = ? AND expires_at >= ? ORDER BY created_at DESC LIMIT 1',
      [accountKey, now]
    );

    if (pending) {
      const upperCode = String(pending.code).toUpperCase();
      const chatMatch = chatMessages.find(
        (m) =>
          m.uid &&
          typeof m.message === 'string' &&
          m.message.toUpperCase().includes(upperCode)
      );

      if (chatMatch) {
        const ownerOfGuid = queryOne(
          db,
          'SELECT account_key FROM player_links WHERE bohemia_guid = ?',
          [chatMatch.uid]
        );
        if (ownerOfGuid && ownerOfGuid.account_key !== accountKey) {
          db.run('DELETE FROM pending_link_codes WHERE code = ?', [pending.code]);
          await saveDb();
          return {
            ok: false,
            linked: false,
            error: 'Este Bohemia GUID já está vinculado a outra conta oficial no portal.',
          };
        }
        const linkedAt = nowBrasilia();
        db.run(
          `INSERT OR REPLACE INTO player_links
            (account_key, bohemia_guid, in_game_nick, steam_id, discord_id, linked_via, linked_at)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [
            accountKey,
            chatMatch.uid,
            chatMatch.playerName,
            effectiveSteamId ?? null,
            discordId || (provider === 'discord' ? providerId : null),
            'chat_code',
            linkedAt,
          ]
        );
        db.run('DELETE FROM pending_link_codes WHERE code = ?', [pending.code]);
        await saveDb();
        linkRow = queryOne(db, 'SELECT * FROM player_links WHERE account_key = ?', [accountKey]);
        justLinked = true;
      }
    }
  }

  if (!linkRow) {
    const existingPending = queryOne(
      db,
      'SELECT code FROM pending_link_codes WHERE account_key = ? AND expires_at >= ? ORDER BY created_at DESC LIMIT 1',
      [accountKey, now]
    );
    return {
      ok: true,
      linked: false,
      justLinked: false,
      syncedAtBrasilia: nowBrasilia(),
      pendingCode: existingPending?.code ?? null,
      pendingCommand: existingPending?.code ? `!vincular ${existingPending.code}` : null,
      hint: effectiveSteamId
        ? 'Sua Steam ainda não apareceu na sessão atual do servidor. Entre no servidor MCB e clique em Sincronizar (ou use um código !vincular no chat do jogo).'
        : 'Gere um código de vinculação abaixo e envie no chat dentro do servidor MCB para ligar sua conta ao jogo.',
    };
  }

  // Jogador vinculado: busca estatísticas reais da sessão atual pelo Bohemia GUID
  const livePlayer =
    sessionPlayers.find((sp) => sp.bohemiaGuid === linkRow.bohemia_guid) || null;

  if (livePlayer && livePlayer.playerName && livePlayer.playerName !== linkRow.in_game_nick) {
    db.run('UPDATE player_links SET in_game_nick = ? WHERE account_key = ?', [
      livePlayer.playerName,
      accountKey,
    ]);
    await saveDb();
  }

  const factionCode = livePlayer?.factionCode || 'NONE';
  const factionLabel =
    factionCode === 'RUS'
      ? 'RUS — Rússia'
      : factionCode === 'UK'
      ? 'UK — Ucrânia'
      : null;

  // Acumula kills/deaths/headshots/XP reais no perfil SQLite (sem duplicar dentro da mesma sessão)
  let profileRow = null;
  if (livePlayer) {
    profileRow = await accumulateSessionCombatStatsDb(accountKey, {
      sessionFolder: serverData.sessionFolder || 'current',
      inGameNick: livePlayer.playerName,
      faction: factionLabel,
      kills: livePlayer.kills ?? 0,
      deaths: livePlayer.deaths ?? 0,
      headshots: livePlayer.headshots ?? 0,
      longestKillM: livePlayer.longestKillM ?? 0,
    });
  }

  return {
    ok: true,
    linked: true,
    justLinked,
    linkedVia: linkRow.linked_via,
    linkedAtBrasilia: linkRow.linked_at,
    syncedAtBrasilia: nowBrasilia(),
    inGameNick: livePlayer?.playerName || linkRow.in_game_nick,
    bohemiaGuidMasked: maskGuid(linkRow.bohemia_guid),
    sessionFolder: serverData.sessionFolder || null,
    inCurrentSession: Boolean(livePlayer),
    status: livePlayer?.status || 'offline',
    lastSeenTime: livePlayer?.lastSeenTime || 'Fora da sessão atual',
    factionCode,
    faction: factionLabel,
    kills: livePlayer?.kills ?? 0,
    deaths: livePlayer?.deaths ?? 0,
    teamkills: livePlayer?.teamkills ?? 0,
    headshots: livePlayer?.headshots ?? 0,
    longestKillM: livePlayer?.longestKillM ?? 0,
    lifetimeStats: profileRow
      ? {
          totalKills: Number(profileRow.total_kills || 0),
          totalDeaths: Number(profileRow.total_deaths || 0),
          totalHeadshots: Number(profileRow.total_headshots || 0),
          longestKillM: Number(profileRow.longest_kill_m || 0),
          totalXp: Number(profileRow.total_xp || 250),
          favoriteWeapon: profileRow.favorite_weapon,
        }
      : undefined,
  };
}
