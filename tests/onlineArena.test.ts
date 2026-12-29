import { describe, expect, it } from 'vitest';
import {
  decodeNetPacket,
  decodeSignalCode,
  encodeNetPacket,
  encodeSignalCode,
  OnlineArenaPeer,
  type NetPacket,
} from '../src/net/onlineLobby';
import { NO_INPUT, type InputState } from '../src/sim/types';
import { computeStateChecksum, LockstepBuffer, type ScheduledInput } from '../src/net/lockstep';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { createRace, createStartGrid, stepRace } from '../src/sim/race';
import { autopilotInput } from '../src/sim/ai';
import { SIM_DT } from '../src/core/loop';

describe('Online Arena WebRTC P2P protocol, multi-peer input sync & spectator mode', () => {
  it('encodes and decodes deterministic input, assign, ping, pong and start packets', () => {
    const packets: NetPacket[] = [
      { type: 'input', tick: 120, playerIndex: 2, input: { ...NO_INPUT, throttle: 1, fire: true } },
      { type: 'assign', playerIndex: 3 },
      { type: 'ready', playerIndex: 1, ready: true, name: 'AMIGO', spectator: false },
      {
        type: 'lobby',
        planet: 'drakonis',
        members: [
          { slotIndex: 0, name: 'HOST', ready: true, isHost: true, spectator: false },
          { slotIndex: 1, name: 'AMIGO', ready: true, isHost: false, spectator: false },
        ],
      },
      { type: 'ping', ts: 12345 },
      { type: 'pong', ts: 12345 },
      {
        type: 'state',
        cars: [{ i: 1, x: 10, y: 20, z: 14, vx: 5, vy: 2, vz: 0, h: 1.5, s: 0, a: 100, b: 0, g: true, l: 2, p: 45, k: 1 }],
      },
      {
        type: 'finish',
        results: [{ carIndex: 1, place: 1, points: 400, prize: 10000 }],
      },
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

    // Host auto-advances tracks after each race and wraps to the next planet
    peer.startHostSession('HOST', 'chem6', 3, 'dirtDevil');
    peer.advanceLobbyTrack();
    expect(peer.lobbyPlanet).toBe('chem6');
    expect(peer.lobbyTrackNum).toBe(4);
    peer.advanceLobbyTrack();
    expect(peer.lobbyPlanet).toBe('drakonis');
    expect(peer.lobbyTrackNum).toBe(1);
    peer.close();
  });

  it('keeps Host and Guest bit-for-bit identical over 180 ticks under 3-tick latency and out-of-order packets', () => {
    const track = buildTrackFromSpec(CHEM6_1);
    const hostCars = createStartGrid(track, 4);
    const guestCars = createStartGrid(track, 4);
    const hostRace = createRace();
    const guestRace = createRace();
    hostRace.phase = 'race';
    guestRace.phase = 'race';

    const DELAY = 3;
    const hostBuf = new LockstepBuffer(DELAY);
    const guestBuf = new LockstepBuffer(DELAY);
    hostBuf.registerPeer(0);
    hostBuf.registerPeer(1);
    guestBuf.registerPeer(0);
    guestBuf.registerPeer(1);

    // Queued packets in flight with artificial latency + deliberate out-of-order arrival swaps
    const toGuest: { deliverAt: number; pkt: ScheduledInput }[] = [];
    const toHost: { deliverAt: number; pkt: ScheduledInput }[] = [];

    let hostTick = 0;
    let guestTick = 0;
    const TARGET_TICKS = 180;

    for (let netFrame = 0; netFrame < 400 && (hostTick < TARGET_TICKS || guestTick < TARGET_TICKS); netFrame++) {
      // Host & Guest sample deterministic local inputs and send them into the delayed channel
      if (netFrame < TARGET_TICKS + DELAY) {
        const hIn: InputState = {
          ...NO_INPUT,
          throttle: 1,
          steer: Math.sin(netFrame * 0.08) * 0.5,
          boost: netFrame === 40,
        };
        const gIn: InputState = {
          ...NO_INPUT,
          throttle: 1,
          steer: Math.cos(netFrame * 0.07) * 0.5,
          fire: netFrame === 65,
        };
        const hSched = hostBuf.scheduleLocalInput(netFrame, 0, hIn);
        const gSched = guestBuf.scheduleLocalInput(netFrame, 1, gIn);
        // Deliberately deliver even/odd packets out of order (2-tick vs 3-tick jitter)
        toGuest.push({ deliverAt: netFrame + (netFrame % 2 === 0 ? 3 : 2), pkt: hSched });
        toHost.push({ deliverAt: netFrame + (netFrame % 2 === 0 ? 2 : 3), pkt: gSched });
      }

      // Deliver arrived packets (out of order!)
      for (let i = toGuest.length - 1; i >= 0; i--) {
        if (toGuest[i]!.deliverAt <= netFrame) {
          const { pkt } = toGuest.splice(i, 1)[0]!;
          guestBuf.receiveInput(pkt.targetTick, pkt.playerIndex, pkt.input);
        }
      }
      for (let i = toHost.length - 1; i >= 0; i--) {
        if (toHost[i]!.deliverAt <= netFrame) {
          const { pkt } = toHost.splice(i, 1)[0]!;
          hostBuf.receiveInput(pkt.targetTick, pkt.playerIndex, pkt.input);
        }
      }

      // Advance Host only when all active peers' inputs for hostTick are confirmed
      while (hostTick < TARGET_TICKS && hostBuf.isTickReady(hostTick)) {
        const inputs = hostBuf.consumeTickInputs(hostTick, hostCars.length, (slot) =>
          autopilotInput(hostCars[slot]!, track, hostCars, slot),
        );
        stepRace(hostCars, inputs, track, hostRace, SIM_DT);
        hostTick++;
      }

      // Advance Guest only when all active peers' inputs for guestTick are confirmed
      while (guestTick < TARGET_TICKS && guestBuf.isTickReady(guestTick)) {
        const inputs = guestBuf.consumeTickInputs(guestTick, guestCars.length, (slot) =>
          autopilotInput(guestCars[slot]!, track, guestCars, slot),
        );
        stepRace(guestCars, inputs, track, guestRace, SIM_DT);
        guestTick++;
      }
    }

    expect(hostTick).toBe(TARGET_TICKS);
    expect(guestTick).toBe(TARGET_TICKS);
    expect(computeStateChecksum(hostCars)).toBe(computeStateChecksum(guestCars));

    // Bit-for-bit equality across all 4 cars (position, velocity, heading, armor)
    for (let i = 0; i < hostCars.length; i++) {
      expect(hostCars[i]!.pos.x).toBe(guestCars[i]!.pos.x);
      expect(hostCars[i]!.pos.y).toBe(guestCars[i]!.pos.y);
      expect(hostCars[i]!.vel.x).toBe(guestCars[i]!.vel.x);
      expect(hostCars[i]!.vel.y).toBe(guestCars[i]!.vel.y);
      expect(hostCars[i]!.heading).toBe(guestCars[i]!.heading);
      expect(hostCars[i]!.armor).toBe(guestCars[i]!.armor);
    }
  });
});
