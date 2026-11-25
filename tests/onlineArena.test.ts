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

describe('Online Arena WebRTC P2P protocol & lobby', () => {
  it('encodes and decodes deterministic input, ping, pong and start packets', () => {
    const packets: NetPacket[] = [
      { type: 'input', tick: 120, playerIndex: 1, input: { ...NO_INPUT, throttle: 1, fire: true } },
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

  it('initializes OnlineArenaPeer cleanly in headless/Node environments', () => {
    const peer = new OnlineArenaPeer();
    expect(peer.role).toBe('idle');
    expect(peer.connected).toBe(false);
    peer.close();
  });
});
