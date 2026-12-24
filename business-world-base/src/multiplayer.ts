/** WebSocket transport for the Business World room server. */
export type MultiplayerStatus = 'offline' | 'connecting' | 'connected' | 'reconnecting' | 'error';
export type MultiplayerMessage = { type: string; [key: string]: unknown };
export type MultiplayerCallbacks = { onStatus?: (status: MultiplayerStatus, detail?: string) => void; onMessage?: (message: MultiplayerMessage) => void; onError?: (error: string) => void };
export class MultiplayerClient {
  private socket: WebSocket | null = null; private intentionalClose = false; private retryTimer: ReturnType<typeof setTimeout> | null = null; private retryCount = 0;
  private lastRoom: { code: string; playerName: string } | null = null; private status: MultiplayerStatus = 'offline'; private callbacks: MultiplayerCallbacks; private heartbeat: ReturnType<typeof setInterval> | null = null;
  constructor(callbacks: MultiplayerCallbacks = {}) { this.callbacks = callbacks; }
  get connectionStatus(): MultiplayerStatus { return this.status; }
  connect(endpoint: string, roomCode: string, playerName: string): void {
    const local = /^ws:\/\/(?:localhost|127\.0\.0\.1|10(?:\.\d{1,3}){3}|192\.168(?:\.\d{1,3}){2}|172\.(?:1[6-9]|2\d|3[01])(?:\.\d{1,3}){2})(:\d+)?\//i.test(endpoint);
    if (!/^wss:\/\//i.test(endpoint) && !local) throw new Error('Online-Multiplayer benötigt wss://; lokal ist ws://localhost erlaubt.');
    if (!roomCode.trim() || !playerName.trim()) throw new Error('Raumcode und Spielername werden benötigt.');
    this.intentionalClose = false; this.lastRoom = { code: roomCode.trim().toUpperCase(), playerName: playerName.trim() }; this.open(endpoint);
  }
  private setStatus(status: MultiplayerStatus, detail?: string) { this.status = status; this.callbacks.onStatus?.(status, detail); }
  private open(endpoint: string) {
    if (!this.lastRoom || this.intentionalClose) return; this.setStatus(this.retryCount ? 'reconnecting' : 'connecting');
    try { const socket = new WebSocket(endpoint); this.socket = socket;
      socket.addEventListener('open', () => { if (socket !== this.socket) return; this.retryCount = 0; this.setStatus('connected'); this.send({ type: 'session.join', protocol: 1, roomCode: this.lastRoom!.code, playerName: this.lastRoom!.playerName }); this.heartbeat = setInterval(() => this.send({ type: 'ping', at: Date.now() }), 15000); });
      socket.addEventListener('message', event => { if (socket !== this.socket || typeof event.data !== 'string' || event.data.length > 256000) return; try { const m = JSON.parse(event.data); if (m && typeof m.type === 'string') this.callbacks.onMessage?.(m); } catch { this.callbacks.onError?.('Ungültige Servernachricht.'); } });
      socket.addEventListener('error', () => { if (socket === this.socket) this.callbacks.onError?.('Multiplayer-Verbindung fehlgeschlagen.'); });
      socket.addEventListener('close', () => { if (socket !== this.socket) return; this.clearHeartbeat(); this.socket = null; if (this.intentionalClose) return this.setStatus('offline'); this.setStatus('reconnecting', 'Verbindung getrennt.'); this.schedule(endpoint); });
    } catch (e) { this.setStatus('error', e instanceof Error ? e.message : 'Verbindung fehlgeschlagen.'); this.schedule(endpoint); }
  }
  private schedule(endpoint: string) { if (this.intentionalClose || this.retryTimer) return; if (++this.retryCount > 8) return this.setStatus('error', 'Wiederverbindung nach 8 Versuchen abgebrochen.'); this.retryTimer = setTimeout(() => { this.retryTimer = null; this.open(endpoint); }, Math.min(30000, 800 * 2 ** (this.retryCount - 1))); }
  send(message: MultiplayerMessage): boolean { if (!this.socket || this.socket.readyState !== WebSocket.OPEN) return false; try { this.socket.send(JSON.stringify(message)); return true; } catch { return false; } }
  sendPosition(sequence: number, x: number, z: number, yaw: number, vehicle?: string | null) { if (![x,z,yaw].every(Number.isFinite)) return false; return this.send({ type: 'player.input', sequence, x, z, yaw, vehicle: vehicle || null }); }
  sendReady(ready: boolean) { return this.send({ type: 'player.ready', ready }); }
  sendChat(text: string) { return this.send({ type: 'chat.send', text }); }
  leave() { this.intentionalClose = true; if (this.retryTimer) clearTimeout(this.retryTimer); this.retryTimer = null; this.clearHeartbeat(); const s = this.socket; this.socket = null; if (s && s.readyState < WebSocket.CLOSING) s.close(1000, 'Player left'); this.setStatus('offline'); }
  private clearHeartbeat() { if (this.heartbeat) clearInterval(this.heartbeat); this.heartbeat = null; }
}
