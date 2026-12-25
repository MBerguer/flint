// src/net/arenaRuntime.ts - Persistent app-level WebRTC Arena session, 20Hz state sync & input multiplexer

import { OnlineArenaPeer, type NetCarSnapshot } from './onlineLobby';
import { LockstepBuffer } from './lockstep';
import { NO_INPUT, type InputState } from '../sim/types';
import { autopilotInput, type AiOptions } from '../sim/ai';
import type { CarState } from '../sim/car';
import type { TrackGeometry } from '../sim/track';
import { computeResults, placeOf, type RacePhase, type RaceState } from '../sim/race';
import { RACE } from '../data/tuning';
import type { KeyboardInput } from '../core/input';

/** Single persistent OnlineArenaPeer instance owned at app scope so launching a race never drops P2P connections. */
export const onlineArena = new OnlineArenaPeer();

/** Deterministic tick-indexed lockstep buffer retained for lockstep diagnostics & unit tests. */
export const arenaLockstep = new LockstepBuffer(3);

function snapCar(car: CarState, index: number): NetCarSnapshot {
  return {
    i: index,
    x: car.pos.x,
    y: car.pos.y,
    z: car.z,
    vx: car.vel.x,
    vy: car.vel.y,
    vz: car.vz,
    h: car.heading,
    s: 0,
    a: car.armor,
    b: car.boostTimer,
    g: car.grounded,
    l: car.lap.lap,
    p: car.lap.progress,
    k: car.kills,
  };
}

function angleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Builds the per-car InputState[] for a tick, multiplexing local input, live WebRTC peers, split-screen P2 & AI. */
export function gatherRaceInputs(
  cars: CarState[],
  track: TrackGeometry,
  phase: RacePhase,
  tick: number,
  input: KeyboardInput,
  isSplit: boolean,
  autopilotEnabled: boolean,
  aiOpts: AiOptions,
): InputState[] {
  const localInput = input.read(0) ?? NO_INPUT;
  const localSlot = onlineArena.connected ? onlineArena.localPlayerIndex : 0;

  if (phase === 'race' && onlineArena.connected) {
    if (!onlineArena.isSpectator() && localSlot >= 0) {
      onlineArena.sendLocalInput(tick, localInput);
    }
    const humanSlots = onlineArena.getHumanSlots();
    const inputs: InputState[] = [];
    for (let i = 0; i < cars.length; i++) {
      if (i === localSlot && !onlineArena.isSpectator()) {
        inputs.push(autopilotEnabled ? autopilotInput(cars[i]!, track, cars, i, aiOpts) : localInput);
      } else if (humanSlots.has(i)) {
        inputs.push(onlineArena.getRemoteInput(i) ?? NO_INPUT);
      } else {
        inputs.push(autopilotInput(cars[i]!, track, cars, i, aiOpts));
      }
    }
    return inputs;
  }

  const inputs: InputState[] = [];
  for (let i = 0; i < cars.length; i++) {
    if (phase === 'countdown') inputs.push(NO_INPUT);
    else if (i === localSlot && !autopilotEnabled && !onlineArena.isSpectator()) inputs.push(localInput);
    else if (i === 1 && isSplit && !autopilotEnabled) inputs.push(input.read(1) ?? NO_INPUT);
    else inputs.push(autopilotInput(cars[i]!, track, cars, i, aiOpts));
  }
  return inputs;
}

let finishBroadcasted = false;

/** Resets per-race sync latches when starting a fresh race. */
export function resetOnlineRaceSync(): void {
  finishBroadcasted = false;
  onlineArena.clearRaceSyncState();
  arenaLockstep.reset();
}

/**
 * 20 Hz real-time car state sync + authoritative race-finish broadcast over WebRTC DataChannel.
 * Guarantees remote players never appear frozen, AI cars stay aligned, and all peers finish together on lap 4.
 */
export function syncOnlineRaceState(cars: CarState[], race: RaceState, tick: number): void {
  if (!onlineArena.connected) return;
  const localSlot = onlineArena.isSpectator() ? -1 : onlineArena.localPlayerIndex;
  const humanSlots = onlineArena.getHumanSlots();

  // 1. Broadcast local car state (plus Host-owned AI cars) at 20 Hz (every 3 ticks)
  if (race.phase === 'race' && tick % 3 === 0) {
    const out: NetCarSnapshot[] = [];
    if (onlineArena.role === 'host') {
      for (let i = 0; i < cars.length; i++) {
        if (i === 0 || !humanSlots.has(i)) out.push(snapCar(cars[i]!, i));
      }
    } else if (localSlot >= 0 && localSlot < cars.length) {
      out.push(snapCar(cars[localSlot]!, localSlot));
    }
    onlineArena.sendCarStates(out);
  }

  // 2. Smoothly reconcile remote cars from latest received snapshots
  const remoteStates = onlineArena.getRemoteStates();
  for (const [idx, snap] of remoteStates) {
    if (idx === localSlot || idx < 0 || idx >= cars.length) continue;
    const car = cars[idx]!;
    const dist = Math.hypot(snap.x - car.pos.x, snap.y - car.pos.y);
    const blend = dist > 30 ? 1 : 0.45;
    car.pos.x += (snap.x - car.pos.x) * blend;
    car.pos.y += (snap.y - car.pos.y) * blend;
    car.z += (snap.z - car.z) * blend;
    car.vel.x = snap.vx;
    car.vel.y = snap.vy;
    car.vz = snap.vz;
    car.heading += angleDiff(snap.h, car.heading) * blend;
    car.armor = snap.a;
    car.boostTimer = snap.b;
    car.grounded = snap.g;
    car.lap.lap = snap.l;
    car.lap.progress = snap.p;
    car.kills = snap.k;
  }

  // 3. Synchronized race finish: if any peer broadcasts finish, apply it immediately
  const remoteFinish = onlineArena.consumePendingFinish();
  if (remoteFinish && race.phase !== 'finished') {
    race.phase = 'finished';
    race.lap = RACE.LAPS;
    race.laps = RACE.LAPS;
    race.results = remoteFinish;
    if (localSlot >= 0 && localSlot < cars.length) race.position = placeOf(cars, localSlot);
    finishBroadcasted = true;
    return;
  }

  // 4. End race for EVERYONE as soon as any human player completes RACE.LAPS (4 laps)
  if (!finishBroadcasted && (race.phase === 'finished' || race.phase === 'race')) {
    let anyHumanFinished = race.phase === 'finished';
    if (!anyHumanFinished) {
      for (const slot of humanSlots) {
        if (slot >= 0 && slot < cars.length && cars[slot]!.lap.lap >= RACE.LAPS) {
          anyHumanFinished = true;
          break;
        }
      }
    }
    if (anyHumanFinished) {
      const results = race.results.length > 0 ? race.results : computeResults(cars);
      race.phase = 'finished';
      race.lap = RACE.LAPS;
      race.laps = RACE.LAPS;
      race.results = results;
      if (localSlot >= 0 && localSlot < cars.length) race.position = placeOf(cars, localSlot);
      onlineArena.sendRaceFinish(results);
      finishBroadcasted = true;
    }
  }
}
