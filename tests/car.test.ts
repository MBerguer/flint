import { describe, expect, it } from 'vitest';
import { buildTrack } from '../src/sim/track';
import type { TrackDef } from '../src/sim/track';
import { createCar, stepCar, carSpeed, type CarState } from '../src/sim/car';
import { DRIVE } from '../src/data/tuning';
import { NO_INPUT, type InputState } from '../src/sim/types';
import { SIM_DT } from '../src/core/loop';

const FLAT: TrackDef = { id: 'flat', name: 'Flat', width: 2, pieces: [{ kind: 'straight', len: 40 }] };
const TRACK = buildTrack(FLAT);

function controls(throttle: number, steer = 0, hardTurn = false): InputState {
  return { throttle, steer, fire: false, drop: false, boost: false, hardTurn };
}

function lateralVelocity(car: CarState): number {
  const right = { x: -Math.sin(car.heading), y: Math.cos(car.heading) };
  return car.vel.x * right.x + car.vel.y * right.y;
}

describe('car physics', () => {
  it('reaches between 90% and 100% of vmax from rest with full throttle', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    for (let i = 0; i < 300; i += 1) stepCar(car, controls(1), TRACK, SIM_DT);
    const speed = carSpeed(car);
    expect(speed).toBeGreaterThanOrEqual(0.9 * DRIVE.VMAX);
    expect(speed).toBeLessThanOrEqual(DRIVE.VMAX);
  });

  it('slows down when the throttle is released', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    for (let i = 0; i < 120; i += 1) stepCar(car, controls(1), TRACK, SIM_DT);
    const speed = carSpeed(car);
    expect(speed).toBeGreaterThan(20);
    for (let i = 0; i < 60; i += 1) stepCar(car, controls(0), TRACK, SIM_DT);
    expect(carSpeed(car)).toBeLessThan(speed);
  });

  it('steers by rotating the heading at speed', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    for (let i = 0; i < 150; i += 1) stepCar(car, controls(1), TRACK, SIM_DT);
    const headingBefore = car.heading;
    stepCar(car, controls(0, 1), TRACK, SIM_DT);
    expect(car.heading).not.toBe(headingBefore);
  });

  it('a hard steer at high speed produces sideways velocity that then decays', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    for (let i = 0; i < 180; i += 1) stepCar(car, controls(1), TRACK, SIM_DT);
    expect(carSpeed(car)).toBeGreaterThan(30);
    for (let i = 0; i < 10; i += 1) stepCar(car, controls(0, 1, true), TRACK, SIM_DT);
    const lateral = Math.abs(lateralVelocity(car));
    expect(lateral).toBeGreaterThan(0.5);
    let previous = lateral;
    for (let i = 0; i < 60; i += 1) {
      stepCar(car, controls(0), TRACK, SIM_DT);
      const current = Math.abs(lateralVelocity(car));
      expect(current).toBeLessThan(previous);
      previous = current;
    }
    expect(Math.abs(lateralVelocity(car))).toBeLessThan(0.05);
  });

  it('keeps the car grounded on the plateau height', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    for (let i = 0; i < 30; i += 1) stepCar(car, controls(1), TRACK, SIM_DT);
    expect(car.grounded).toBe(true);
    expect(car.z).toBe(6);
    expect(car.vz).toBe(0);
  });
});
