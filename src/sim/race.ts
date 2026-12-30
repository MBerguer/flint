import { PLATEAU_BASE, RACE } from '../data/tuning';
import { projectOnTrack, type TrackGeometry } from './track';
import { createCar, stepCars, type CarState } from './car';
import { type InputState, type LapData } from './types';
import type { SimEvent } from './events';

/** Velocities below this magnitude are treated as stopped when latching the wrong-way flag. */
const STOP_EPSILON = 1e-6;

/** DESIGN.md D4.4: plateau top under the start tile, in world units, the height cars spawn on. */
const START_Z = PLATEAU_BASE;

/**
 * Start grid of task T011: the 2 x 2 cars behind the start line of DESIGN.md D6. The front row sits one car length
 * behind the line, the back row a full grid further back, two columns wide.
 */
const FRONT_ROW_GAP = 3.5;
const BACK_ROW_GAP = 8.5;
const THIRD_ROW_GAP = 13.5;
const COLUMN_LATERAL = 2.3;

/** Finds the closest centerline sample and its exact index at wrapped arc-length `s`. */
function sampleAtS(track: TrackGeometry, targetS: number) {
  const s = ((targetS % track.length) + track.length) % track.length;
  let bestIdx = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < track.samples.length; i++) {
    const smp = track.samples[i]!;
    const diff = Math.abs(smp.s - s);
    if (diff < bestDiff) {
      bestDiff = diff;
      bestIdx = i;
    }
  }
  return { sample: track.samples[bestIdx]!, index: bestIdx };
}

/** Half-lap checkpoint distance along the centerline, in world units (DESIGN.md D6). */
export function halfLapDistance(track: TrackGeometry): number {
  return track.length / 2;
}

/**
 * Creates the start grid: 4 cars (classic 2x2) or 6 cars (Edition 2027 3x2) behind the start line,
 * all at the plateau height and on the road of the centerline (DESIGN.md D6, task T011).
 */
export function createStartGrid(track: TrackGeometry, carCount: 4 | 6 = 4): CarState[] {
  const start = track.samples[0]!;
  const firstTurn = track.def.pieces.find((p) => p.kind === 'turn');
  const pair: [number, number] =
    firstTurn?.kind === 'turn' && firstTurn.dir === 'R'
      ? [COLUMN_LATERAL, -COLUMN_LATERAL]
      : [-COLUMN_LATERAL, COLUMN_LATERAL];
  const rows = [
    { gap: FRONT_ROW_GAP, laterals: pair, alignStart: true },
    { gap: BACK_ROW_GAP, laterals: pair, alignStart: false },
  ];
  if (carCount >= 6) {
    rows.push({ gap: THIRD_ROW_GAP, laterals: pair, alignStart: false });
  }
  const cars: CarState[] = [];
  for (const row of rows) {
    const { sample: smp, index: smpIdx } = sampleAtS(track, track.length - row.gap);
    const heading = row.alignStart ? start.heading : smp.heading;
    const forward = { x: Math.cos(smp.heading), y: Math.sin(smp.heading) };
    const right = { x: -forward.y, y: forward.x };
    const maxLat = Math.max(1.6, smp.width / 2 - 2.1);
    for (const lateral of row.laterals) {
      const clampedLat = Math.max(-maxLat, Math.min(maxLat, lateral));
      const car = createCar({
        pos: {
          x: smp.pos.x - right.x * clampedLat,
          y: smp.pos.y - right.y * clampedLat,
        },
        z: START_Z + smp.z,
        heading,
      });
      car.trackIndex = smpIdx;
      cars.push(car);
    }
  }
  return cars;
}

/**
 * Advances the per-car lap bookkeeping of every car: progress along the centerline, half-lap checkpoint and lap
 * count (DESIGN.md D6). A lap completes when the car crosses the start line forward after passing the half-lap
 * checkpoint; crossing it backwards does not count a lap. The wrong-way flag latches once the car moves backwards
 * along the centerline for more than RACE.WRONG_WAY_TIME seconds.
 */
