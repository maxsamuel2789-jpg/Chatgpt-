import http from 'node:http';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

// Dependency-free RFC6455 WebSocket room server. Node.js 20+.
const ROOT = path.dirname(fileURLToPath(import.meta.url));
const DATA = process.env.BW_DATA || path.join(ROOT, 'data', 'worlds.json');
const PORT = Number(process.env.BW_PORT || process.env.PORT || 2567);
const rooms = new Map();
const sockets = new Set();
const MAX_FRAME = 64 * 1024;
const clean = (v, n = 32) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, '').trim().slice(0, n);
const code = () => { let value; do { value = crypto.randomBytes(3).toString('hex').toUpperCase(); } while (rooms.has(value)); return value; };
const id = () => crypto.randomUUID();
let persisted = {};
try { persisted = JSON.parse(fs.readFileSync(DATA, 'utf8')); } catch {}
function saveWorlds() {
  const data = Object.fromEntries([...rooms].map(([key, room]) => [key, { createdAt: room.createdAt, state: room.state, chat: room.chat.slice(-80) }]));
  const tmp = DATA + '.tmp'; fs.writeFileSync(tmp, JSON.stringify(data)); fs.renameSync(tmp, DATA);
}
for (const [key, value] of Object.entries(persisted)) rooms.set(key, { code: key, createdAt: value.createdAt || Date.now(), players: new Map(), state: value.state || { objects: {}, events: [] }, chat: Array.isArray(value.chat) ? value.chat.slice(-80) : [] });
function frame(opcode, payload = Buffer.alloc(0)) {
  const p = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  let head;
  if (p.length < 126) { head = Buffer.from([0x80 | opcode, p.length]); }
  else if (p.length < 65536) { head = Buffer.alloc(4); head[0] = 0x80 | opcode; head[1] = 126; head.writeUInt16BE(p.length, 2); }
  else { head = Buffer.alloc(10); head[0] = 0x80 | opcode; head[1] = 127; head.writeBigUInt64BE(BigInt(p.length), 2); }
  return Buffer.concat([head, p]);
}
function send(client, data) { if (!client.closed) client.socket.write(frame(1, JSON.stringify(data))); }
function broadcast(room, data, except = null) { for (const p of room.players.values()) if (p !== except) send(p, data); }
function snapshot(room) { return [...room.players.values()].map(p => ({ id: p.id, name: p.name, x: p.x, z: p.z, yaw: p.yaw, ready: p.ready, host: p.host, vehicle: p.vehicle || null })); }
function leave(client) {
  if (!client.room) return;
  const room = client.room; room.players.delete(client.id); client.room = null;
  if (room.players.size) { const host = [...room.players.values()][0]; host.host = true; broadcast(room, { type: 'room.players', players: snapshot(room) }); }
  else { saveWorlds(); }
}
function join(client, msg) {
  const playerName = clean(msg.playerName, 18) || 'Spieler';
  let roomCode = clean(msg.roomCode, 8).toUpperCase();
  const creating = roomCode === 'NEW' || roomCode === 'CREATE';
  if (creating) roomCode = code();
  if (!/^[A-Z0-9]{4,8}$/.test(roomCode)) return send(client, { type: 'error', message: 'Raumcode muss 4–8 Zeichen haben.' });
  let room = rooms.get(roomCode);
  if (!room && !creating) return send(client, { type: 'error', message: 'Raum nicht gefunden. Prüfe den Code oder erstelle einen neuen Raum.' });
  if (!room) { room = { code: roomCode, createdAt: Date.now(), players: new Map(), state: { objects: {}, events: [] }, chat: [] }; rooms.set(roomCode, room); }
  if (room.players.size >= 12) return send(client, { type: 'error', message: 'Dieser Raum ist voll (max. 12 Spieler).' });
  if (client.room) leave(client);
  client.id = id(); client.name = playerName; client.x = 5; client.z = 13; client.yaw = 0; client.ready = false; client.host = room.players.size === 0; client.lastMove = Date.now(); client.lastSequence = -1; client.room = room;
  room.players.set(client.id, client);
  send(client, { type: 'session.joined', playerId: client.id, roomCode, host: client.host, players: snapshot(room), state: room.state, chat: room.chat });
  broadcast(room, { type: 'room.players', players: snapshot(room) }, client);
  broadcast(room, { type: 'system', text: `${playerName} ist beigetreten.` }, client);
  saveWorlds();
}
function message(client, msg) {
  if (!msg || typeof msg.type !== 'string') return;
  if (msg.type === 'ping') return send(client, { type: 'pong', at: Date.now() });
  if (msg.type === 'session.join') return join(client, msg);
  const room = client.room; if (!room) return send(client, { type: 'error', message: 'Bitte zuerst einem Raum beitreten.' });
  if (msg.type === 'player.input') {
    if (!Number.isInteger(msg.sequence) || msg.sequence <= client.lastSequence) return;
    const x = Number(msg.x), z = Number(msg.z), yaw = Number(msg.yaw);
    if (![x,z,yaw].every(Number.isFinite) || Math.abs(x) > 500 || Math.abs(z) > 500) return;
    const now = Date.now(), elapsed = Math.max(.016, Math.min(1, (now - client.lastMove) / 1000));
    const distance = Math.hypot(x - client.x, z - client.z);
    if (distance > 10 * elapsed + 1.5) return send(client, { type: 'player.correct', x: client.x, z: client.z });
    client.x = x; client.z = z; client.yaw = ((yaw % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2); client.lastMove = now; client.lastSequence = msg.sequence;
    broadcast(room, { type: 'player.update', player: { id: client.id, name: client.name, x: client.x, z: client.z, yaw: client.yaw, vehicle: clean(msg.vehicle, 40) || null } }, client);
  } else if (msg.type === 'player.ready') {
    client.ready = !!msg.ready; broadcast(room, { type: 'room.players', players: snapshot(room) });
  } else if (msg.type === 'chat.send') {
    const text = clean(msg.text, 240); if (!text || Date.now() - (client.lastChatAt || 0) < 500) return; client.lastChatAt = Date.now();
    const entry = { id: id(), playerId: client.id, name: client.name, text, at: Date.now() }; room.chat.push(entry); room.chat = room.chat.slice(-80); broadcast(room, { type: 'chat.message', message: entry }); saveWorlds();
  } else if (msg.type === 'world.interact') {
    const action = clean(msg.action, 32), targetId = clean(msg.targetId, 80);
    if (!/^[a-z0-9._-]+$/i.test(action) || !/^[a-z0-9._-]+$/i.test(targetId)) return;
    const event = { id: id(), playerId: client.id, action, targetId, at: Date.now() }; room.state.events.push(event); room.state.events = room.state.events.slice(-300);
    broadcast(room, { type: 'world.event', event }); saveWorlds();
  } else if (msg.type === 'world.state') {
    if (client.host) { const state = msg.state; if (state && typeof state === 'object' && JSON.stringify(state).length < 32000) { room.state = state; saveWorlds(); } }
  }
}
function parseFrames(client, chunk) {
  client.buffer = Buffer.concat([client.buffer, chunk]);
  while (client.buffer.length >= 2) {
    const b0 = client.buffer[0], b1 = client.buffer[1], opcode = b0 & 15, masked = !!(b1 & 128); let len = b1 & 127, offset = 2;
    if (len === 126) { if (client.buffer.length < 4) return; len = client.buffer.readUInt16BE(2); offset = 4; }
    else if (len === 127) { if (client.buffer.length < 10) return; const n = client.buffer.readBigUInt64BE(2); if (n > BigInt(MAX_FRAME)) return client.socket.destroy(); len = Number(n); offset = 10; }
    if (!masked || len > MAX_FRAME) return client.socket.destroy();
    if (client.buffer.length < offset + 4 + len) return;
    const mask = client.buffer.subarray(offset, offset + 4); offset += 4; const payload = Buffer.from(client.buffer.subarray(offset, offset + len));
    for (let i = 0; i < payload.length; i++) payload[i] ^= mask[i & 3];
    client.buffer = client.buffer.subarray(offset + len);
    if (opcode === 8) { client.socket.end(frame(8)); return; }
    if (opcode === 9) { client.socket.write(frame(10, payload)); continue; }
    if (opcode !== 1) continue;
    try { message(client, JSON.parse(payload.toString('utf8'))); } catch { send(client, { type: 'error', message: 'Ungültige Nachricht.' }); }
  }
}
const server = http.createServer((req, res) => {
  if (req.url === '/health') { res.writeHead(200, { 'content-type': 'application/json', 'access-control-allow-origin': '*' }); res.end(JSON.stringify({ ok: true, service: 'business-world-multiplayer', rooms: rooms.size, players: [...rooms.values()].reduce((n,r)=>n+r.players.size,0) })); return; }
  res.writeHead(404, { 'content-type': 'application/json' }); res.end(JSON.stringify({ error: 'Not found' }));
});
server.on('upgrade', (req, socket) => {
  const key = req.headers['sec-websocket-key'];
  if (req.url !== '/ws' || req.headers.upgrade?.toLowerCase() !== 'websocket' || !key) { socket.destroy(); return; }
  const accept = crypto.createHash('sha1').update(key + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64');
  socket.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + accept + '\r\n\r\n');
  const client = { socket, buffer: Buffer.alloc(0), closed: false, id: null, room: null, name: 'Spieler' }; sockets.add(client);
  socket.on('data', data => parseFrames(client, data));
  socket.on('close', () => { client.closed = true; sockets.delete(client); leave(client); });
  socket.on('error', () => { client.closed = true; sockets.delete(client); leave(client); });
});
setInterval(() => { for (const c of sockets) if (!c.closed) c.socket.write(frame(9)); }, 25000).unref();
server.listen(PORT, '0.0.0.0', () => console.log(`BUSINESS WORLD Multiplayer läuft auf http://localhost:${PORT} (WebSocket /ws)`));
process.on('SIGINT', () => { saveWorlds(); for (const c of sockets) c.socket.end(); server.close(() => process.exit(0)); });
process.on('SIGTERM', () => { saveWorlds(); server.close(() => process.exit(0)); });
