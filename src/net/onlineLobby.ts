// src/net/onlineLobby.ts - Persistent multi-peer WebRTC DataChannel session (2-6P + Spectator)

import type { InputState } from '../sim/types';

export type ArenaRole = 'idle' | 'host' | 'guest' | 'spectator';

export type NetPacket =
  | { type: 'input'; tick: number; playerIndex: number; input: InputState }
  | { type: 'ping'; ts: number }
  | { type: 'pong'; ts: number }
  | { type: 'assign'; playerIndex: number }
  | { type: 'start'; planet: string; carCount: 4 | 6 };

export function encodeNetPacket(pkt: NetPacket): string {
  return JSON.stringify(pkt);
}

export function decodeNetPacket(raw: string): NetPacket | null {
  try {
    const parsed = JSON.parse(raw) as Partial<NetPacket>;
    if (!parsed || typeof parsed.type !== 'string') return null;
    if (parsed.type === 'ping' || parsed.type === 'pong') {
      if (typeof parsed.ts === 'number') return parsed as NetPacket;
    } else if (parsed.type === 'assign') {
      if (typeof parsed.playerIndex === 'number') return parsed as NetPacket;
    } else if (parsed.type === 'start') {
      if (typeof parsed.planet === 'string' && (parsed.carCount === 4 || parsed.carCount === 6)) {
        return parsed as NetPacket;
      }
    } else if (parsed.type === 'input') {
      if (typeof parsed.tick === 'number' && typeof parsed.playerIndex === 'number' && parsed.input) {
        return parsed as NetPacket;
      }
    }
    return null;
  } catch {
    return null;
  }
}

export function encodeSignalCode(desc: { type: string; sdp: string }): string {
  const json = JSON.stringify(desc);
  if (typeof btoa === 'function') {
    return `FR27-${btoa(unescape(encodeURIComponent(json)))}`;
  }
  return `FR27-${Buffer.from(json, 'utf8').toString('base64')}`;
}

export function decodeSignalCode(code: string): { type: RTCSdpType; sdp: string } | null {
  try {
    const clean = code.trim().replace(/^FR27-/, '');
    const json = typeof atob === 'function'
      ? decodeURIComponent(escape(atob(clean)))
      : Buffer.from(clean, 'base64').toString('utf8');
    const parsed = JSON.parse(json) as { type?: string; sdp?: string };
    if ((parsed.type === 'offer' || parsed.type === 'answer') && typeof parsed.sdp === 'string') {
      return { type: parsed.type, sdp: parsed.sdp };
    }
    return null;
  } catch {
    return null;
  }
}

export interface OnlineLobbyListeners {
  onStatus?: (status: string) => void;
  onPing?: (rttMs: number, peerCount: number) => void;
  onPacket?: (pkt: NetPacket) => void;
}

interface PeerSlot {
  slotIndex: number;
  pc: RTCPeerConnection;
  dc: RTCDataChannel | null;
  open: boolean;
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

/** Persistent WebRTC DataChannel mesh (Host supports up to 5 remote peers = 6 players; Guest/Spectator connects to Host). */
export class OnlineArenaPeer {
  private peers = new Map<number, PeerSlot>();
  private pendingHostSlot: PeerSlot | null = null;
  private remoteInputs = new Map<number, InputState>();
  private pingTimer: number | null = null;
  private listeners: OnlineLobbyListeners = {};
  public role: ArenaRole = 'idle';
  public localPlayerIndex = 0;
  public spectatorTarget = 0;
  public pingMs = 0;

  constructor(listeners: OnlineLobbyListeners = {}) {
    this.listeners = listeners;
  }

  public setListeners(listeners: OnlineLobbyListeners): void {
    this.listeners = listeners;
  }

  public get connected(): boolean {
    return this.getConnectedPeerCount() > 0;
  }

  public getConnectedPeerCount(): number {
    let n = 0;
    for (const p of this.peers.values()) if (p.open) n++;
    return n;
  }

  public isSpectator(): boolean {
    return this.role === 'spectator';
  }

  public cycleSpectatorTarget(carCount: number): number {
    const count = Math.max(1, carCount);
    this.spectatorTarget = (this.spectatorTarget + 1) % count;
    return this.spectatorTarget;
  }

  public getRemoteInput(carIndex: number): InputState | null {
    return this.remoteInputs.get(carIndex) ?? null;
  }

  public sendLocalInput(tick: number, input: InputState): void {
    if (!this.connected || this.isSpectator()) return;
    this.broadcast({ type: 'input', tick, playerIndex: this.localPlayerIndex, input });
  }

  /** Processes an incoming packet (also exposed for deterministic unit testing). */
  public handleIncomingPacket(pkt: NetPacket, fromSlot?: number): void {
    if (pkt.type === 'ping') {
      this.sendToSlot(fromSlot, { type: 'pong', ts: pkt.ts });
    } else if (pkt.type === 'pong') {
      this.pingMs = Math.max(1, Math.round(performance.now() - pkt.ts));
      this.listeners.onPing?.(this.pingMs, this.getConnectedPeerCount());
    } else if (pkt.type === 'assign') {
      if (this.role === 'guest') this.localPlayerIndex = pkt.playerIndex;
    } else if (pkt.type === 'input') {
      this.remoteInputs.set(pkt.playerIndex, pkt.input);
      // Host relays peer inputs to all other connected peers in 3-6P rooms
      if (this.role === 'host') this.broadcast(pkt, fromSlot);
    } else {
      this.listeners.onPacket?.(pkt);
    }
  }