export function stepLaps(cars: CarState[], track: TrackGeometry, dt: number): void {
  const halfLap = halfLapDistance(track);
  for (const car of cars) {
    const data: LapData = car.lap;
    const proj = projectOnTrack(track, car.pos, car.trackIndex);
    car.trackIndex = proj.index;
    const sample = track.samples[proj.index]!;
    const forward = { x: Math.cos(sample.heading), y: Math.sin(sample.heading) };
    const forwardSpeed = car.vel.x * forward.x + car.vel.y * forward.y;
    const movingBackwards = forwardSpeed < -STOP_EPSILON;

    if (movingBackwards) {
      data.wrongWayTime += dt;
      data.wrongWay = data.wrongWayTime > RACE.WRONG_WAY_TIME;
    } else {
      data.wrongWayTime = 0;
      data.wrongWay = false;
    }

    let ds: number;
    if (data.lastS === undefined) {
      ds = forwardSpeed * dt;
      data.lastS = proj.s;
    } else {
      ds = proj.s - data.lastS;
      if (ds > halfLap) ds -= track.length;
      else if (ds < -halfLap) ds += track.length;
      data.lastS = proj.s;
    }

    data.progress = Math.max(-halfLap, data.progress + ds);
    if (data.progress < track.length) continue;

    data.lap += 1;
    data.progress -= track.length;
    // docs/RESEARCH.md line 449: All charges refill at the end of every lap.
    car.forwardCharges = car.maxForwardCharges ?? 7;
    car.dropCharges = car.maxDropCharges ?? 7;
    car.boostCharges = car.maxBoostCharges ?? 7;
    car.charges = car.forwardCharges;
  }
}

/** Task T013: the phases of the race flow (DESIGN.md D6). */
export type RacePhase = 'countdown' | 'race' | 'finished';

/** Task T013: one placing of a car in the finishing order, with the points and the prize of RESEARCH.md 1.4. */
export interface RaceResult {
  place: number;
  points: number;
  prize: number;
}

/** Task T013: a placing result bound to the car that obtained it. */
export interface RaceResultEntry extends RaceResult {
  carIndex: number;
}

/** Task T013: the state of the race flow (DESIGN.md D6). */
export interface RaceState {
  phase: RacePhase;
  /** Seconds left on the countdown while the phase is 'countdown'. */
  countdown: number;
  /** Lap in progress, 1-based, while the phase is 'race'; the finishing lap while 'finished'. */
  lap: number;
  /** Laps completed by the player while the phase is 'race'; the finishing lap while 'finished'. */
  laps: number;
  /** The player's finishing position, 1-based, while the phase is 'race'; unplaced while 'countdown'. */
  position: number;
  /** Placing results in finishing order once the race is over. */
  results: RaceResultEntry[];
  events: SimEvent[];
  /** Internal latches to avoid spamming commentary events every tick. */
  wasWrongWay?: boolean;
  announcedDominating?: boolean;
  announcedTimeZone?: boolean;
  announcedLooksLost?: boolean;
  startVariant?: number;
  /** Tracks how many times the player has lapped each rival (for $5,000 Lapping Bonus per RESEARCH.md). */
  lappedCounts?: number[];
}

export function createRace(): RaceState {
  return { phase: 'countdown', countdown: RACE.COUNTDOWN, lap: 0, laps: 0, position: 0, results: [], events: [] };
}

/** Task T013: points and prize money per finishing place, RESEARCH.md 1.4 (plus 6-car Edition 2027 table). */
const POINTS_BY_PLACE = [400, 200, 100, 0];
const PRIZE_BY_PLACE = [10000, 7000, 4000, 0];
const POINTS_BY_PLACE_6 = [400, 250, 150, 100, 50, 0];
const PRIZE_BY_PLACE_6 = [10000, 7000, 5000, 3000, 1500, 0];

interface FinishingCar {
  carIndex: number;
  laps: number;
  progress: number;
}

/** Task T013: finishing order by laps completed, then progress along the centerline (DESIGN.md D6). */
export function finishingOrder(cars: CarState[]): FinishingCar[] {
  return cars
    .map((car, carIndex) => ({ carIndex, laps: car.lap.lap, progress: car.lap.progress }))
    .sort((a, b) => b.laps - a.laps || b.progress - a.progress);
}

/** Task T013: placing results in finishing order, with the place, points and prize of RESEARCH.md 1.4. */
export function computeResults(cars: CarState[]): RaceResultEntry[] {
  const order = finishingOrder(cars);
  const pts = cars.length > 4 ? POINTS_BY_PLACE_6 : POINTS_BY_PLACE;
  const prz = cars.length > 4 ? PRIZE_BY_PLACE_6 : PRIZE_BY_PLACE;
  return order.map((entry, i) => ({
    carIndex: entry.carIndex,
    place: i + 1,
    points: pts[i] ?? 0,
    prize: prz[i] ?? 0,
  }));
}

