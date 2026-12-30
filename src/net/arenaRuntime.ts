// src/net/arenaRuntime.ts - Persistent WebRTC Arena session, 30Hz smooth state sync & Mario Kart 6P finish flow

import { OnlineArenaPeer, type NetCarSnapshot, type NetRaceResult } from './onlineLobby';
import { LockstepBuffer } from './lockstep';
import { NO_INPUT, type InputState } from '../sim/types';
import { autopilotInput, type AiOptions } from '../sim/ai';
import type { CarState } from '../sim/car';
import type { TrackGeometry } from '../sim/track';
import { placeOf, type RacePhase, type RaceState } from '../sim/race';
import { RACE } from '../data/tuning';
import type { KeyboardInput } from '../core/input';

/** Single persistent OnlineArenaPeer instance owned at app scope so launching a race never drops P2P connections. */
export const onlineArena = new OnlineArenaPeer();

/** Deterministic tick-indexed lockstep buffer retained for lockstep diagnostics & unit tests. */
export const arenaLockstep = new LockstepBuffer(3);

const GRACE_AFTER_FIRST_FINISH_MS = 25_000;
const POINTS_6 = [400, 250, 150, 100, 50, 0];
const PRIZE_6 = [10000, 7000, 5000, 3000, 1500, 0];

let finishBroadcasted = false;
let localFinishAnnounced = false;
let raceStartedAtMs = 0;
let firstFinishAtMs = 0;

export interface OnlineWaitStatus {
  waiting: boolean;
  localRank: number;
  finishedCount: number;
  totalHumans: number;
  remainingSec: number;
  standings: Array<{ carIndex: number; name: string; rank: number | null; lap: number }>;
}

function snapCar(car: CarState, index: number): NetCarSnapshot {
  return {
    i: index,
    x: car.pos.x, y: car.pos.y, z: car.z,
    vx: car.vel.x, vy: car.vel.y, vz: car.vz,
    h: car.heading, s: 0, a: car.armor, b: car.boostTimer,
    g: car.grounded, l: car.lap.lap, p: car.lap.progress, k: car.kills,
  };
}

function angleDiff(target: number, current: number): number {
  let d = (target - current) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}

