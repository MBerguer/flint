import { describe, expect, it } from 'vitest';
import {
  decodeNetPacket,
  decodeSignalCode,
  encodeNetPacket,
  encodeSignalCode,
  OnlineArenaPeer,
  type NetPacket,
} from '../src/net/onlineLobby';
import { NO_INPUT } from '../src/sim/types';

describe('Online Arena WebRTC P2P protocol, multi-peer input sync & spectator mode', () => {
  it('encodes and decodes deterministic input, assign, ping, pong and start packets', () => {
    const packets: NetPacket[] = [
      { type: 'input', tick: 120, playerIndex: 2, input: { ...NO_INPUT, throttle: 1, fire: true } },
      { type: 'assign', playerIndex: 3 },
      { type: 'ping', ts: 12345 },
      { type: 'pong', ts: 12345 },
      { type: 'start', planet: 'inferno', carCount: 6 },
    ];
    for (const pkt of packets) {
      const encoded = encodeNetPacket(pkt);
      const decoded = decodeNetPacket(encoded);
      expect(decoded).toEqual(pkt);
    }
    expect(decodeNetPacket('not-json')).toBeNull();
    expect(decodeNetPacket('{"type":"unknown"}')).toBeNull();
  });

  it('encodes and decodes FR27 room offer/answer signaling codes cleanly', () => {
    const offer = { type: 'offer', sdp: 'v=0\r\no=- 123 2 IN IP4 127.0.0.1\r\n' };
    const code = encodeSignalCode(offer);
    expect(code.startsWith('FR27-')).toBe(true);
    expect(decodeSignalCode(code)).toEqual(offer);
    expect(decodeSignalCode('FR27-invalid!!!')).toBeNull();
  });

  it('buffers remote inputs for multiple peers, assigns guest slots, and cycles spectator targets', () => {
    const peer = new OnlineArenaPeer();
    peer.role = 'guest';
    peer.handleIncomingPacket({ type: 'assign', playerIndex: 3 });
    expect(peer.localPlayerIndex).toBe(3);

    const p2Input = { ...NO_INPUT, throttle: 1, steer: -0.5, fire: true };
    const p4Input = { ...NO_INPUT, throttle: 0.8, boost: true };
    peer.handleIncomingPacket({ type: 'input', tick: 10, playerIndex: 2, input: p2Input });
    peer.handleIncomingPacket({ type: 'input', tick: 10, playerIndex: 4, input: p4Input });
    expect(peer.getRemoteInput(2)).toEqual(p2Input);
    expect(peer.getRemoteInput(4)).toEqual(p4Input);
    expect(peer.getRemoteInput(5)).toBeNull();

    // Detaching UI listeners preserves session state
    peer.setListeners({});
    expect(peer.getRemoteInput(2)).toEqual(p2Input);

    // Spectator target cycling wraps cleanly across 6 cars
    peer.role = 'spectator';
    expect(peer.isSpectator()).toBe(true);
    expect(peer.cycleSpectatorTarget(6)).toBe(1);
    expect(peer.cycleSpectatorTarget(6)).toBe(2);
    peer.close();
  });
});
