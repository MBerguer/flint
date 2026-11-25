// src/net/onlineLobby.ts - Serverless WebRTC P2P DataChannel lobby & deterministic input packet framing

import type { InputState } from '../sim/types';

export type ArenaRole = 'idle' | 'host' | 'guest' | 'spectator';

export type NetPacket =
  | { type: 'input'; tick: number; playerIndex: number; input: InputState }
  | { type: 'ping'; ts: number }
  | { type: 'pong'; ts: number }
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
  onPing?: (rttMs: number) => void;
  onPacket?: (pkt: NetPacket) => void;
}

const ICE_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

/** Serverless WebRTC DataChannel peer manager supporting 2-6P input sync & Spectator mode. */
export class OnlineArenaPeer {
  private pc: RTCPeerConnection | null = null;
  private dc: RTCDataChannel | null = null;
  private pingTimer: number | null = null;
  public role: ArenaRole = 'idle';
  public connected = false;
  public pingMs = 0;

  constructor(private readonly listeners: OnlineLobbyListeners = {}) {}

  private setupChannel(channel: RTCDataChannel): void {
    this.dc = channel;
    channel.onopen = () => {
      this.connected = true;
      this.listeners.onStatus?.('CONNECTED (P2P DATA CHANNEL LIVE)');
      if (typeof window !== 'undefined') {
        this.pingTimer = window.setInterval(() => {
          this.send({ type: 'ping', ts: performance.now() });
        }, 2000);
      }
    };
    channel.onclose = () => {
      this.connected = false;
      this.listeners.onStatus?.('DISCONNECTED');
      if (this.pingTimer !== null) {
        window.clearInterval(this.pingTimer);
        this.pingTimer = null;
      }
    };
    channel.onmessage = (ev) => {
      if (typeof ev.data !== 'string') return;
      const pkt = decodeNetPacket(ev.data);
      if (!pkt) return;
      if (pkt.type === 'ping') {
        this.send({ type: 'pong', ts: pkt.ts });
      } else if (pkt.type === 'pong') {
        this.pingMs = Math.max(1, Math.round(performance.now() - pkt.ts));
        this.listeners.onPing?.(this.pingMs);
      } else {
        this.listeners.onPacket?.(pkt);
      }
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

  public async createHostOffer(): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    this.close();
    this.role = 'host';
    const pc = new RTCPeerConnection(ICE_CONFIG);
    this.pc = pc;
    this.setupChannel(pc.createDataChannel('flint-racer-2027', { ordered: true }));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await this.waitForIce(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create offer');
    this.listeners.onStatus?.('OFFER READY — SHARE CODE WITH PEER');
    return encodeSignalCode({ type: local.type, sdp: local.sdp });
  }

  public async joinWithOffer(offerCode: string, spectator = false): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    const parsed = decodeSignalCode(offerCode);
    if (!parsed || parsed.type !== 'offer') throw new Error('Invalid Offer Code');
    this.close();
    this.role = spectator ? 'spectator' : 'guest';
    const pc = new RTCPeerConnection(ICE_CONFIG);
    this.pc = pc;
    pc.ondatachannel = (ev) => this.setupChannel(ev.channel);
    await pc.setRemoteDescription(parsed);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await this.waitForIce(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create answer');
    this.listeners.onStatus?.('ANSWER READY — SEND BACK TO HOST');
    return encodeSignalCode({ type: local.type, sdp: local.sdp });
  }

  public async completeHostHandshake(answerCode: string): Promise<void> {
    if (!this.pc) throw new Error('Create a host offer first');
    const parsed = decodeSignalCode(answerCode);
    if (!parsed || parsed.type !== 'answer') throw new Error('Invalid Answer Code');
    await this.pc.setRemoteDescription(parsed);
    this.listeners.onStatus?.('HANDSHAKE ACCEPTED — LINKING P2P...');
  }

  public send(pkt: NetPacket): void {
    if (this.dc && this.dc.readyState === 'open') {
      this.dc.send(encodeNetPacket(pkt));
    }
  }

  public close(): void {
    if (this.pingTimer !== null) {
      window.clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    this.dc?.close();
    this.pc?.close();
    this.dc = null;
    this.pc = null;
    this.connected = false;
    this.role = 'idle';
  }
}