/** Builds per-car InputState[] for a tick; finished online players cruise on autopilot while others finish. */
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
    const finishedMap = onlineArena.getFinishedPlayers();
    const localDone = localSlot >= 0 && finishedMap.has(localSlot);
    if (!onlineArena.isSpectator() && localSlot >= 0 && !localDone) {
      onlineArena.sendLocalInput(tick, localInput);
    }
    const humanSlots = onlineArena.getHumanSlots();
    const inputs: InputState[] = [];
    for (let i = 0; i < cars.length; i++) {
      if (i === localSlot && !onlineArena.isSpectator()) {
        const useAi = autopilotEnabled || localDone;
        inputs.push(useAi ? autopilotInput(cars[i]!, track, cars, i, aiOpts) : localInput);
      } else if (humanSlots.has(i)) {
        inputs.push(finishedMap.has(i)
          ? autopilotInput(cars[i]!, track, cars, i, aiOpts)
          : (onlineArena.getRemoteInput(i) ?? NO_INPUT));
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

/** Resets per-race sync latches when starting a fresh race. */
export function resetOnlineRaceSync(): void {
  finishBroadcasted = false;
  localFinishAnnounced = false;
  raceStartedAtMs = performance.now();
  firstFinishAtMs = 0;
  onlineArena.clearRaceSyncState();
  arenaLockstep.reset();
}

function buildAuthoritativeResults(cars: CarState[]): NetRaceResult[] {
  const finished = onlineArena.getFinishedPlayers();
  const entries = cars.map((car, carIndex) => {
    const fin = finished.get(carIndex);
    return {
      carIndex,
      finTime: fin ? fin.timeMs : Number.POSITIVE_INFINITY,
      laps: car.lap.lap,
      progress: car.lap.progress,
    };
  }).sort((a, b) => a.finTime - b.finTime || b.laps - a.laps || b.progress - a.progress);
  return entries.map((e, idx) => ({
    carIndex: e.carIndex,
    place: idx + 1,
    points: POINTS_6[idx] ?? 0,
    prize: PRIZE_6[idx] ?? 0,
  }));
}

/**
 * 30 Hz smooth dead-reckoning state sync + Mario Kart multi-player finish orchestration (up to 6 players).
 * When a player crosses Lap 4, they keep watching the live race behind a semi-transparent podium banner
 * until ALL connected human players finish (or 25s grace timer expires), then everyone gets the final podium together.
 */
export function syncOnlineRaceState(cars: CarState[], race: RaceState, tick: number): void {
  if (!onlineArena.connected) return;
  const now = performance.now();
  const localSlot = onlineArena.isSpectator() ? -1 : onlineArena.localPlayerIndex;
  const humanSlots = onlineArena.getHumanSlots();

  // 1. Broadcast local car state (plus Host-owned AI cars) at 30 Hz (every 2 ticks)
  if (race.phase === 'race' && tick % 2 === 0) {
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

  // 2. Smooth 60 Hz dead-reckoning reconciliation for remote cars (ONLY while actively racing & ignoring stale pre-race packets!)
  if (race.phase === 'race') {
    const remoteStates = onlineArena.getRemoteStates();
    for (const [idx, entry] of remoteStates) {
      if (idx === localSlot || idx < 0 || idx >= cars.length) continue;
      if (entry.rxAt < raceStartedAtMs) continue;
      const car = cars[idx]!;
      const s = entry.snap;
      const ageSec = Math.min(0.12, Math.max(0, (now - entry.rxAt) / 1000));
      const tx = s.x + s.vx * ageSec;
      const ty = s.y + s.vy * ageSec;
      const dist = Math.hypot(tx - car.pos.x, ty - car.pos.y);
      const blend = dist > 36 ? 1 : 0.28;
      car.pos.x += (tx - car.pos.x) * blend;
      car.pos.y += (ty - car.pos.y) * blend;
      car.z += (s.z - car.z) * blend;
      car.vel.x += (s.vx - car.vel.x) * 0.5;
      car.vel.y += (s.vy - car.vel.y) * 0.5;
      car.vz = s.vz;
      car.heading += angleDiff(s.h, car.heading) * 0.35;
      car.armor = s.a;
      car.boostTimer = s.b;
      car.grounded = s.g;
      car.lap.lap = s.l;
      car.lap.progress = s.p;
      car.kills = s.k;
    }
  }

  // 3. Apply authoritative final podium when received from Host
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

  if (race.phase !== 'race') return;

  // 4. Detect when THIS local player finishes 4 laps (Mario Kart style: announce, don't cut off others!)
  const finished = onlineArena.getFinishedPlayers();
  if (!localFinishAnnounced && localSlot >= 0 && localSlot < cars.length && cars[localSlot]!.lap.lap >= RACE.LAPS) {
    localFinishAnnounced = true;
    const rank = finished.size + 1;
    onlineArena.sendPlayerFinished({ carIndex: localSlot, finishRank: rank, timeMs: Math.round(now - raceStartedAtMs) });
  }
  if (finished.size > 0 && firstFinishAtMs === 0) firstFinishAtMs = now;

  // 5. Host finalizes the race once ALL human players finish (or 25s grace timer after first finisher)
  if (!finishBroadcasted && onlineArena.role === 'host' && finished.size > 0) {
    let allHumansDone = true;
    for (const slot of humanSlots) {
      if (!finished.has(slot)) { allHumansDone = false; break; }
    }
    const graceExpired = firstFinishAtMs > 0 && (now - firstFinishAtMs) >= GRACE_AFTER_FIRST_FINISH_MS;
    if (allHumansDone || graceExpired) {
      const results = buildAuthoritativeResults(cars);
      race.phase = 'finished';
      race.lap = RACE.LAPS;
      race.laps = RACE.LAPS;
      race.results = results;
      race.position = placeOf(cars, 0);
      onlineArena.sendRaceFinish(results);
      finishBroadcasted = true;
    }
  }
}

/** Returns Mario Kart waiting overlay state when local player has finished but other humans are still racing. */
export function getOnlineWaitStatus(cars: CarState[], phase: RacePhase): OnlineWaitStatus | null {
  if (!onlineArena.connected || phase !== 'race') return null;
  const localSlot = onlineArena.isSpectator() ? -1 : onlineArena.localPlayerIndex;
  const finished = onlineArena.getFinishedPlayers();
  if (localSlot < 0 || !finished.has(localSlot)) return null;

  const humanSlots = Array.from(onlineArena.getHumanSlots()).sort((a, b) => a - b);
  const members = onlineArena.getLobbyMembers();
  const nameOf = (idx: number) => members.find((m) => m.slotIndex === idx)?.name ?? `P${idx + 1}`;
  let finishedCount = 0;
  const standings = humanSlots.map((idx) => {
    const fin = finished.get(idx);
    if (fin) finishedCount++;
    return {
      carIndex: idx,
      name: nameOf(idx),
      rank: fin ? fin.finishRank : null,
      lap: Math.min(RACE.LAPS, (cars[idx]?.lap.lap ?? 0) + 1),
    };
  }).sort((a, b) => (a.rank ?? 99) - (b.rank ?? 99));

  const remainingMs = firstFinishAtMs > 0
    ? Math.max(0, GRACE_AFTER_FIRST_FINISH_MS - (performance.now() - firstFinishAtMs))
    : GRACE_AFTER_FIRST_FINISH_MS;

  return {
    waiting: true,
    localRank: finished.get(localSlot)!.finishRank,
    finishedCount,
    totalHumans: humanSlots.length,
    remainingSec: Math.ceil(remainingMs / 1000),
    standings,
  };
}
