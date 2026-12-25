// src/net/onlineLobby.ts - Persistent multi-peer WebRTC DataChannel session (2-6P + Spectator)

import type { InputState } from '../sim/types';
import {
  decodeNetPacket,
  decodeSignalCode,
  encodeNetPacket,
  encodeSignalCode,
  ICE_CONFIG,
  waitForIceGathering,
  type ArenaRole,
  type LobbyMember,
  type NetCarSnapshot,
  type NetPacket,
  type NetRaceResult,
} from './onlineProtocol';

export {
  decodeNetPacket,
  decodeSignalCode,
  encodeNetPacket,
  encodeSignalCode,
  type ArenaRole,
  type LobbyMember,
  type NetCarSnapshot,
  type NetPacket,
  type NetRaceResult,
};

export interface OnlineLobbyListeners {
  onStatus?: (status: string) => void;
  onPing?: (rttMs: number, peerCount: number) => void;
  onPacket?: (pkt: NetPacket) => void;
  onLobbyChange?: (members: LobbyMember[], planet: string) => void;
}

interface PeerSlot {
  slotIndex: number;
  peerId?: string;
  name: string;
  ready: boolean;
  spectator: boolean;
  pc: RTCPeerConnection;
  dc: RTCDataChannel | null;
  open: boolean;
}

/** Persistent WebRTC DataChannel mesh (Host supports up to 5 remote peers = 6 players; Guest/Spectator connects to Host). */
export class OnlineArenaPeer {
  private peers = new Map<number, PeerSlot>();
  private pendingHostSlot: PeerSlot | null = null;
  private pendingByPeer = new Map<string, PeerSlot>();
  private remoteInputs = new Map<number, InputState>();
  private remoteStates = new Map<number, NetCarSnapshot>();
  private pendingFinish: NetRaceResult[] | null = null;
  private pingTimer: number | null = null;
  private listeners: OnlineLobbyListeners = {};
  private lobbyMembers: LobbyMember[] = [];
  public role: ArenaRole = 'idle';
  public localPlayerIndex = 0;
  public localName = 'PILOTO';
  public localReady = false;
  public lobbyPlanet = 'chem6';
  public spectatorTarget = 0;
  public pingMs = 0;

  constructor(listeners: OnlineLobbyListeners = {}) {
    this.listeners = listeners;
  }

  public setListeners(listeners: OnlineLobbyListeners): void { this.listeners = listeners; }
  public get connected(): boolean { return this.getConnectedPeerCount() > 0; }
  public isSpectator(): boolean { return this.role === 'spectator'; }
  public getRemoteInput(carIndex: number): InputState | null { return this.remoteInputs.get(carIndex) ?? null; }
  public getRemoteStates(): Map<number, NetCarSnapshot> { return this.remoteStates; }
  public clearRaceSyncState(): void { this.remoteInputs.clear(); this.remoteStates.clear(); this.pendingFinish = null; }
  public sendCarStates(cars: NetCarSnapshot[]): void { if (this.connected && cars.length > 0) this.broadcast({ type: 'state', cars }); }
  public sendRaceFinish(results: NetRaceResult[]): void { if (this.connected) this.broadcast({ type: 'finish', results }); }
  public consumePendingFinish(): NetRaceResult[] | null { const f = this.pendingFinish; this.pendingFinish = null; return f; }

  public getConnectedPeerCount(): number {
    let n = 0;
    for (const p of this.peers.values()) if (p.open) n++;
    return n;
  }

  public startHostSession(hostName: string, planet: string): void {
    this.close();
    this.role = 'host';
    this.localPlayerIndex = 0;
    this.localName = hostName.trim() || 'HOST';
    this.localReady = true;
    this.lobbyPlanet = planet;
    this.syncHostLobby();
  }

  public setLobbyPlanet(planet: string): void {
    this.lobbyPlanet = planet;
    if (this.role === 'host') this.syncHostLobby();
  }

  public setLocalReady(ready: boolean): void {
    this.localReady = ready;
    if (this.role === 'host') {
      this.syncHostLobby();
    } else if (this.role === 'guest' || this.role === 'spectator') {
      this.send({ type: 'ready', playerIndex: this.localPlayerIndex, ready, name: this.localName, spectator: this.role === 'spectator' });
    }
  }

  public getLobbyMembers(): LobbyMember[] {
    if (this.role === 'host') return this.buildHostLobbyMembers();
    return this.lobbyMembers;
  }