/** Task T013: the finishing place of one car, by laps completed then progress along the centerline (DESIGN.md D6). */
export function placeOf(cars: CarState[], carIndex: number): number {
  const order = finishingOrder(cars);
  for (let i = 0; i < order.length; i += 1) {
    const entry = order[i]!;
    if (entry.carIndex === carIndex) return i + 1;
  }
  return order.length + 1;
}

export function stepRace(cars: CarState[], inputs: InputState[], track: TrackGeometry, race: RaceState, dt: number, playerIndex = 0, deferFinish = false): void {
  race.events = [];
  if (race.phase === 'finished') return;

  if (race.phase === 'countdown') {
    race.countdown -= dt;
    if (race.countdown < dt / 2) {
      race.phase = 'race';
      race.lap = 1;
      race.laps = 0;
      race.position = 0;
      race.results = [];
      // Alternate between "The stage is set, the green flag drops!" (0) and "Let the carnage begin!" (1)
      race.events.push(race.startVariant !== undefined ? { type: 'race_start', variant: race.startVariant } : { type: 'race_start' });
    }
    return;
  }

  const prevPosition = race.position;
  const prevLap = race.lap;
  stepCars(cars, inputs, track, dt);
  stepLaps(cars, track, dt);
  const pIdx = Math.max(0, Math.min(cars.length - 1, playerIndex));
  const player = cars[pIdx]!;
  const order = finishingOrder(cars);
  const place = placeOf(cars, pIdx);
  race.laps = player.lap.lap;
  race.lap = player.lap.lap + 1;
  race.position = place;

  if (place === 1 && prevPosition > 1) {
    race.events.push({ type: 'lap_lead', carIndex: pIdx });
  }
  if (place === cars.length && prevPosition > 0 && prevPosition < cars.length) {
    race.events.push({ type: 'fades_last', carIndex: pIdx });
  }

  // Lead / lag commentary triggers ("is dominating the race", "is in another time zone", "looks lost out there")
  if (order.length >= 2) {
    const p1 = order[0]!;
    const p2 = order[1]!;
    const last = order[order.length - 1]!;
    const dist1 = p1.laps * track.length + p1.progress;
    const dist2 = p2.laps * track.length + p2.progress;
    const distLast = last.laps * track.length + last.progress;
    const leadGap = dist1 - dist2;
    const lagGap = dist1 - distLast;
    if (!race.announcedTimeZone && leadGap > track.length * 0.65) {
      race.announcedTimeZone = true;
      race.events.push({ type: 'time_zone', carIndex: p1.carIndex });
    } else if (!race.announcedDominating && leadGap > track.length * 0.32) {
      race.announcedDominating = true;
      race.events.push({ type: 'dominating', carIndex: p1.carIndex });
    }
    if (!race.announcedLooksLost && lagGap > track.length * 0.55) {
      race.announcedLooksLost = true;
      race.events.push({ type: 'looks_lost', carIndex: last.carIndex });
    }
  }

  // Lapping Bonus ($5,000 per RESEARCH.md) when player laps a rival by a full lap
  const playerDist = player.lap.lap * track.length + player.lap.progress;
  if (!race.lappedCounts) race.lappedCounts = cars.map(() => 0);
  for (let i = 1; i < cars.length; i++) {
    const rival = cars[i]!;
    const rivalDist = rival.lap.lap * track.length + rival.lap.progress;
    const timesLapped = Math.floor((playerDist - rivalDist) / track.length);
    if (timesLapped > (race.lappedCounts[i] ?? 0)) {
      race.lappedCounts[i] = timesLapped;
      player.money = (player.money ?? 0) + RACE.LAPPING_BONUS;
      race.events.push({ type: 'lapped_bonus', carIndex: 0 });
    }
  }

  if (race.lap === 4 && prevLap === 3) {
    race.events.push({ type: 'last_lap', carIndex: pIdx });
  }

  // Trigger "is headed the wrong way!" on rising edge (on ground OR in air — fixes previous !grounded bug)
  if (player.lap.wrongWay && !race.wasWrongWay) {
    race.events.push({ type: 'wrong_way', carIndex: pIdx });
  }
  race.wasWrongWay = player.lap.wrongWay;

  if (!deferFinish && player.lap.lap >= RACE.LAPS) {
    race.phase = 'finished';
    race.lap = RACE.LAPS;
    race.laps = RACE.LAPS;
    race.position = place;
    race.results = computeResults(cars);
    race.events.push({ type: 'finished', carIndex: pIdx, place });
  }
}
