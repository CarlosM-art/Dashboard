import crypto from 'node:crypto';
import { loadLocalEnv } from './envLoader.mjs';

loadLocalEnv();

const SESSION_COOKIE_NAME = 'mcb_session';
const CSRF_COOKIE_NAME = 'mcb_csrf';
const SESSION_TTL_SECONDS = 60 * 60 * 12; // 12 horas

let fallbackRuntimeSecret = null;

function getSessionSecret() {
  loadLocalEnv();
  const explicit = (process.env.SESSION_SECRET || '').trim();
  if (explicit.length >= 32) {
    return crypto.createHash('sha256').update(explicit).digest();
  }
  const staffKey = (process.env.STAFF_API_KEY || '').trim();
  if (staffKey.length >= 16) {
    return crypto.createHash('sha256').update(`${staffKey}:mcb-session-hmac-v1`).digest();
  }
  if (!fallbackRuntimeSecret) {
    fallbackRuntimeSecret = crypto.randomBytes(32);
  }
  return fallbackRuntimeSecret;
}

export function isHttpsRequest(req) {
  const protoHeader = req.headers['x-forwarded-proto'];
  const proto = Array.isArray(protoHeader) ? protoHeader[0] : protoHeader;
  if (proto && proto.toLowerCase().includes('https')) return true;
  const pub = (process.env.APP_PUBLIC_URL || '').trim().toLowerCase();
  return pub.startsWith('https://');
}

export function getAllowedOrigins(req) {
  loadLocalEnv();
  const allowed = new Set();
  const hostHeader = req.headers['x-forwarded-host'] || req.headers.host;
  const host = Array.isArray(hostHeader) ? hostHeader[0] : hostHeader;
  if (host) {
    allowed.add(`http://${host}`);
    allowed.add(`https://${host}`);
  }
  const pub = (process.env.APP_PUBLIC_URL || '').trim().replace(/\/+$/, '');
  if (pub) allowed.add(pub);

  const extra = (process.env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  for (const o of extra) allowed.add(o);

  return allowed;
}

// =========================
// HEADERS DE SEGURANÇA & CORS
// =========================

export function applySecurityHeaders(req, res, { isProduction = false } = {}) {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');

  if (isHttpsRequest(req)) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  }

  if (isProduction) {
    res.setHeader(
      'Content-Security-Policy',
      [
        "default-src 'self'",
        "script-src 'self'",
        "style-src 'self' 'unsafe-inline' https://fonts.googleapis.com",
        "font-src 'self' https://fonts.gstatic.com",
        "img-src 'self' data: https://cdn.discordapp.com https://avatars.steamstatic.com https://steamcdn-a.akamaihd.net",
        "connect-src 'self'",
        "frame-ancestors 'none'",
        "base-uri 'self'",
        "form-action 'self' https://discord.com https://steamcommunity.com",
      ].join('; ')
    );
  }

  // CORS restritivo (nunca usa *)
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  if (origin) {
    const allowed = getAllowedOrigins(req);
    if (allowed.has(origin)) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Vary', 'Origin');
    }
  }
}

// =========================
// COOKIES & SESSÃO HMAC-SHA256
// =========================

export function parseCookies(req) {
  const raw = req.headers.cookie;
  const header = Array.isArray(raw) ? raw.join('; ') : raw || '';
  const map = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        map[k] = decodeURIComponent(v);
      } catch {
        map[k] = v;
      }
    }
  }
  return map;
}

function appendSetCookie(res, cookieStr) {
  const existing = typeof res.getHeader === 'function' ? res.getHeader('Set-Cookie') : undefined;
  if (!existing) {
    res.setHeader('Set-Cookie', [cookieStr]);
  } else if (Array.isArray(existing)) {
    res.setHeader('Set-Cookie', [...existing, cookieStr]);
  } else {
    res.setHeader('Set-Cookie', [String(existing), cookieStr]);
  }
}

