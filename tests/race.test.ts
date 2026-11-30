import { describe, expect, it } from 'vitest';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { createCar, stepCar, type CarState } from '../src/sim/car';
import { createRace, createStartGrid, stepLaps, stepRace } from '../src/sim/race';
import { projectOnTrack } from '../src/sim/track';
import { type InputState } from '../src/sim/types';
import { autopilotInput } from '../src/sim/ai';
import { mapEventToLarryPhrase } from '../src/audio/soundMap';
import { COLLIDE } from '../src/data/tuning';
import { SIM_DT } from '../src/core/loop';

const TRACK = buildTrackFromSpec(CHEM6_1);

function controls(throttle: number, steer = 0): InputState {
  return { throttle, steer, fire: false, drop: false, boost: false, hardTurn: false };
}

/** The scripted autopilot of T009: steer toward a point two tiles ahead on the centerline and drive forward. */
const autopilot = (car: CarState): InputState => autopilotInput(car, TRACK);

describe('lap counting', () => {
  it('completes lap 1 with the scripted autopilot around chem6-1', () => {
    const start = TRACK.samples[0]!;
    const car = createCar({ pos: { x: start.pos.x, y: start.pos.y }, z: 6, heading: start.heading });
    let steps = 0;
    while (car.lap.lap < 1 && steps < 6000) {
      stepCar(car, autopilot(car), TRACK, SIM_DT);
      stepLaps([car], TRACK, SIM_DT);
      steps += 1;
    }
    expect(car.lap.lap).toBe(1);
  });

  it('does not count a backwards crossing of the start line as a lap', () => {
    const start = TRACK.samples[0]!;
    const fwd = { x: Math.cos(start.heading), y: Math.sin(start.heading) };
    const car = createCar({
      pos: { x: start.pos.x + fwd.x * 24, y: start.pos.y + fwd.y * 24 },
      z: 6,
      heading: start.heading + Math.PI,
    });
    for (let i = 0; i < 180; i += 1) {
      stepCar(car, controls(1), TRACK, SIM_DT);
      stepLaps([car], TRACK, SIM_DT);
    }
    const along = (car.pos.x - start.pos.x) * fwd.x + (car.pos.y - start.pos.y) * fwd.y;
    expect(along).toBeLessThan(0);
    expect(car.lap.lap).toBe(0);
    expect(car.lap.wrongWay).toBe(true);
  });
});

describe('start grid', () => {
  it('spawns all four cars on the road, behind the start line and not overlapping', () => {
    const start = TRACK.samples[0]!;
    const fwd = { x: Math.cos(start.heading), y: Math.sin(start.heading) };
    const cars = createStartGrid(TRACK);
    expect(cars).toHaveLength(4);
    for (const car of cars) {
      const proj = projectOnTrack(TRACK, car.pos);
      expect(proj.onRoad, `car at ${car.pos.x},${car.pos.y} must spawn on the road`).toBe(true);
      expect(Math.abs(proj.lateral)).toBeLessThanOrEqual(TRACK.samples[0]!.width / 2);
      const along = (car.pos.x - start.pos.x) * fwd.x + (car.pos.y - start.pos.y) * fwd.y;
      expect(along).toBeLessThan(0);
      expect(car.grounded).toBe(true);
    }
    for (let i = 0; i < cars.length; i += 1) {
      for (let j = i + 1; j < cars.length; j += 1) {
        const dist = Math.hypot(cars[i]!.pos.x - cars[j]!.pos.x, cars[i]!.pos.y - cars[j]!.pos.y);
        expect(dist, `the grid cars must not overlap`).toBeGreaterThanOrEqual(COLLIDE.CAR_RADIUS * 2);
      }
    }
  });
});

describe('race flow', () => {
  it('ignores the inputs during the three second countdown and starts the race afterwards', () => {
    const cars = createStartGrid(TRACK);
    const race = createRace();
    const before = cars.map((c) => ({ x: c.pos.x, y: c.pos.y }));
    const fullThrottle = controls(1, 0);
    let steps = 0;
    while (race.phase === 'countdown') {
      const inputs = cars.map(() => fullThrottle);
      stepRace(cars, inputs, TRACK, race, SIM_DT);
      steps += 1;
      expect(steps).toBeLessThan(600);
    }
    expect(race.phase).toBe('race');
    expect(race.lap).toBe(1);
    expect(race.laps).toBe(0);
    expect(race.events).toContainEqual({ type: 'race_start' });
    // docs/RESEARCH.md line 574: Larry says "The stage is set, the green flag drops!" or "Let the carnage begin!"
    expect(mapEventToLarryPhrase({ type: 'race_start', variant: 0 })).toBe('The stage is set, the green flag drops!');
    expect(mapEventToLarryPhrase({ type: 'race_start', variant: 1 })).toBe('Let the carnage begin!');
    for (let i = 0; i < cars.length; i += 1) {
      expect(cars[i]!.pos.x, 'the cars must not move during the countdown').toBe(before[i]!.x);
      expect(cars[i]!.pos.y, 'the cars must not move during the countdown').toBe(before[i]!.y);
    }
  });

  it('finishes a full race with the autopilot with four placed cars and points 400/200/100/0 in place order', () => {
    const cars = createStartGrid(TRACK);
    const race = createRace();
    const player = cars[0]!;

    let countdownSteps = 0;
    while (race.phase === 'countdown') {
      stepRace(cars, cars.map(() => controls(0, 0)), TRACK, race, SIM_DT);
      countdownSteps += 1;
      expect(countdownSteps).toBeLessThan(600);
    }

    let raceSteps = 0;
    while (race.phase === 'race' && raceSteps < 100_000) {
      const inputs = cars.map((car) => autopilot(car));
      stepRace(cars, inputs, TRACK, race, SIM_DT);
      raceSteps += 1;
    }

    expect(race.phase).toBe('finished');
    expect(race.results).toHaveLength(4);
    expect(race.results.map((r) => r.place)).toEqual([1, 2, 3, 4]);
    expect(race.results.map((r) => r.points)).toEqual([400, 200, 100, 0]);
    expect(race.results[0]).toEqual({ carIndex: 0, place: 1, points: 400, prize: 10000 });
    expect(race.position).toBe(1);
  }, 20_000);

  it('drops the player to 4th place when stopped and rivals drive past', () => {
    const cars = createStartGrid(TRACK);
    const race = createRace();
    while (race.phase === 'countdown') {
      stepRace(cars, cars.map(() => controls(0, 0)), TRACK, race, SIM_DT);
    }
    for (let i = 0; i < 300; i += 1) {
      const inputs = cars.map((car, idx) => (idx === 0 ? controls(0, 0) : autopilot(car)));
      stepRace(cars, inputs, TRACK, race, SIM_DT);
    }
    expect(cars[1]!.lap.progress).toBeGreaterThan(50);
    expect(cars[2]!.lap.progress).toBeGreaterThan(50);
    expect(cars[3]!.lap.progress).toBeGreaterThan(50);
    expect(race.position).toBe(4);
  });
});
