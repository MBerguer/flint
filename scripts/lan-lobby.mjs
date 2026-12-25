// scripts/lan-lobby.mjs - Zero-dependency LAN room discovery & automatic WebRTC signaling server
// Run alongside `npm run dev -- --host --port 5173` so any device on the same Wi-Fi/LAN
// automatically sees live hosted rooms and completes WebRTC handshakes with zero copy-paste.

import http from 'node:http';

const PORT = Number(process.env.LAN_LOBBY_PORT || 5174);
const ROOM_TTL_MS = 15_000;
const SIGNAL_TTL_MS = 30_000;

/** @type {Map<string, any>} */
const rooms = new Map();
/** @type {Map<string, Array<any>>} */
const queues = new Map();

function prune() {
  const now = Date.now();
  for (const [id, room] of rooms) {
    if (now - room.updatedAt > ROOM_TTL_MS) {
      rooms.delete(id);
      queues.delete(id);
    }
  }
  for (const [id, list] of queues) {
    const fresh = list.filter((m) => now - m.ts < SIGNAL_TTL_MS);
    if (fresh.length === 0) queues.delete(id);
    else queues.set(id, fresh);
  }
}

function sendJson(res, status, data) {
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
    'Cache-Control': 'no-store',
  });
  res.end(JSON.stringify(data));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 256_000) reject(new Error('Body too large'));
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (err) {
        reject(err);
      }
    });
    req.on('error', reject);
  });
}

const server = http.createServer(async (req, res) => {
  prune();
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    });
    res.end();
    return;
  }

  const url = new URL(req.url || '/', `http://${req.headers.host || 'localhost'}`);
  const path = url.pathname;

  try {
    if (req.method === 'GET' && path === '/api/health') {
      return sendJson(res, 200, { ok: true, rooms: rooms.size });
    }

    if (req.method === 'GET' && path === '/api/rooms') {
      const list = Array.from(rooms.values())
        .sort((a, b) => b.updatedAt - a.updatedAt);
      return sendJson(res, 200, { rooms: list });
    }

    if (req.method === 'POST' && path === '/api/rooms') {
      const data = await readBody(req);
      if (!data.roomId || typeof data.roomId !== 'string') {
        return sendJson(res, 400, { error: 'roomId required' });
      }
      const entry = {
        roomId: data.roomId,
        hostName: String(data.hostName || 'HOST').slice(0, 24),
        planet: String(data.planet || 'chem6'),
        playerCount: Number(data.playerCount || 1),
        maxPlayers: Number(data.maxPlayers || 6),
        readyCount: Number(data.readyCount || 1),
        status: data.status === 'racing' ? 'racing' : 'waiting',
        updatedAt: Date.now(),
      };
      rooms.set(entry.roomId, entry);
      return sendJson(res, 200, { ok: true, room: entry });
    }

    const delMatch = path.match(/^\/api\/rooms\/([^/]+)$/);
    if (req.method === 'DELETE' && delMatch) {
      const roomId = decodeURIComponent(delMatch[1]);
      rooms.delete(roomId);
      queues.delete(roomId);
      return sendJson(res, 200, { ok: true });
    }

    const sigMatch = path.match(/^\/api\/rooms\/([^/]+)\/signals$/);
    if (sigMatch) {
      const roomId = decodeURIComponent(sigMatch[1]);
      if (req.method === 'POST') {
        const data = await readBody(req);
        if (!data.to || !data.from || !data.kind) {
          return sendJson(res, 400, { error: 'to, from, kind required' });
        }
        const list = queues.get(roomId) || [];
        list.push({
          to: String(data.to),
          from: String(data.from),
          kind: String(data.kind),
          payload: data.payload ?? null,
          ts: Date.now(),
        });
        queues.set(roomId, list);
        return sendJson(res, 200, { ok: true });
      }
      if (req.method === 'GET') {
        const target = url.searchParams.get('for') || '';
        const list = queues.get(roomId) || [];
        const mine = [];
        const rest = [];
        for (const msg of list) {
          if (msg.to === target) mine.push(msg);
          else rest.push(msg);
        }
        if (rest.length === 0) queues.delete(roomId);
        else queues.set(roomId, rest);
        return sendJson(res, 200, { messages: mine });
      }
    }

    return sendJson(res, 404, { error: 'Not found' });
  } catch (err) {
    return sendJson(res, 500, { error: String(err) });
  }
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`[flint-lan-lobby] Listening on http://0.0.0.0:${PORT}`);
});
