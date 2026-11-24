import { describe, expect, it } from 'vitest';
import { buildTrack, projectOnTrack } from '../src/sim/track';
import type { TrackDef } from '../src/sim/track';
import { createCar, stepCar, stepCars, carSpeed, type CarState } from '../src/sim/car';
import { COLLIDE, DRIVE, PLATEAU_BASE } from '../src/data/tuning';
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
    expect(car.z).toBe(PLATEAU_BASE);
    expect(car.vz).toBe(0);
  });
});

describe('rails', () => {
  it('a car driven straight at a rail at 30 u/s bounces, loses speed and never crosses the rail', () => {
    const railLimit = TRACK.samples[0]!.width / 2;
    const car = createCar({ pos: { x: 0, y: railLimit - 2 }, z: 6, heading: 0 });
    car.vel = { x: 0, y: 30 };
    const impactSpeed = carSpeed(car);
    expect(impactSpeed).toBe(30);

    let crossed = false;
    let maxLateral = Math.abs(projectOnTrack(TRACK, car.pos).lateral);
    for (let i = 0; i < 300; i += 1) {
      stepCar(car, controls(0), TRACK, SIM_DT);
      const proj = projectOnTrack(TRACK, car.pos);
      maxLateral = Math.max(maxLateral, Math.abs(proj.lateral));
      if (Math.abs(proj.lateral) > railLimit) crossed = true;
    }

    expect(crossed).toBe(false);
    expect(maxLateral).toBeLessThanOrEqual(railLimit);
    const finalProj = projectOnTrack(TRACK, car.pos);
    expect(Math.abs(finalProj.lateral)).toBeLessThanOrEqual(railLimit);
    expect(carSpeed(car)).toBeLessThan(impactSpeed);
  });

  it('holding full throttle and right steer into a rail never explodes, teleports, or leaves the road', () => {
    const railLimit = TRACK.samples[0]!.width / 2;
    const car = createCar({ pos: { x: 0, y: 0 }, z: PLATEAU_BASE, heading: 0 });
    let prevX = car.pos.x;
    let prevY = car.pos.y;

    for (let i = 0; i < 600; i += 1) {
      stepCar(car, controls(1, -1), TRACK, SIM_DT);
      expect(Number.isFinite(car.pos.x)).toBe(true);
      expect(Number.isFinite(car.pos.y)).toBe(true);
      expect(Number.isFinite(car.z)).toBe(true);
      expect(Number.isFinite(car.vel.x)).toBe(true);
      expect(Number.isFinite(car.vel.y)).toBe(true);
      const stepDist = Math.hypot(car.pos.x - prevX, car.pos.y - prevY);
      expect(stepDist).toBeLessThan(2.5);
      const proj = projectOnTrack(TRACK, car.pos);
      expect(Math.abs(proj.lateral)).toBeLessThanOrEqual(railLimit + 0.05);
      expect(car.z).toBeGreaterThanOrEqual(PLATEAU_BASE - 0.1);
      prevX = car.pos.x;
      prevY = car.pos.y;
    }
  });
});

describe('car to car collisions', () => {
  it('separates two cars driven into each other and both lose speed', () => {
    const a = createCar({ pos: { x: -4, y: 0 }, z: 6, heading: 0 });
    const b = createCar({ pos: { x: 4, y: 0 }, z: 6, heading: Math.PI });
    a.vel = { x: 30, y: 0 };
    b.vel = { x: -30, y: 0 };
    const impactSpeed = carSpeed(a);
    expect(impactSpeed).toBe(30);

    for (let i = 0; i < 120; i += 1) {
      stepCars([a, b], [controls(0), controls(0)], TRACK, SIM_DT);
    }

    const dist = Math.hypot(b.pos.x - a.pos.x, b.pos.y - a.pos.y);
    expect(dist).toBeGreaterThanOrEqual(COLLIDE.CAR_RADIUS * 2 - 1e-6);
    expect(carSpeed(a)).toBeLessThan(impactSpeed);
    expect(carSpeed(b)).toBeLessThan(impactSpeed);
  });
});
