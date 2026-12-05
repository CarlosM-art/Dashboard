import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
// @ts-expect-error modulo ESM Node unificado de rotas seguras da API
import { handleApiRequest } from './server/apiRouter.mjs';

interface MiddlewareReq {
  url?: string;
  method?: string;
  headers: Record<string, string | string[] | undefined>;
  socket?: { remoteAddress?: string };
  on: (event: string, cb: (chunk?: Buffer) => void) => void;
}
interface MiddlewareRes {
  statusCode: number;
  getHeader?: (k: string) => unknown;
  setHeader: (k: string, v: string | string[]) => void;
  end: (body?: string) => void;
}
interface MiddlewareHost {
  use: (fn: (req: MiddlewareReq, res: MiddlewareRes, next: () => void) => void) => void;
}

function mcbSecureApiPlugin(isProduction: boolean): Plugin {
  const attachMiddleware = (middlewares: MiddlewareHost) => {
    middlewares.use(async (req, res, next) => {
      if (!req.url || !req.url.startsWith('/api/')) {
        next();
        return;
      }
      try {
        const handled = await handleApiRequest(req, res, { isProduction });
        if (!handled) next();
      } catch (err) {
        console.error('[MCB AppSec][ViteMiddleware]', err);
        res.statusCode = 500;
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(JSON.stringify({ ok: false, error: 'Erro interno no servidor.' }));
      }
    });
  };

  return {
    name: 'mcb-secure-api-middleware',
    configureServer(server) {
      attachMiddleware(server.middlewares as unknown as MiddlewareHost);
    },
    configurePreviewServer(server) {
      attachMiddleware(server.middlewares as unknown as MiddlewareHost);
    },
  };
}

export default defineConfig({
  plugins: [react(), mcbSecureApiPlugin(false)],
});