  private ensurePingLoop(): void {
    if (this.pingTimer !== null || typeof window === 'undefined') return;
    this.pingTimer = window.setInterval(() => {
      if (this.connected) this.broadcast({ type: 'ping', ts: performance.now() });
    }, 2000);
  }

  private attachChannel(slot: PeerSlot, channel: RTCDataChannel): void {
    slot.dc = channel;
    channel.onopen = () => {
      slot.open = true;
      this.ensurePingLoop();
      if (this.role === 'host') {
        this.sendToSlot(slot.slotIndex, { type: 'assign', playerIndex: slot.slotIndex });
      }
      this.listeners.onStatus?.(`CONNECTED — ${this.getConnectedPeerCount()} PEER(S) LIVE`);
      this.listeners.onPing?.(this.pingMs, this.getConnectedPeerCount());
    };
    channel.onclose = () => {
      slot.open = false;
      this.remoteInputs.delete(slot.slotIndex);
      this.listeners.onStatus?.(`PEER ${slot.slotIndex} LEFT (${this.getConnectedPeerCount()} LIVE)`);
    };
    channel.onmessage = (ev) => {
      if (typeof ev.data !== 'string') return;
      const pkt = decodeNetPacket(ev.data);
      if (pkt) this.handleIncomingPacket(pkt, slot.slotIndex);
    };
  }

  private waitForIce(pc: RTCPeerConnection): Promise<void> {
    if (pc.iceGatheringState === 'complete') return Promise.resolve();
    return new Promise((resolve) => {
      const done = () => {
        if (pc.iceGatheringState === 'complete') {
          pc.removeEventListener('icegatheringstatechange', done);
          resolve();
        }
      };
      pc.addEventListener('icegatheringstatechange', done);
      setTimeout(resolve, 1800);
    });
  }

  /** Host creates an Offer for the next available player slot (1..5, up to 6P total). */
  public async createHostOffer(): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    if (this.role !== 'host') {
      this.close();
      this.role = 'host';
      this.localPlayerIndex = 0;
    }
    let nextSlot = 1;
    while (this.peers.has(nextSlot) && nextSlot <= 5) nextSlot++;
    if (nextSlot > 5) throw new Error('Room full (max 6 players)');

    const pc = new RTCPeerConnection(ICE_CONFIG);
    const slot: PeerSlot = { slotIndex: nextSlot, pc, dc: null, open: false };
    this.pendingHostSlot = slot;
    this.attachChannel(slot, pc.createDataChannel('flint-racer-2027', { ordered: true }));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await this.waitForIce(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create offer');
    this.listeners.onStatus?.(`OFFER FOR P${nextSlot + 1} READY — SHARE CODE`);
    return encodeSignalCode({ type: local.type, sdp: local.sdp });
  }

  /** Guest or Spectator joins a Host Offer and returns an Answer code. */
  public async joinWithOffer(offerCode: string, spectator = false): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    const parsed = decodeSignalCode(offerCode);
    if (!parsed || parsed.type !== 'offer') throw new Error('Invalid Offer Code');
    this.close();
    this.role = spectator ? 'spectator' : 'guest';
    this.localPlayerIndex = spectator ? -1 : 1;
    const pc = new RTCPeerConnection(ICE_CONFIG);
    const slot: PeerSlot = { slotIndex: 0, pc, dc: null, open: false };
    this.peers.set(0, slot);
    pc.ondatachannel = (ev) => this.attachChannel(slot, ev.channel);
    await pc.setRemoteDescription(parsed);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await this.waitForIce(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create answer');
    this.listeners.onStatus?.('ANSWER READY — SEND BACK TO HOST');
    return encodeSignalCode({ type: local.type, sdp: local.sdp });
  }

  /** Host accepts a Guest Answer code and commits the peer slot into the active mesh. */
  public async completeHostHandshake(answerCode: string): Promise<void> {
    if (!this.pendingHostSlot) throw new Error('Create a host offer first');
    const parsed = decodeSignalCode(answerCode);
    if (!parsed || parsed.type !== 'answer') throw new Error('Invalid Answer Code');
    const slot = this.pendingHostSlot;
    this.pendingHostSlot = null;
    this.peers.set(slot.slotIndex, slot);
    await slot.pc.setRemoteDescription(parsed);
    this.listeners.onStatus?.(`LINKING P${slot.slotIndex + 1}...`);
  }

  private sendToSlot(slotIndex: number | undefined, pkt: NetPacket): void {
    if (slotIndex === undefined) return;
    const slot = this.peers.get(slotIndex);
    if (slot?.dc && slot.dc.readyState === 'open') slot.dc.send(encodeNetPacket(pkt));
  }

  public broadcast(pkt: NetPacket, excludeSlot?: number): void {
    const raw = encodeNetPacket(pkt);
    for (const [idx, slot] of this.peers) {
      if (idx === excludeSlot) continue;
      if (slot.dc && slot.dc.readyState === 'open') slot.dc.send(raw);
    }
  }

  public send(pkt: NetPacket): void {
    this.broadcast(pkt);
  }

  public close(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.pendingHostSlot?.dc?.close();
    this.pendingHostSlot?.pc.close();
    this.pendingHostSlot = null;
    for (const slot of this.peers.values()) {
      slot.dc?.close();
      slot.pc.close();
    }
    this.peers.clear();
    this.remoteInputs.clear();
    this.role = 'idle';
    this.localPlayerIndex = 0;
  }
}
