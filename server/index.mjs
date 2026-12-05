import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLiveMcbServerStatus } from './a2sQuery.mjs';
import { getLiveKillfeed, getStaffLogs, checkStaffKey } from './killfeedService.mjs';
import { getStaffConsoleAndCrashData } from './consoleLogsService.mjs';
import {
  testRconConnection,
  rconBanPlayer,
  rconUnbanPlayer,
  rconKickPlayer,
  rconSendAnnouncement,
} from './rconClient.mjs';
import {
  getOAuthProvidersStatus,
  buildDiscordLoginRedirect,
  handleDiscordCallback,
  buildSteamLoginRedirect,
  handleSteamCallback,
  consumeAuthTicket,
} from './oauthService.mjs';
import {
  generatePlayerLinkCode,
  syncPlayerWithGameServer,
} from './playerSyncService.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const port = Number(process.env.PORT || 3000);

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.ico': 'image/x-icon',
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);

  if (url.pathname === '/api/server-status') {
    try {
      const force = url.searchParams.get('force') === '1';
      const status = await getLiveMcbServerStatus(force);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify(status));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ online: false, error: String(err) }));
    }
    return;
  }

  if (url.pathname === '/api/killfeed') {
    try {
      const force = url.searchParams.get('force') === '1';
      const data = await getLiveKillfeed(force);
      res.writeHead(200, {
        'Content-Type': 'application/json; charset=utf-8',
        'Cache-Control': 'no-store',
        'Access-Control-Allow-Origin': '*',
      });
      res.end(JSON.stringify(data));
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(JSON.stringify({ configured: false, error: String(err), recentKills: [] }));
    }
    return;
  }

  if (url.pathname === '/api/staff-logs') {
    const raw = req.headers['x-staff-key'];
    const provided = Array.isArray(raw) ? raw[0] : raw;
    const check = checkStaffKey(provided);
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    if (check === 'unconfigured') {
      res.writeHead(503, headers);
      res.end(JSON.stringify({ error: 'STAFF_API_KEY não configurada no servidor.' }));
      return;
    }
    if (check !== 'ok') {
      res.writeHead(401, headers);
      res.end(JSON.stringify({ error: 'Chave da staff inválida.' }));
      return;
    }
    try {
      const force = url.searchParams.get('force') === '1';
      res.writeHead(200, headers);
      res.end(JSON.stringify(await getStaffLogs(force)));
    } catch (err) {
      res.writeHead(500, headers);
      res.end(JSON.stringify({ error: String(err) }));
    }
    return;
  }

  if (url.pathname === '/api/staff/console-logs') {
    const raw = req.headers['x-staff-key'];
    const provided = Array.isArray(raw) ? raw[0] : raw;
    const check = checkStaffKey(provided);
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    if (check !== 'ok') {
      res.writeHead(check === 'unconfigured' ? 503 : 401, headers);
      res.end(JSON.stringify({ error: 'Acesso negado.' }));
      return;
    }
    try {
      const force = url.searchParams.get('force') === '1';
      res.writeHead(200, headers);
      res.end(JSON.stringify(await getStaffConsoleAndCrashData(force)));
    } catch (err) {
      res.writeHead(500, headers);
      res.end(JSON.stringify({ error: String(err) }));
    }
    return;
  }

  if (url.pathname.startsWith('/api/rcon/')) {
    const raw = req.headers['x-staff-key'];
    const provided = Array.isArray(raw) ? raw[0] : raw;
    const check = checkStaffKey(provided);
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    if (check !== 'ok') {
      res.writeHead(check === 'unconfigured' ? 503 : 401, headers);
      res.end(JSON.stringify({ ok: false, error: 'Acesso negado.' }));
      return;
    }
    if (url.pathname === '/api/rcon/status') {
      res.writeHead(200, headers);
      res.end(JSON.stringify(await testRconConnection()));
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let body = {};
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    } catch {
      body = {};
    }
    let result = { ok: false, error: 'Rota RCON inválida.' };
    if (url.pathname === '/api/rcon/ban') {
      result = await rconBanPlayer({
        guid: String(body.guid || ''),
        durationSeconds: Number(body.durationSeconds || 0),
        reason: String(body.reason || ''),
      });
    } else if (url.pathname === '/api/rcon/unban') {
      result = await rconUnbanPlayer({ guid: String(body.guid || '') });
    } else if (url.pathname === '/api/rcon/kick') {
      result = await rconKickPlayer({ guid: String(body.guid || '') });
    } else if (url.pathname === '/api/rcon/announce') {
      result = await rconSendAnnouncement({
        target: String(body.target || 'ALL'),
        mode: String(body.mode || 'BOTH'),
        message: String(body.message || ''),
      });
    }
    res.writeHead(result.ok ? 200 : 502, headers);
    res.end(JSON.stringify(result));
    return;
  }

  if (url.pathname === '/api/auth/providers') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify(getOAuthProvidersStatus(req)));
    return;
  }

  if (url.pathname === '/api/auth/exchange') {
    const ticket = url.searchParams.get('ticket') || '';
    const profile = consumeAuthTicket(ticket);
    if (!profile) {
      res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
      res.end(JSON.stringify({ ok: false, error: 'Ticket de autenticação inválido ou expirado.' }));
      return;
    }
    res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
    res.end(JSON.stringify({ ok: true, profile }));
    return;
  }

  if (url.pathname === '/api/auth/discord/callback') {
    const target = await handleDiscordCallback(req, url);
    res.writeHead(302, { Location: target, 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (url.pathname === '/api/auth/discord') {
    const { redirectUrl } = buildDiscordLoginRedirect(req);
    res.writeHead(302, { Location: redirectUrl, 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (url.pathname === '/api/auth/steam/callback') {
    const target = await handleSteamCallback(req, url);
    res.writeHead(302, { Location: target, 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (url.pathname === '/api/auth/steam') {
    res.writeHead(302, { Location: buildSteamLoginRedirect(req), 'Cache-Control': 'no-store' });
    res.end();
    return;
  }

  if (url.pathname === '/api/player/link-code' || url.pathname === '/api/player/sync') {
    const headers = { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' };
    if (req.method !== 'POST') {
      res.writeHead(405, headers);
      res.end(JSON.stringify({ ok: false, error: 'Use POST.' }));
      return;
    }
    const chunks = [];
    for await (const c of req) chunks.push(c);
    let body = {};
    try {
      body = JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}');
    } catch {
      body = {};
    }

    if (url.pathname === '/api/player/link-code') {
      const result = generatePlayerLinkCode({
        accountKey: String(body.accountKey || ''),
        provider: String(body.provider || 'local'),
        providerId: String(body.providerId || ''),
      });
      res.writeHead(result.ok ? 200 : 400, headers);
      res.end(JSON.stringify(result));
      return;
    }

    try {
      const result = await syncPlayerWithGameServer({
        accountKey: String(body.accountKey || ''),
        provider: String(body.provider || 'local'),
        providerId: String(body.providerId || ''),
        steamId: body.steamId ? String(body.steamId) : undefined,
        discordId: body.discordId ? String(body.discordId) : undefined,
        force: Boolean(body.force),
      });
      res.writeHead(result.ok ? 200 : 502, headers);
      res.end(JSON.stringify(result));
    } catch (err) {
      res.writeHead(500, headers);
      res.end(JSON.stringify({ ok: false, linked: false, error: String(err) }));
    }
    return;
  }

  let filePath = path.join(distDir, url.pathname === '/' ? 'index.html' : url.pathname);
  if (!filePath.startsWith(distDir) || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
    filePath = path.join(distDir, 'index.html');
  }

  if (!fs.existsSync(filePath)) {
    res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
    res.end('Execute "npm run build" antes de iniciar o servidor de produção.');
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' });
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, () => {
  console.log(`MCB Portal, A2S & Killfeed Server ativo em http://localhost:${port}`);
});
