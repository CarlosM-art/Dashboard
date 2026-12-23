import dgram from 'node:dgram';

export const MCB_SERVERS = [
  {
    id: 'ucrania',
    label: 'Ucrânia',
    defaultName: '[BRASIL/LATAM] MCB MODERN CONFLICT BRASIL — UCRÂNIA',
    host: process.env.MCB_SERVER_HOST || '45.146.81.11',
    gamePort: Number(process.env.MCB_GAME_PORT || 27080),
    a2sPort: Number(process.env.MCB_A2S_PORT || 25582),
  },
  {
    id: 'amazonia',
    label: 'Amazônia',
    defaultName: '[BRASIL/LATAM] MCB MODERN CONFLICT BRASIL — AMAZÔNIA',
    host: process.env.MCB_AMAZONIA_HOST || '45.149.153.59',
    gamePort: Number(process.env.MCB_AMAZONIA_GAME_PORT || 25636),
    a2sPort: Number(process.env.MCB_AMAZONIA_A2S_PORT || 17777),
  },
];

export const MCB_SERVER_CONFIG = {
  ...MCB_SERVERS[0],
  timeoutMs: 3500,
  cacheTtlMs: 5000,
};

let cachedResponse = null;
let cachedAt = 0;
let inflightPromise = null;

function readCString(buf, offset) {
  let end = offset;
  while (end < buf.length && buf[end] !== 0) {
    end++;
  }
  return {
    value: buf.toString('utf8', offset, end),
    next: end + 1,
  };
}

function queryA2SOnce({ id, label, defaultName, host, a2sPort, gamePort, timeoutMs }) {
  return new Promise((resolve) => {
    const client = dgram.createSocket('udp4');
    let settled = false;
    const startTime = Date.now();
    const fallbackName = defaultName || '[BRASIL/LATAM] MCB MODERN CONFLICT BRASIL';

    const basePayload = Buffer.concat([
      Buffer.from([0xff, 0xff, 0xff, 0xff, 0x54]),
      Buffer.from('Source Engine Query\0', 'utf8'),
    ]);

    const finish = (result) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      try {
        client.close();
      } catch {
        // socket já fechado
      }
      resolve(result);
    };

    const timer = setTimeout(() => {
      finish({
        id,
        label,
        online: false,
        name: fallbackName,
        connectAddress: `${host}:${gamePort}`,
        a2sAddress: `${host}:${a2sPort}`,
        map: 'Indisponível (Servidor Offline / Reiniciando)',
        players: 0,
        maxPlayers: 128,
        bots: 0,
        pingMs: null,
        version: null,
        queriedAt: new Date().toISOString(),
      });
    }, timeoutMs);

    client.on('error', () => {
      finish({
        id,
        label,
        online: false,
        name: fallbackName,
        connectAddress: `${host}:${gamePort}`,
        a2sAddress: `${host}:${a2sPort}`,
        map: 'Sem resposta UDP',
        players: 0,
        maxPlayers: 128,
        bots: 0,
        pingMs: null,
        version: null,
        queriedAt: new Date().toISOString(),
      });
    });

    client.on('message', (msg) => {
      try {
        if (msg.length < 5) return;
        const header = msg[4];

        // Desafio anti-spoofing A2S (0x41 = 'A')
        if (header === 0x41 && msg.length >= 9) {
          const challenge = msg.subarray(5, 9);
          client.send(Buffer.concat([basePayload, challenge]), a2sPort, host);
          return;
        }

        // Resposta A2S_INFO (0x49 = 'I')
        if (header === 0x49) {
          const pingMs = Date.now() - startTime;
          let offset = 6; // pula 0xFFFFFFFF + 0x49 + protocol byte

          const name = readCString(msg, offset);
          offset = name.next;

          const map = readCString(msg, offset);
          offset = map.next;

          const folder = readCString(msg, offset);
          offset = folder.next;

          const game = readCString(msg, offset);
          offset = game.next;

          offset += 2; // Steam AppID (uint16 LE)

          const players = msg.readUInt8(offset++);
          const maxPlayers = msg.readUInt8(offset++);
          const bots = msg.readUInt8(offset++);

          offset += 4; // serverType, environment, visibility, vac
          const version = offset < msg.length ? readCString(msg, offset).value : null;

          finish({
            id,
            label,
            online: true,
            name: name.value || fallbackName,
            connectAddress: `${host}:${gamePort}`,
            a2sAddress: `${host}:${a2sPort}`,
            map: map.value || 'Em Operação',
            game: game.value || 'Arma Reforger',
            players,
            maxPlayers,
            bots,
            pingMs,
            version,
            queriedAt: new Date().toISOString(),
          });
        }
      } catch {
        finish({
          id,
          label,
          online: false,
          name: fallbackName,
          connectAddress: `${host}:${gamePort}`,
          a2sAddress: `${host}:${a2sPort}`,
          map: 'Erro ao decodificar pacote A2S',
          players: 0,
          maxPlayers: 128,
          bots: 0,
          pingMs: null,
          version: null,
          queriedAt: new Date().toISOString(),
        });
      }
    });

    client.send(basePayload, a2sPort, host);
  });
}

export async function getLiveMcbServerStatus(forceRefresh = false) {
  const now = Date.now();
  if (!forceRefresh && cachedResponse && now - cachedAt < MCB_SERVER_CONFIG.cacheTtlMs) {
    return cachedResponse;
  }

  if (inflightPromise) {
    return inflightPromise;
  }

  inflightPromise = Promise.all(
    MCB_SERVERS.map((srv) =>
      queryA2SOnce({ ...srv, timeoutMs: MCB_SERVER_CONFIG.timeoutMs })
    )
  )
    .then((servers) => {
      const primary = servers[0];
      const data = {
        ...primary,
        servers,
      };
      cachedResponse = data;
      cachedAt = Date.now();
      inflightPromise = null;
      return data;
    })
    .catch((err) => {
      inflightPromise = null;
      throw err;
    });

  return inflightPromise;
}
