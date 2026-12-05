import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { getLiveMcbServerStatus } from './a2sQuery.mjs';
import { getLiveKillfeed, getStaffLogs, checkStaffKey } from './killfeedService.mjs';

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
