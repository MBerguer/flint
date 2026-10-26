import { describe, expect, it } from 'vitest';
import {
  createSlimePuddle,
  createWaterPuddle,
  createOilPuddle,
  createSnowBank,
  createLavaPool,
  createReverseTurboArrow,
  createTurboArrow,
  stepHazards,
  type SurfaceHazard,
} from '../src/sim/hazards';
import { createCar } from '../src/sim/car';
import type { SimEvent } from '../src/sim/events';

describe('surface hazards: slime puddles and turbo arrows', () => {
  it('slows down a car driving through a green slime puddle', () => {
    const car = createCar({ pos: { x: 10, y: 10 }, z: 6, heading: 0 });
    car.vel = { x: 30, y: 0 };

    const slime = createSlimePuddle(1, { x: 10, y: 10 }, 6);
    const hazards: SurfaceHazard[] = [slime];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [car], cooldowns, 1 / 60, events);

    // Speed should have decreased due to slime friction
    expect(car.vel.x).toBeLessThan(30);
    expect(car.vel.x).toBeCloseTo(30 * 0.85, 1);
  });

  it('boosts car velocity and emits nitro_boost when driving over turbo arrow', () => {
    const car = createCar({ pos: { x: 20, y: 20 }, z: 6, heading: 0 });
    car.vel = { x: 10, y: 0 };

    const turbo = createTurboArrow(2, { x: 20, y: 20 }, 6, 0);
    const hazards: SurfaceHazard[] = [turbo];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [car], cooldowns, 1 / 60, events);

    // Speed should increase by ~35
    expect(car.vel.x).toBeGreaterThanOrEqual(45);
    expect(events.some((e) => e.type === 'nitro_boost')).toBe(true);

    // Immediate next frame should not double boost (cooldown is active)
    const boostedSpeed = car.vel.x;
    events.length = 0;
    stepHazards(hazards, [car], cooldowns, 1 / 60, events);
    expect(car.vel.x).toBe(boostedSpeed);
    expect(events.length).toBe(0);
  });

  it('causes spin-out and velocity loss when driving through a blue water puddle', () => {
    const car = createCar({ pos: { x: 30, y: 30 }, z: 6, heading: 0 });
    car.vel = { x: 30, y: 0 };

    const water = createWaterPuddle(3, { x: 30, y: 30 }, 6);
    const hazards: SurfaceHazard[] = [water];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [car], cooldowns, 1 / 60, events);

    // Speed should have dropped and heading rotated
    expect(car.vel.x).toBeLessThan(20);
    expect(car.heading).toBeGreaterThan(0);
  });

  it('causes spin-out on standard cars hitting an oil puddle, but Battle Trak is immune', () => {
    const standardCar = createCar({ pos: { x: 40, y: 40 }, z: 6, heading: 0 }, 'dirtDevil');
    standardCar.vel = { x: 30, y: 0 };

    const battleTrak = createCar({ pos: { x: 40, y: 40 }, z: 6, heading: 0 }, 'battleTrak');
    battleTrak.vel = { x: 30, y: 0 };

    const oil = createOilPuddle(4, { x: 40, y: 40 }, 6);
    const hazards: SurfaceHazard[] = [oil];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [standardCar, battleTrak], cooldowns, 1 / 60, events);

    // Standard car spins and drops speed
    expect(standardCar.vel.x).toBeLessThan(20);
    expect(standardCar.heading).toBeGreaterThan(1.0);

    // Battle Trak is immune
    expect(battleTrak.vel.x).toBe(30);
    expect(battleTrak.heading).toBe(0);
  });

  it('decelerates any car driving through a snow bank, including Havac', () => {
    const havac = createCar({ pos: { x: 50, y: 50 }, z: 6, heading: 0 }, 'havac');
    havac.vel = { x: 30, y: 0 };

    const snow = createSnowBank(5, { x: 50, y: 50 }, 6);
    const hazards: SurfaceHazard[] = [snow];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [havac], cooldowns, 1 / 60, events);

    // Speed drops substantially
    expect(havac.vel.x).toBeLessThan(30);
    expect(havac.vel.x).toBeCloseTo(30 * 0.82, 1);
  });

  it('damages vehicle armor when driving through lava', () => {
    const car = createCar({ pos: { x: 60, y: 60 }, z: 6, heading: 0 });
    car.vel = { x: 30, y: 0 };
    const initialArmor = car.armor;

    const lava = createLavaPool(6, { x: 60, y: 60 }, 6);
    const hazards: SurfaceHazard[] = [lava];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [car], cooldowns, 1 / 60, events);

    expect(car.armor).toBe(initialArmor - 40);
    expect(events.some((e) => e.type === 'hit')).toBe(true);
  });

  it('launches car backwards when hitting a reverse turbo arrow', () => {
    const car = createCar({ pos: { x: 70, y: 70 }, z: 6, heading: 0 });
    car.vel = { x: 10, y: 0 };

    // Reverse turbo facing East (0 rad) should launch West (heading PI)
    const revTurbo = createReverseTurboArrow(7, { x: 70, y: 70 }, 6, 0);
    const hazards: SurfaceHazard[] = [revTurbo];
    const cooldowns = new Map<string, number>();
    const events: SimEvent[] = [];

    stepHazards(hazards, [car], cooldowns, 1 / 60, events);

    // Car velocity in X should be launched backwards (-25)
    expect(car.vel.x).toBeLessThan(0);
    expect(events.some((e) => e.type === 'nitro_boost')).toBe(true);
  });
});
