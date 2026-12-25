// src/net/roomDiscovery.ts - Automatic LAN (HTTP :5174) + Localhost (BroadcastChannel) room discovery & WebRTC signaling

export interface DiscoveredRoom {
  roomId: string;
  hostName: string;
  planet: string;
  playerCount: number;
  maxPlayers: number;
  readyCount: number;
  status: 'waiting' | 'racing';
  updatedAt: number;
}

export interface SignalEnvelope {
  roomId: string;
  to: string;
  from: string;
  kind: 'join-req' | 'offer' | 'answer' | 'leave';
  payload: unknown;
}

export type DiscoveryTransport = 'lan+local' | 'local';

interface DiscoveryCallbacks {
  onRooms: (rooms: DiscoveredRoom[]) => void;
  onSignal: (msg: SignalEnvelope) => void;
  onTransport?: (transport: DiscoveryTransport) => void;
}

const CHANNEL_NAME = 'flint-racer-lobby-v1';
const ROOM_TTL_MS = 12_000;

function lanBaseUrl(): string | null {
  if (typeof window === 'undefined') return null;
  const host = window.location.hostname;
  if (!host) return null;
  const proto = window.location.protocol === 'https:' ? 'https:' : 'http:';
  return `${proto}//${host}:5174/api`;
}

export function generateShortId(len = 4): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < len; i++) out += chars[Math.floor(Math.random() * chars.length)]!;
  return out;
}

/**
 * Dual-transport automatic discovery & signaling:
 * - BroadcastChannel: instant zero-server discovery between tabs on the same origin (localhost or LAN URL).
 * - LAN HTTP (:5174): automatic cross-device discovery on the same Wi-Fi/LAN when `scripts/lan-lobby.mjs` is running.
 */
export class RoomDiscoveryClient {
  public readonly peerId: string;
  private bc: BroadcastChannel | null = null;
  private localRooms = new Map<string, DiscoveredRoom>();
  private lanRooms = new Map<string, DiscoveredRoom>();
  private lanAvailable = false;
  private activeRoomId: string | null = null;
  private signalTargetId: string;
  private hostedRoom: DiscoveredRoom | null = null;
  private pollTimer: number | null = null;
  private heartbeatTimer: number | null = null;
  private callbacks: DiscoveryCallbacks;
  private disposed = false;

  constructor(callbacks: DiscoveryCallbacks) {
    this.callbacks = callbacks;
    this.peerId = `P-${generateShortId(6)}`;
    this.signalTargetId = this.peerId;
    this.initBroadcastChannel();
    void this.probeLanAndStart();
  }

  private initBroadcastChannel(): void {
    if (typeof BroadcastChannel === 'undefined') return;
    try {
      this.bc = new BroadcastChannel(CHANNEL_NAME);
      this.bc.onmessage = (ev) => {
        const msg = ev.data as { type?: string; room?: DiscoveredRoom; roomId?: string; signal?: SignalEnvelope };
        if (!msg || typeof msg.type !== 'string') return;
        if (msg.type === 'room-announce' && msg.room) {
          this.localRooms.set(msg.room.roomId, { ...msg.room, updatedAt: Date.now() });
          this.emitMergedRooms();
        } else if (msg.type === 'room-close' && msg.roomId) {
          this.localRooms.delete(msg.roomId);
          this.emitMergedRooms();
        } else if (msg.type === 'room-query' && this.hostedRoom) {
          this.bc?.postMessage({ type: 'room-announce', room: this.hostedRoom });
        } else if (msg.type === 'signal' && msg.signal) {
          if (msg.signal.roomId === this.activeRoomId && msg.signal.to === this.signalTargetId) {
            this.callbacks.onSignal(msg.signal);
          }
        }
      };
      this.bc.postMessage({ type: 'room-query' });
    } catch {
      this.bc = null;
    }
  }

  private async probeLanAndStart(): Promise<void> {
    const base = lanBaseUrl();
    if (base) {
      try {
        const ctrl = new AbortController();
        const t = window.setTimeout(() => ctrl.abort(), 900);
        const res = await fetch(`${base}/health`, { signal: ctrl.signal });
        window.clearTimeout(t);
        if (res.ok) this.lanAvailable = true;
      } catch {
        this.lanAvailable = false;
      }
    }
    if (this.disposed) return;
    this.callbacks.onTransport?.(this.lanAvailable ? 'lan+local' : 'local');
    this.pollTimer = window.setInterval(() => {
      this.pruneLocalRooms();
      if (this.lanAvailable) void this.pollLan();
    }, 900);
    if (this.lanAvailable) void this.pollLan();
  }

