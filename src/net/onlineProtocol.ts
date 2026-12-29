// src/net/onlineProtocol.ts - Packet & SDP signaling codecs for Online Arena WebRTC P2P

import type { InputState } from '../sim/types';

export type ArenaRole = 'idle' | 'host' | 'guest' | 'spectator';

export interface LobbyMember {
  slotIndex: number;
  name: string;
  ready: boolean;
  isHost: boolean;
  spectator: boolean;
}

export interface NetCarSnapshot {
  i: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  h: number;
  s: number;
  a: number;
  b: number;
  g: boolean;
  l: number;
  p: number;
  k: number;
}

export interface NetRaceResult {
  carIndex: number;
  place: number;
  points: number;
  prize: number;
}

export interface NetPlayerFinish {
  carIndex: number;
  finishRank: number;
  timeMs: number;
}

export type OnlineCarMode = 'dirtDevil' | 'marauder' | 'battleTrak' | 'airBlade' | 'havac' | 'freeMax';

const PLANET_ORDER = ['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno'] as const;
const PLANET_TRACK_COUNTS: Record<string, number> = { chem6: 4, drakonis: 5, bogmire: 6, newMojave: 7, nho: 7, inferno: 7 };

export function nextOnlineTrack(planet: string, trackNum: number): { planet: string; trackNum: number } {
  const count = PLANET_TRACK_COUNTS[planet] ?? 4;
  if (trackNum < count) return { planet, trackNum: trackNum + 1 };
  const idx = PLANET_ORDER.indexOf(planet as (typeof PLANET_ORDER)[number]);
  return { planet: PLANET_ORDER[(idx + 1) % PLANET_ORDER.length]!, trackNum: 1 };
}

export type NetPacket =
  | { type: 'input'; tick: number; playerIndex: number; input: InputState }
  | { type: 'state'; cars: NetCarSnapshot[] }
  | { type: 'player_finished'; carIndex: number; finishRank: number; timeMs: number }
  | { type: 'finish'; results: NetRaceResult[] }
  | { type: 'return_lobby' }
  | { type: 'room_closed' }
  | { type: 'ping'; ts: number }
  | { type: 'pong'; ts: number }
  | { type: 'assign'; playerIndex: number }
  | { type: 'ready'; playerIndex: number; ready: boolean; name?: string; spectator?: boolean }
  | { type: 'lobby'; planet: string; trackNum?: number; carMode?: OnlineCarMode; members: LobbyMember[] }
  | { type: 'start'; planet: string; raceNumber?: number; carMode?: OnlineCarMode; carCount: 4 | 6; raceSeq?: number };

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
    } else if (parsed.type === 'ready') {
      if (typeof parsed.playerIndex === 'number' && typeof parsed.ready === 'boolean') {
        return parsed as NetPacket;
      }
    } else if (parsed.type === 'lobby') {
      if (typeof parsed.planet === 'string' && Array.isArray(parsed.members)) {
        return parsed as NetPacket;
      }
    } else if (parsed.type === 'state') {
      if (Array.isArray(parsed.cars)) return parsed as NetPacket;
    } else if (parsed.type === 'finish') {
      if (Array.isArray(parsed.results)) return parsed as NetPacket;
    } else if (parsed.type === 'player_finished') {
      if (typeof parsed.carIndex === 'number' && typeof parsed.finishRank === 'number') return parsed as NetPacket;
    } else if (parsed.type === 'return_lobby' || parsed.type === 'room_closed') {
      return parsed as NetPacket;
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

export const ICE_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function waitForIceGathering(pc: RTCPeerConnection): Promise<void> {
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

export async function gatherOfferCode(pc: RTCPeerConnection): Promise<string> {
  const offer = await pc.createOffer();
  await pc.setLocalDescription(offer);
  await waitForIceGathering(pc);
  const local = pc.localDescription;
  if (!local) throw new Error('Failed to create offer');
  return encodeSignalCode({ type: local.type, sdp: local.sdp });
}

export async function gatherAnswerCode(pc: RTCPeerConnection, offer: { type: RTCSdpType; sdp: string }): Promise<string> {
  await pc.setRemoteDescription(offer);
  const answer = await pc.createAnswer();
  await pc.setLocalDescription(answer);
  await waitForIceGathering(pc);
  const local = pc.localDescription;
  if (!local) throw new Error('Failed to create answer');
  return encodeSignalCode({ type: local.type, sdp: local.sdp });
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
