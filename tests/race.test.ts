import { describe, expect, it } from 'vitest';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { createCar, stepCar, type CarState } from '../src/sim/car';
import { stepLaps } from '../src/sim/race';
import { TILE, projectOnTrack, type TrackSample } from '../src/sim/track';
import { type InputState, type Vec2 } from '../src/sim/types';
import { SIM_DT } from '../src/core/loop';

const TRACK = buildTrackFromSpec(CHEM6_1);
const AHEAD = 2 * TILE;

/** Point on the centerline that far ahead of arc length `s`. */
function pointAhead(s: number, ahead: number): Vec2 {
  const samples = TRACK.samples;
  let j = 0;
  while (j < samples.length && samples[j]!.s < s + ahead - 1e-9) j += 1;
  if (j >= samples.length) j = 0;
  const smp: TrackSample = samples[j]!;
  return { x: smp.pos.x, y: smp.pos.y };
}

function controls(throttle: number, steer = 0): InputState {
  return { throttle, steer, fire: false, drop: false, boost: false, hardTurn: false };
}

/** The scripted autopilot of T009: steer toward a point two tiles ahead on the centerline and drive forward. */
function autopilot(car: CarState): InputState {
  const proj = projectOnTrack(TRACK, car.pos);
  const ahead = pointAhead(proj.s, AHEAD);
  const desired = Math.atan2(ahead.y - car.pos.y, ahead.x - car.pos.x);
  const error = ((desired - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const steer = Math.max(-1, Math.min(1, error));
  const throttle = Math.max(0, 1 - Math.abs(error) * 2);
  return controls(throttle, steer);
}

describe('lap counting', () => {
  it('completes lap 1 with the scripted autopilot around chem6-1', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    let steps = 0;
    while (car.lap.lap < 1 && steps < 6000) {
      stepCar(car, autopilot(car), TRACK, SIM_DT);
      stepLaps([car], TRACK, SIM_DT);
      steps += 1;
    }
    expect(car.lap.lap).toBe(1);
  });

  it('does not count a backwards crossing of the start line as a lap', () => {
    const car = createCar({ pos: { x: 24, y: 0 }, z: 6, heading: Math.PI });
    for (let i = 0; i < 300; i += 1) {
      stepCar(car, controls(1), TRACK, SIM_DT);
      stepLaps([car], TRACK, SIM_DT);
    }
    expect(car.pos.x).toBeLessThan(0);
    expect(car.lap.lap).toBe(0);
    expect(car.lap.wrongWay).toBe(true);
  });
});
