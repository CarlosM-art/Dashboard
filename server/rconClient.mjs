import dgram from 'node:dgram';
import { loadLocalEnv } from './envLoader.mjs';

// Tabela CRC32 padrão IEEE 802.3 exigida pelo protocolo BattlEye RCON v2
const CRC_TABLE = new Uint32Array(256);
for (let i = 0; i < 256; i++) {
  let c = i;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  CRC_TABLE[i] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function buildBePacket(payload) {
  const body = Buffer.concat([Buffer.from([0xff]), payload]);
  const out = Buffer.alloc(6 + body.length);
  out[0] = 0x42; // 'B'
  out[1] = 0x45; // 'E'
  out.writeUInt32LE(crc32(body), 2);
  body.copy(out, 6);
  return out;
}

function getRconConfig() {
  loadLocalEnv();
  return {
    host: process.env.MCB_RCON_HOST || '45.146.81.11',
    port: Number(process.env.MCB_RCON_PORT || 25577),
    password: process.env.MCB_RCON_PASSWORD || '',
  };
}

function sanitizeText(str, maxLen = 140) {
  return String(str || '')
    .replace(/[\r\n\t"\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

function isValidGuid(guid) {
  return typeof guid === 'string' && /^[0-9a-fA-F-]{8,64}$/.test(guid.trim());
}

export function sendRconCommand(command, timeoutMs = 4500) {
  const { host, port, password } = getRconConfig();
  if (!host || !port || !password) {
    return Promise.resolve({
      ok: false,
      connected: false,
      error: 'MCB_RCON_HOST, MCB_RCON_PORT ou MCB_RCON_PASSWORD não configurados no .env.',
    });
  }

  return new Promise((resolve) => {
    const client = dgram.createSocket('udp4');
    let settled = false;
    let loggedIn = false;
    const chunks = [];
    let expectedChunks = null;

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        client.close();
      } catch {
        // já fechado
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({
        ok: false,
        connected: false,
        error: loggedIn
          ? 'Comando enviado, mas o servidor não retornou resposta no tempo limite.'
          : 'Sem resposta RCON (verifique se rcon.address está "0.0.0.0" no config.json do servidor).',
      });
    }, timeoutMs);

    client.on('error', (err) => {
      finish({ ok: false, connected: false, error: `Erro UDP RCON: ${err.message}` });
    });

    client.on('message', (msg) => {
      if (msg.length < 9 || msg[0] !== 0x42 || msg[1] !== 0x45 || msg[6] !== 0xff) return;
      const type = msg[7];

      // Resposta de Login (0x00)
      if (type === 0x00) {
        if (msg[8] !== 0x01) {
          finish({ ok: false, connected: false, error: 'Senha RCON rejeitada pelo servidor.' });
          return;
        }
        loggedIn = true;
        if (!command) {
          finish({ ok: true, connected: true, response: 'Autenticado via BattlEye RCON.' });
          return;
        }
        const cmdPayload = Buffer.concat([
          Buffer.from([0x01, 0x00]),
          Buffer.from(command, 'utf8'),
        ]);
        client.send(buildBePacket(cmdPayload), port, host);
        return;
      }

      // Resposta de Comando (0x01)
      if (type === 0x01) {
        if (msg.length > 11 && msg[9] === 0x00) {
          expectedChunks = msg[10];
          const idx = msg[11];
          chunks[idx] = msg.subarray(12).toString('utf8');
          if (chunks.filter((c) => c !== undefined).length === expectedChunks) {
            finish({ ok: true, connected: true, response: chunks.join('') });
          }
        } else {
          finish({ ok: true, connected: true, response: msg.subarray(9).toString('utf8') });
        }
        return;
      }

      // Mensagem assíncrona do servidor (0x02) -> exige ACK
      if (type === 0x02) {
        const seq = msg[8];
        client.send(buildBePacket(Buffer.from([0x02, seq])), port, host);
      }
    });

    const loginPayload = Buffer.concat([Buffer.from([0x00]), Buffer.from(password, 'utf8')]);
    client.send(buildBePacket(loginPayload), port, host);
  });
}

export async function testRconConnection() {
  return sendRconCommand('', 2800);
}

export async function rconBanPlayer({ guid, durationSeconds, reason }) {
  if (!isValidGuid(guid)) {
    return { ok: false, error: 'Bohemia GUID inválido.' };
  }
  const secs = Math.max(0, Math.floor(Number(durationSeconds) || 0));
  const cleanReason = sanitizeText(reason || 'Violação das regras MCB');
  // Sintaxe oficial Arma Reforger RCON: ban create <identityId> <durationSeconds> <reason>
  const cmd = `ban create ${guid.trim()} ${secs} ${cleanReason}`;
  return sendRconCommand(cmd);
}

export async function rconUnbanPlayer({ guid }) {
  if (!isValidGuid(guid)) {
    return { ok: false, error: 'Bohemia GUID inválido.' };
  }
  return sendRconCommand(`ban remove ${guid.trim()}`);
}

export async function rconKickPlayer({ guid }) {
  if (!isValidGuid(guid)) {
    return { ok: false, error: 'Bohemia GUID inválido.' };
  }
  return sendRconCommand(`kick ${guid.trim()}`);
}

export async function rconSendAnnouncement({ target = 'ALL', mode = 'CHAT', message }) {
  const cleanTarget = ['ALL', 'UK', 'RUS'].includes(String(target).toUpperCase())
    ? String(target).toUpperCase()
    : 'ALL';
  const cleanMode = ['CHAT', 'POPUP', 'BOTH'].includes(String(mode).toUpperCase())
    ? String(mode).toUpperCase()
    : 'CHAT';
  const cleanMsg = sanitizeText(message, 200);
  if (!cleanMsg) {
    return { ok: false, error: 'Digite uma mensagem para enviar aos jogadores.' };
  }

  const chatText =
    cleanTarget === 'UK'
      ? `[UK] ${cleanMsg}`
      : cleanTarget === 'RUS'
      ? `[RUS] ${cleanMsg}`
      : cleanMsg;

  const popupCmd =
    cleanTarget === 'UK'
      ? `warnfaction US ${cleanMsg}`
      : cleanTarget === 'RUS'
      ? `warnfaction USSR ${cleanMsg}`
      : `warnall ${cleanMsg}`;

  // Só Chat -> ServerAdminTools "message" (envia "[admin] ..." exclusivamente no chat in-game)
  if (cleanMode === 'CHAT') {
    return sendRconCommand(`message ${chatText}`);
  }

  // Só Pop-up -> GM_Tools "warnall" / "warnfaction"
  if (cleanMode === 'POPUP') {
    return sendRconCommand(popupCmd);
  }

  // Ambos -> Chat + Pop-up
  const chatRes = await sendRconCommand(`message ${chatText}`);
  const popupRes = await sendRconCommand(popupCmd);
  return {
    ok: chatRes.ok || popupRes.ok,
    connected: chatRes.connected || popupRes.connected,
    response: 'Enviado no Chat e Pop-up in-game.',
    error: !chatRes.ok && !popupRes.ok ? chatRes.error || popupRes.error : undefined,
  };
}
