import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error modulo ESM Node para telemetria A2S UDP
import { getLiveMcbServerStatus } from './server/a2sQuery.mjs';
// @ts-expect-error modulo ESM Node para Killfeed RazeHost
import { getLiveKillfeed, getStaffLogs, checkStaffKey } from './server/killfeedService.mjs';
// @ts-expect-error modulo ESM Node para Logs do Console e Detector de Crash
import { getStaffConsoleAndCrashData } from './server/consoleLogsService.mjs';
// @ts-expect-error modulo ESM Node para BattlEye RCON
import {
  testRconConnection,
  rconBanPlayer,
  rconUnbanPlayer,
  rconKickPlayer,
  rconSendAnnouncement,
} from './server/rconClient.mjs';
// @ts-expect-error modulo ESM Node para Autenticação Discord OAuth2 e Steam OpenID
import {
  getOAuthProvidersStatus,
  buildDiscordLoginRedirect,
  handleDiscordCallback,
  buildSteamLoginRedirect,
  handleSteamCallback,
  consumeAuthTicket,
} from './server/oauthService.mjs';
// @ts-expect-error modulo ESM Node para Sincronização de Jogadores com o Servidor
import {
  generatePlayerLinkCode,
  syncPlayerWithGameServer,
} from './server/playerSyncService.mjs';

interface MiddlewareReq {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  on: (event: string, cb: (chunk?: Buffer) => void) => void;
}
interface MiddlewareRes {
  statusCode: number;
  setHeader: (k: string, v: string) => void;
  end: (body: string) => void;
}
interface MiddlewareHost {
  use: (route: string, fn: (req: MiddlewareReq, res: MiddlewareRes) => void) => void;
}

function sendJson(res: MiddlewareRes, status: number, body: unknown) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Cache-Control', 'no-store');
  res.end(JSON.stringify(body));
}

function sendRedirect(res: MiddlewareRes, location: string) {
  res.statusCode = 302;
  res.setHeader('Location', location);
  res.setHeader('Cache-Control', 'no-store');
  res.end('');
}

function readJsonBody(req: MiddlewareReq): Promise<Record<string, unknown>> {
  return new Promise((resolve) => {
    const chunks: Buffer[] = [];
    req.on('data', (c) => {
      if (c) chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(Buffer.concat(chunks).toString('utf8') || '{}'));
      } catch {
        resolve({});
      }
    });
  });
}

function requireStaffAuth(req: MiddlewareReq, res: MiddlewareRes): boolean {
  const raw = req.headers['x-staff-key'];
  const provided = Array.isArray(raw) ? raw[0] : raw;
  const check = checkStaffKey(provided);
  if (check === 'unconfigured') {
    sendJson(res, 503, { ok: false, error: 'STAFF_API_KEY não configurada no servidor.' });
    return false;
  }
  if (check !== 'ok') {
    sendJson(res, 401, { ok: false, error: 'Chave da staff inválida.' });
    return false;
  }
  return true;
}

