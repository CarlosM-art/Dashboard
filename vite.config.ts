import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error modulo ESM Node para telemetria A2S UDP
import { getLiveMcbServerStatus } from './server/a2sQuery.mjs';
// @ts-expect-error modulo ESM Node para Killfeed RazeHost
import { getLiveKillfeed } from './server/killfeedService.mjs';

function mcbLiveTelemetryPlugin(): Plugin {
  const attachMiddleware = (middlewares: {
    use: (
      route: string,
      fn: (
        req: { url?: string },
        res: {
          statusCode: number;
          setHeader: (k: string, v: string) => void;
          end: (body: string) => void;
        }
      ) => void
    ) => void;
  }) => {
    middlewares.use('/api/server-status', async (req, res) => {
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        const status = await getLiveMcbServerStatus(force);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(status));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ online: false, error: String(err) }));
      }
    });

    middlewares.use('/api/killfeed', async (req, res) => {
      try {
        const force = Boolean(req.url && req.url.includes('force=1'));
        const killfeed = await getLiveKillfeed(force);
        res.statusCode = 200;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.setHeader('Cache-Control', 'no-store');
        res.end(JSON.stringify(killfeed));
      } catch (err) {
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ configured: false, error: String(err), recentKills: [] }));
      }
    });
  };

  return {
    name: 'mcb-live-telemetry-middleware',
    configureServer(server) {
      attachMiddleware(server.middlewares);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares);
    },
  };
}

export default defineConfig({
  plugins: [react(), mcbLiveTelemetryPlugin()],
});