  private pruneLocalRooms(): void {
    const now = Date.now();
    let changed = false;
    for (const [id, r] of this.localRooms) {
      if (now - r.updatedAt > ROOM_TTL_MS) {
        this.localRooms.delete(id);
        changed = true;
      }
    }
    if (changed) this.emitMergedRooms();
  }

  private async pollLan(): Promise<void> {
    const base = lanBaseUrl();
    if (!base || this.disposed) return;
    try {
      const res = await fetch(`${base}/rooms`);
      if (res.ok) {
        const data = (await res.json()) as { rooms?: DiscoveredRoom[] };
        this.lanRooms.clear();
        for (const r of data.rooms ?? []) this.lanRooms.set(r.roomId, r);
        this.emitMergedRooms();
      }
      if (this.activeRoomId) {
        const sRes = await fetch(
          `${base}/rooms/${encodeURIComponent(this.activeRoomId)}/signals?for=${encodeURIComponent(this.signalTargetId)}`,
        );
        if (sRes.ok) {
          const sData = (await sRes.json()) as { messages?: Array<Omit<SignalEnvelope, 'roomId'>> };
          for (const m of sData.messages ?? []) {
            this.callbacks.onSignal({ ...m, roomId: this.activeRoomId } as SignalEnvelope);
          }
        }
      }
    } catch {
      // Keep running silently if transient LAN glitch
    }
  }

  private emitMergedRooms(): void {
    const merged = new Map<string, DiscoveredRoom>();
    for (const [id, r] of this.localRooms) merged.set(id, r);
    for (const [id, r] of this.lanRooms) merged.set(id, r);
    const list = Array.from(merged.values()).sort((a, b) => b.updatedAt - a.updatedAt);
    this.callbacks.onRooms(list);
  }

  public setActiveRoom(roomId: string | null, asHost: boolean): void {
    this.activeRoomId = roomId;
    this.signalTargetId = asHost ? 'host' : this.peerId;
  }

  public announceHostedRoom(room: DiscoveredRoom): void {
    this.hostedRoom = { ...room, updatedAt: Date.now() };
    this.setActiveRoom(room.roomId, true);
    this.pushRoomAnnouncement();
    if (this.heartbeatTimer === null && typeof window !== 'undefined') {
      this.heartbeatTimer = window.setInterval(() => this.pushRoomAnnouncement(), 3500);
    }
  }

  private pushRoomAnnouncement(): void {
    if (!this.hostedRoom || this.disposed) return;
    this.hostedRoom.updatedAt = Date.now();
    this.bc?.postMessage({ type: 'room-announce', room: this.hostedRoom });
    const base = lanBaseUrl();
    if (this.lanAvailable && base) {
      void fetch(`${base}/rooms`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(this.hostedRoom),
      }).catch(() => {});
    }
  }

  public closeHostedRoom(): void {
    if (this.heartbeatTimer !== null) {
      window.clearInterval(this.heartbeatTimer);
      this.heartbeatTimer = null;
    }
    const id = this.hostedRoom?.roomId;
    this.hostedRoom = null;
    this.setActiveRoom(null, false);
    if (!id) return;
    this.bc?.postMessage({ type: 'room-close', roomId: id });
    const base = lanBaseUrl();
    if (this.lanAvailable && base) {
      void fetch(`${base}/rooms/${encodeURIComponent(id)}`, { method: 'DELETE' }).catch(() => {});
    }
  }

  public sendSignal(msg: SignalEnvelope): void {
    this.bc?.postMessage({ type: 'signal', signal: msg });
    const base = lanBaseUrl();
    if (this.lanAvailable && base) {
      void fetch(`${base}/rooms/${encodeURIComponent(msg.roomId)}/signals`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ to: msg.to, from: msg.from, kind: msg.kind, payload: msg.payload }),
      }).catch(() => {});
    }
  }

  public dispose(): void {
    this.disposed = true;
    this.closeHostedRoom();
    if (this.pollTimer !== null) {
      window.clearInterval(this.pollTimer);
      this.pollTimer = null;
    }
    this.bc?.close();
    this.bc = null;
  }
}
