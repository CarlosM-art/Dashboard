import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error modulo ESM Node para telemetria A2S UDP
import { getLiveMcbServerStatus } from './server/a2sQuery.mjs';
// @ts-expect-error modulo ESM Node para Killfeed RazeHost
import { getLiveKillfeed, getStaffLogs, checkStaffKey } from './server/killfeedService.mjs';

interface MiddlewareReq {
  url?: string;
  headers: Record<string, string | string[] | undefined>;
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

    // Somente staff: chat, GUIDs e histórico de conexões
    middlewares.use('/api/staff-logs', async (req, res) => {
      const raw = req.headers['x-staff-key'];
      const provided = Array.isArray(raw) ? raw[0] : raw;
      const check = checkStaffKey(provided);
      if (check === 'unconfigured') {
        return sendJson(res, 503, { error: 'STAFF_API_KEY não configurada no servidor.' });
      }
      if (check !== 'ok') {
        return sendJson(res, 401, { error: 'Chave da staff inválida.' });
      }
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        sendJson(res, 200, await getStaffLogs(force));
      } catch (err) {
        sendJson(res, 500, { error: String(err) });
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