function mcbLiveTelemetryPlugin(): Plugin {
  const attachMiddleware = (middlewares: MiddlewareHost) => {
    middlewares.use('/api/server-status', async (req, res) => {
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        sendJson(res, 200, await getLiveMcbServerStatus(force));
      } catch (err) {
        sendJson(res, 500, { online: false, error: String(err) });
      }
    });

    middlewares.use('/api/killfeed', async (req, res) => {
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        sendJson(res, 200, await getLiveKillfeed(force));
      } catch (err) {
        sendJson(res, 500, { configured: false, error: String(err), recentKills: [] });
      }
    });

    middlewares.use('/api/staff-logs', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        sendJson(res, 200, await getStaffLogs(force));
      } catch (err) {
        sendJson(res, 500, { error: String(err) });
      }
    });

    middlewares.use('/api/staff/console-logs', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        sendJson(res, 200, await getStaffConsoleAndCrashData(force));
      } catch (err) {
        sendJson(res, 500, { error: String(err) });
      }
    });

    middlewares.use('/api/rcon/status', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      sendJson(res, 200, await testRconConnection());
    });

    middlewares.use('/api/rcon/ban', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST.' });
      const body = await readJsonBody(req);
      const result = await rconBanPlayer({
        guid: String(body.guid || ''),
        durationSeconds: Number(body.durationSeconds || 0),
        reason: String(body.reason || ''),
      });
      sendJson(res, result.ok ? 200 : 502, result);
    });

    middlewares.use('/api/rcon/unban', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST.' });
      const body = await readJsonBody(req);
      const result = await rconUnbanPlayer({ guid: String(body.guid || '') });
      sendJson(res, result.ok ? 200 : 502, result);
    });

    middlewares.use('/api/rcon/kick', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST.' });
      const body = await readJsonBody(req);
      const result = await rconKickPlayer({ guid: String(body.guid || '') });
      sendJson(res, result.ok ? 200 : 502, result);
    });

    middlewares.use('/api/rcon/announce', async (req, res) => {
      if (!requireStaffAuth(req, res)) return;
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST.' });
      const body = await readJsonBody(req);
      const result = await rconSendAnnouncement({
        target: String(body.target || 'ALL'),
        mode: String(body.mode || 'BOTH'),
        message: String(body.message || ''),
      });
      sendJson(res, result.ok ? 200 : 502, result);
    });

    // Rotas de Autenticação Externa (Discord OAuth2 + Steam OpenID 2.0)
    middlewares.use('/api/auth/providers', (req, res) => {
      sendJson(res, 200, getOAuthProvidersStatus(req));
    });

    middlewares.use('/api/auth/exchange', (req, res) => {
      const parsed = new URL(req.url || '/', 'http://localhost');
      const ticket = parsed.searchParams.get('ticket') || '';
      const profile = consumeAuthTicket(ticket);
      if (!profile) {
        return sendJson(res, 401, { ok: false, error: 'Ticket de autenticação inválido ou expirado.' });
      }
      sendJson(res, 200, { ok: true, profile });
    });

    middlewares.use('/api/auth/discord/callback', async (req, res) => {
      const parsed = new URL(req.url || '/', 'http://localhost');
      const target = await handleDiscordCallback(req, parsed);
      sendRedirect(res, target);
    });

    middlewares.use('/api/auth/discord', (req, res) => {
      const { redirectUrl } = buildDiscordLoginRedirect(req);
      sendRedirect(res, redirectUrl);
    });

    middlewares.use('/api/auth/steam/callback', async (req, res) => {
      const parsed = new URL(req.url || '/', 'http://localhost');
      const target = await handleSteamCallback(req, parsed);
      sendRedirect(res, target);
    });

    middlewares.use('/api/auth/steam', (req, res) => {
      sendRedirect(res, buildSteamLoginRedirect(req));
    });

    // Sincronização do Dashboard do Jogador com o Servidor Arma Reforger (Read-Only RazeHost)
    middlewares.use('/api/player/link-code', async (req, res) => {
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST.' });
      const body = await readJsonBody(req);
      const result = generatePlayerLinkCode({
        accountKey: String(body.accountKey || ''),
        provider: String(body.provider || 'local'),
        providerId: String(body.providerId || ''),
      });
      sendJson(res, result.ok ? 200 : 400, result);
    });

    middlewares.use('/api/player/sync', async (req, res) => {
      if (req.method !== 'POST') return sendJson(res, 405, { ok: false, error: 'Use POST.' });
      try {
        const body = await readJsonBody(req);
        const result = await syncPlayerWithGameServer({
          accountKey: String(body.accountKey || ''),
          provider: String(body.provider || 'local'),
          providerId: String(body.providerId || ''),
          steamId: body.steamId ? String(body.steamId) : undefined,
          discordId: body.discordId ? String(body.discordId) : undefined,
          force: Boolean(body.force),
        });
        sendJson(res, result.ok ? 200 : 502, result);
      } catch (err) {
        sendJson(res, 500, { ok: false, linked: false, error: String(err) });
      }
    });
  };

  return {
    name: 'mcb-live-telemetry-middleware',
    configureServer(server) {
      attachMiddleware(server.middlewares as unknown as MiddlewareHost);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares as unknown as MiddlewareHost);
    },
  };
}

export default defineConfig({
  plugins: [react(), mcbLiveTelemetryPlugin()],
});
