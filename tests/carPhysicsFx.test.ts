import { describe, expect, it } from 'vitest';
import { createCar } from '../src/sim/car';
import { createCarVisualPhysics, stepCarVisualPhysics } from '../src/render/carPhysicsFx';

describe('visual suspension physics (AB03)', () => {
  it('pitches nose up on acceleration/boost and dips on braking without mutating sim CarState', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 14, heading: 0 });
    const fx = createCarVisualPhysics(0.96);

    // Initialize baseline
    stepCarVisualPhysics(fx, car, 1 / 60);

    // Accelerate forward with boost
    car.vel = { x: 24, y: 0 };
    car.boostTimer = 1.0;
    const beforeSnapshot = JSON.stringify(car);
    for (let i = 0; i < 6; i++) stepCarVisualPhysics(fx, car, 1 / 60);

    expect(fx.pitch).toBeGreaterThan(0.01);
    expect(JSON.stringify(car)).toBe(beforeSnapshot);

    // Continuous hard braking deceleration
    car.boostTimer = 0;
    for (let i = 0; i < 12; i++) {
      car.vel = { x: Math.max(0, car.vel.x - 1.8), y: 0 };
      stepCarVisualPhysics(fx, car, 1 / 60);
    }
    expect(fx.pitch).toBeLessThan(0);
  });

  it('rolls chassis during lateral drift and compresses suspension on jump landing', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 14, heading: 0 });
    const fx = createCarVisualPhysics(0.96);
    stepCarVisualPhysics(fx, car, 1 / 60);

    // Lateral drift (heading = 0 -> +Y is lateral left)
    car.vel = { x: 18, y: 12 };
    for (let i = 0; i < 10; i++) stepCarVisualPhysics(fx, car, 1 / 60);
    expect(fx.roll).toBeGreaterThan(0.02);

    // Airborne -> landing transition
    car.grounded = false;
    car.vz = -12;
    stepCarVisualPhysics(fx, car, 1 / 60);

    car.grounded = true;
    car.vz = 0;
    stepCarVisualPhysics(fx, car, 1 / 60);
    stepCarVisualPhysics(fx, car, 1 / 60);
    expect(fx.bounceY).toBeLessThan(-0.02);
  });

  it('tilts whole vehicle on ramps and follows ballistic pitch during mid-air jumps', () => {
    const car = createCar({ pos: { x: 0, y: 0 }, z: 14, heading: 0 });
    const fx = createCarVisualPhysics(0.96);
    stepCarVisualPhysics(fx, car, 1 / 60);

    // Climbing a ramp -> nose pitches up
    car.grounded = true;
    car.roadSlope = 0.25;
    for (let i = 0; i < 15; i++) stepCarVisualPhysics(fx, car, 1 / 60);
    expect(fx.vehiclePitch).toBeGreaterThan(0.18);

    // Descending a ramp -> nose pitches down
    car.roadSlope = -0.25;
    for (let i = 0; i < 20; i++) stepCarVisualPhysics(fx, car, 1 / 60);
    expect(fx.vehiclePitch).toBeLessThan(-0.15);

    // Airborne takeoff (vz > 0) -> nose pitches up; falling (vz < 0) -> nose pitches down
    car.roadSlope = 0;
    car.grounded = false;
    car.vel = { x: 20, y: 0 };
    car.vz = 14;
    for (let i = 0; i < 20; i++) stepCarVisualPhysics(fx, car, 1 / 60);
    expect(fx.vehiclePitch).toBeGreaterThan(0.2);

    car.vz = -14;
    for (let i = 0; i < 25; i++) stepCarVisualPhysics(fx, car, 1 / 60);
    expect(fx.vehiclePitch).toBeLessThan(-0.15);
  });
});