  private buildHostLobbyMembers(): LobbyMember[] {
    const members: LobbyMember[] = [{ slotIndex: 0, name: this.localName, ready: this.localReady, isHost: true, spectator: false }];
    const sorted = Array.from(this.peers.values()).filter((p) => p.open).sort((a, b) => a.slotIndex - b.slotIndex);
    for (const p of sorted) {
      members.push({ slotIndex: p.slotIndex, name: p.name, ready: p.ready, isHost: false, spectator: p.spectator });
    }
    return members;
  }

  private syncHostLobby(): void {
    if (this.role !== 'host') return;
    const members = this.buildHostLobbyMembers();
    this.lobbyMembers = members;
    this.broadcast({ type: 'lobby', planet: this.lobbyPlanet, members });
    this.listeners.onLobbyChange?.(members, this.lobbyPlanet);
  }

  public cycleSpectatorTarget(carCount: number): number {
    this.spectatorTarget = (this.spectatorTarget + 1) % Math.max(1, carCount);
    return this.spectatorTarget;
  }

  public getHumanSlots(): Set<number> {
    const slots = new Set<number>();
    if (!this.connected) return slots;
    if (!this.isSpectator() && this.localPlayerIndex >= 0) slots.add(this.localPlayerIndex);
    if (this.role === 'host') {
      for (const p of this.peers.values()) if (p.open && !p.spectator) slots.add(p.slotIndex);
    } else {
      slots.add(0);
      for (const m of this.lobbyMembers) if (!m.spectator && m.slotIndex >= 0) slots.add(m.slotIndex);
    }
    return slots;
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
      if (this.role === 'guest') {
        this.localPlayerIndex = pkt.playerIndex;
        this.send({ type: 'ready', playerIndex: this.localPlayerIndex, ready: this.localReady, name: this.localName, spectator: false });
      } else if (this.role === 'spectator') {
        this.send({ type: 'ready', playerIndex: -1, ready: true, name: this.localName, spectator: true });
      }
    } else if (pkt.type === 'ready') {
      if (this.role === 'host' && fromSlot !== undefined) {
        const slot = this.peers.get(fromSlot);
        if (slot) {
          slot.ready = pkt.ready;
          if (pkt.name) slot.name = pkt.name;
          if (typeof pkt.spectator === 'boolean') slot.spectator = pkt.spectator;
          this.syncHostLobby();
        }
      }
    } else if (pkt.type === 'lobby') {
      this.lobbyPlanet = pkt.planet;
      this.lobbyMembers = pkt.members;
      this.listeners.onLobbyChange?.(pkt.members, pkt.planet);
    } else if (pkt.type === 'input') {
      this.remoteInputs.set(pkt.playerIndex, pkt.input);
      // Host relays peer inputs to all other connected peers in 3-6P rooms
      if (this.role === 'host') this.broadcast(pkt, fromSlot);
    } else if (pkt.type === 'state') {
      for (const c of pkt.cars) {
        if (c.i !== this.localPlayerIndex || this.isSpectator()) this.remoteStates.set(c.i, c);
      }
      if (this.role === 'host') this.broadcast(pkt, fromSlot);
    } else if (pkt.type === 'finish') {
      this.pendingFinish = pkt.results;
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
    const handleOpen = () => {
      if (slot.open) return;
      slot.open = true;
      this.ensurePingLoop();
      if (this.role === 'host') {
        this.sendToSlot(slot.slotIndex, { type: 'assign', playerIndex: slot.slotIndex });
        this.syncHostLobby();
      }
      this.listeners.onStatus?.(`CONECTADO — ${this.getConnectedPeerCount()} JUGADOR(ES) UNIDO(S)`);
      this.listeners.onPing?.(this.pingMs, this.getConnectedPeerCount());
    };
    channel.onopen = handleOpen;
    if (channel.readyState === 'open') handleOpen();
    channel.onclose = () => {
      slot.open = false;
      this.remoteInputs.delete(slot.slotIndex);
      if (this.role === 'host') {
        this.peers.delete(slot.slotIndex);
        this.syncHostLobby();
      }
      this.listeners.onStatus?.(`JUGADOR P${slot.slotIndex + 1} SALIÓ (${this.getConnectedPeerCount()} EN SALA)`);
      this.listeners.onPing?.(this.pingMs, this.getConnectedPeerCount());
    };
    channel.onmessage = (ev) => {
      if (typeof ev.data !== 'string') return;
      const pkt = decodeNetPacket(ev.data);
      if (pkt) this.handleIncomingPacket(pkt, slot.slotIndex);
    };
  }

  private nextFreeSlot(): number {
    const used = new Set<number>();
    for (const k of this.peers.keys()) used.add(k);
    for (const p of this.pendingByPeer.values()) used.add(p.slotIndex);
    if (this.pendingHostSlot) used.add(this.pendingHostSlot.slotIndex);
    for (let s = 1; s <= 5; s++) if (!used.has(s)) return s;
    return -1;
  }