function signPayload(payloadObj) {
  const body = Buffer.from(JSON.stringify(payloadObj), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifySignedToken(token) {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', getSessionSecret()).update(body).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return null;
  }
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
    if (!parsed || typeof parsed !== 'object') return null;
    if (typeof parsed.exp === 'number' && parsed.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

export function setSessionCookie(req, res, sessionData) {
  const nowSec = Math.floor(Date.now() / 1000);
  const csrfToken = sessionData.csrfToken || crypto.randomBytes(24).toString('hex');
  const payload = {
    jti: crypto.randomUUID(),
    accountKey: sessionData.accountKey,
    role: sessionData.role === 'admin' ? 'admin' : 'player',
    isOwner: Boolean(sessionData.isOwner),
    staffVerified: Boolean(sessionData.staffVerified),
    provider: sessionData.provider || 'local',
    providerId: sessionData.providerId || '',
    nickname: String(sessionData.nickname || 'Operador').slice(0, 40),
    avatarUrl: sessionData.avatarUrl || null,
    steamId: sessionData.steamId || null,
    discordId: sessionData.discordId || null,
    csrfToken,
    iat: nowSec,
    exp: nowSec + SESSION_TTL_SECONDS,
  };

  const token = signPayload(payload);
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  appendSetCookie(
    res,
    `${SESSION_COOKIE_NAME}=${encodeURIComponent(
      token
    )}; HttpOnly; Path=/; Max-Age=${SESSION_TTL_SECONDS}; SameSite=Lax${secureFlag}`
  );
  // Cookie CSRF legível apenas para validação double-submit pré-login
  appendSetCookie(
    res,
    `${CSRF_COOKIE_NAME}=${encodeURIComponent(
      csrfToken
    )}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; SameSite=Strict${secureFlag}`
  );
  return payload;
}

export function clearSessionCookies(req, res) {
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  appendSetCookie(
    res,
    `${SESSION_COOKIE_NAME}=; HttpOnly; Path=/; Max-Age=0; SameSite=Lax${secureFlag}`
  );
  appendSetCookie(
    res,
    `${CSRF_COOKIE_NAME}=; Path=/; Max-Age=0; SameSite=Strict${secureFlag}`
  );
}

export function getSessionFromRequest(req) {
  const cookies = parseCookies(req);
  const raw = cookies[SESSION_COOKIE_NAME];
  if (!raw) return null;
  return verifySignedToken(raw);
}

export function ensurePreAuthCsrfCookie(req, res) {
  const cookies = parseCookies(req);
  if (cookies[CSRF_COOKIE_NAME] && cookies[CSRF_COOKIE_NAME].length >= 32) {
    return cookies[CSRF_COOKIE_NAME];
  }
  const token = crypto.randomBytes(24).toString('hex');
  const secureFlag = isHttpsRequest(req) ? '; Secure' : '';
  appendSetCookie(
    res,
    `${CSRF_COOKIE_NAME}=${encodeURIComponent(
      token
    )}; Path=/; Max-Age=${SESSION_TTL_SECONDS}; SameSite=Strict${secureFlag}`
  );
  return token;
}

// =========================
// PROTEÇÃO CSRF (Origin + Token)
// =========================

export function verifyCsrf(req, session) {
  const method = (req.method || 'GET').toUpperCase();
  if (method === 'GET' || method === 'HEAD' || method === 'OPTIONS') {
    return { ok: true };
  }

  // 1. Verifica Origin / Referer contra origens permitidas
  const allowed = getAllowedOrigins(req);
  const originHeader = req.headers.origin;
  const origin = Array.isArray(originHeader) ? originHeader[0] : originHeader;
  const refererHeader = req.headers.referer;
  const referer = Array.isArray(refererHeader) ? refererHeader[0] : refererHeader;

  if (origin) {
    if (!allowed.has(origin)) {
      return { ok: false, error: 'Origem da requisição não autorizada (CSRF).' };
    }
  } else if (referer) {
    try {
      const refOrigin = new URL(referer).origin;
      if (!allowed.has(refOrigin)) {
        return { ok: false, error: 'Referer não autorizado (CSRF).' };
      }
    } catch {
      return { ok: false, error: 'Cabeçalho Referer inválido.' };
    }
  }

  // 2. Verifica token CSRF no cabeçalho x-csrf-token
  const rawHeader = req.headers['x-csrf-token'];
  const provided = (Array.isArray(rawHeader) ? rawHeader[0] : rawHeader || '').trim();
  const cookies = parseCookies(req);
  const expected = session?.csrfToken || cookies[CSRF_COOKIE_NAME] || '';

  if (!provided || !expected) {
    return { ok: false, error: 'Token CSRF ausente. Recarregue a página e tente novamente.' };
  }

  const a = Buffer.from(provided);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return { ok: false, error: 'Token CSRF inválido. Recarregue a página.' };
  }

  return { ok: true };
}

// =========================
// RATE LIMITING POR IP
// =========================

const rateBuckets = new Map();

export function getClientIp(req) {
  const cf = req.headers['cf-connecting-ip'];
  if (cf) return String(Array.isArray(cf) ? cf[0] : cf).trim();
  const xff = req.headers['x-forwarded-for'];
  if (xff) {
    const first = String(Array.isArray(xff) ? xff[0] : xff).split(',')[0];
    if (first) return first.trim();
  }
  return req.socket?.remoteAddress || '127.0.0.1';
}

export function checkRateLimit(req, res, { bucket, limit, windowMs, subjectKey = null }) {
  const ip = getClientIp(req);
  const key = subjectKey ? `${bucket}:${ip}:${subjectKey}` : `${bucket}:${ip}`;
  const now = Date.now();
  const windowStart = now - windowMs;

  let timestamps = rateBuckets.get(key) || [];
  timestamps = timestamps.filter((t) => t > windowStart);

  if (timestamps.length >= limit) {
    const retryAfterSec = Math.max(1, Math.ceil((timestamps[0] + windowMs - now) / 1000));
    res.setHeader('Retry-After', String(retryAfterSec));
    return { ok: false, retryAfterSec };
  }

  timestamps.push(now);
  rateBuckets.set(key, timestamps);

  // Limpeza periódica para evitar crescimento de memória
  if (rateBuckets.size > 5000) {
    for (const [k, arr] of rateBuckets.entries()) {
      if (!arr.length || arr[arr.length - 1] < now - 15 * 60 * 1000) {
        rateBuckets.delete(k);
      }
    }
  }

  return { ok: true };
}

// =========================
// LEITURA SEGURA DE BODY & VALIDAÇÃO ESTRITA
// =========================

export function requireJsonContentType(req) {
  const ctHeader = req.headers['content-type'];
  const ct = (Array.isArray(ctHeader) ? ctHeader[0] : ctHeader || '').toLowerCase();
  if (!ct.includes('application/json')) {
    return { ok: false, error: 'Content-Type deve ser application/json.' };
  }
  return { ok: true };
}

export function readJsonBodySafe(req, maxBytes = 32768) {
  return new Promise((resolve) => {
    const chunks = [];
    let total = 0;
    let tooLarge = false;

    req.on('data', (chunk) => {
      if (!chunk || tooLarge) return;
      total += chunk.length;
      if (total > maxBytes) {
        tooLarge = true;
        return;
      }
      chunks.push(chunk);
    });

    req.on('end', () => {
      if (tooLarge) {
        resolve({ ok: false, status: 413, error: 'Payload excede o limite máximo permitido.' });
        return;
      }
      const raw = Buffer.concat(chunks).toString('utf8').trim();
      if (!raw) {
        resolve({ ok: true, data: {} });
        return;
      }
      try {
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
          resolve({ ok: false, status: 400, error: 'Corpo JSON deve ser um objeto.' });
          return;
        }
        resolve({ ok: true, data: parsed });
      } catch {
        resolve({ ok: false, status: 400, error: 'JSON malformado na requisição.' });
      }
    });

    req.on('error', () => {
      resolve({ ok: false, status: 400, error: 'Erro ao ler corpo da requisição.' });
    });
  });
}

export function rejectUnexpectedKeys(obj, allowedKeys) {
  const allowedSet = new Set(allowedKeys);
  const extra = Object.keys(obj).filter((k) => !allowedSet.has(k));
  if (extra.length > 0) {
    return `Campos não permitidos na requisição: ${extra.slice(0, 5).join(', ')}`;
  }
  return null;
}

export function sanitizeText(value, { min = 0, max = 500 } = {}) {
  if (typeof value !== 'string') return null;
  // Remove caracteres de controle (exceto quebra de linha e tab)
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '').trim();
  if (cleaned.length < min || cleaned.length > max) return null;
  return cleaned;
}

export function validateSafeHttpUrl(rawUrl) {
  if (rawUrl === undefined || rawUrl === null || rawUrl === '') return { ok: true, value: undefined };
  if (typeof rawUrl !== 'string') return { ok: false, error: 'URL inválida.' };
  const trimmed = rawUrl.trim();
  if (!trimmed) return { ok: true, value: undefined };
  if (trimmed.length > 500) return { ok: false, error: 'URL excede 500 caracteres.' };
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return { ok: false, error: 'Apenas links http:// ou https:// são permitidos.' };
    }
    return { ok: true, value: parsed.toString() };
  } catch {
    return { ok: false, error: 'Formato de URL inválido. Use https://...' };
  }
}

export function safePublicError(contextLabel, err) {
  console.error(`[MCB AppSec][${contextLabel}]`, err);
  return 'Erro interno ao processar a solicitação. Tente novamente em instantes.';
}