  /** Host creates an Offer for the next available player slot (1..5, up to 6P total). */
  public async createHostOffer(): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    if (this.role !== 'host') {
      this.close();
      this.role = 'host';
      this.localPlayerIndex = 0;
    }
    const nextSlot = this.nextFreeSlot();
    if (nextSlot < 0) throw new Error('Room full (max 6 players)');

    const pc = new RTCPeerConnection(ICE_CONFIG);
    const slot: PeerSlot = { slotIndex: nextSlot, name: `P${nextSlot + 1}`, ready: false, spectator: false, pc, dc: null, open: false };
    this.pendingHostSlot = slot;
    this.attachChannel(slot, pc.createDataChannel('flint-racer-2027', { ordered: true }));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceGathering(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create offer');
    this.listeners.onStatus?.(`OFFER FOR P${nextSlot + 1} READY — SHARE CODE`);
    return encodeSignalCode({ type: local.type, sdp: local.sdp });
  }

  /** Host creates an automatic Offer for a specific discovered peerId (supports concurrent joins). */
  public async createHostOfferForPeer(peerId: string, name: string, spectator = false): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    if (this.role !== 'host') this.startHostSession(this.localName, this.lobbyPlanet);
    const existing = this.pendingByPeer.get(peerId);
    if (existing) {
      existing.dc?.close();
      existing.pc.close();
      this.pendingByPeer.delete(peerId);
    }
    const nextSlot = this.nextFreeSlot();
    if (nextSlot < 0) throw new Error('Sala llena (máximo 6 jugadores)');
    const pc = new RTCPeerConnection(ICE_CONFIG);
    const slot: PeerSlot = { slotIndex: nextSlot, peerId, name: name.trim() || `P${nextSlot + 1}`, ready: spectator, spectator, pc, dc: null, open: false };
    this.pendingByPeer.set(peerId, slot);
    this.attachChannel(slot, pc.createDataChannel('flint-racer-2027', { ordered: true }));
    const offer = await pc.createOffer();
    await pc.setLocalDescription(offer);
    await waitForIceGathering(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('No se pudo crear offer');
    return encodeSignalCode({ type: local.type, sdp: local.sdp });
  }

  /** Host completes automatic handshake for a specific peerId. */
  public async completeHostHandshakeForPeer(peerId: string, answerCode: string): Promise<void> {
    const slot = this.pendingByPeer.get(peerId);
    if (!slot) return;
    const parsed = decodeSignalCode(answerCode);
    if (!parsed || parsed.type !== 'answer') return;
    this.pendingByPeer.delete(peerId);
    this.peers.set(slot.slotIndex, slot);
    await slot.pc.setRemoteDescription(parsed);
  }

  /** Guest or Spectator joins a Host Offer and returns an Answer code. */
  public async joinWithOffer(offerCode: string, spectator = false, guestName?: string): Promise<string> {
    if (typeof RTCPeerConnection === 'undefined') throw new Error('WebRTC unavailable');
    const parsed = decodeSignalCode(offerCode);
    if (!parsed || parsed.type !== 'offer') throw new Error('Invalid Offer Code');
    const savedName = guestName?.trim() || this.localName;
    this.close();
    this.localName = savedName;
    this.localReady = spectator;
    this.role = spectator ? 'spectator' : 'guest';
    this.localPlayerIndex = spectator ? -1 : 1;
    const pc = new RTCPeerConnection(ICE_CONFIG);
    const slot: PeerSlot = { slotIndex: 0, name: 'HOST', ready: true, spectator: false, pc, dc: null, open: false };
    this.peers.set(0, slot);
    pc.ondatachannel = (ev) => this.attachChannel(slot, ev.channel);
    await pc.setRemoteDescription(parsed);
    const answer = await pc.createAnswer();
    await pc.setLocalDescription(answer);
    await waitForIceGathering(pc);
    const local = pc.localDescription;
    if (!local) throw new Error('Failed to create answer');
    this.listeners.onStatus?.('CONECTANDO CON EL HOST...');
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
    for (const slot of this.pendingByPeer.values()) {
      slot.dc?.close();
      slot.pc.close();
    }
    this.pendingByPeer.clear();
    for (const slot of this.peers.values()) {
      slot.dc?.close();
      slot.pc.close();
    }
    this.peers.clear();
    this.remoteInputs.clear();
    this.remoteStates.clear();
    this.pendingFinish = null;
    this.lobbyMembers = [];
    this.role = 'idle';
    this.localPlayerIndex = 0;
    this.localReady = false;
  }
}
