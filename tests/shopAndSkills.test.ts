// tests/shopAndSkills.test.ts - Verifies dynamic stats, jumping landing retention, and Gordo's shop
// Sourced strictly from docs/RESEARCH.md

import { describe, expect, it } from 'vitest';
import { DRIVERS } from '../src/sim/roster';
import { createChampionship } from '../src/sim/championship';
import { computeCarPhysics } from '../src/sim/stats';
import { createCar, stepCar, carSpeed, type CarState } from '../src/sim/car';
import { applyCarStats } from '../src/sim/carStats';
import { buildTrack, type TrackDef } from '../src/sim/track';
import { getShopCatalogItems } from '../src/ui/shopView';
import { SIM_DT } from '../src/core/loop';

const STRAIGHT_TRACK = buildTrack({
  id: 'straight_test',
  name: 'Straight Test',
  width: 2,
  pieces: [{ kind: 'straight', len: 100 }],
} as TrackDef);

describe('Driver skills, landingSpeedRetention, and Gordo shop fidelity', () => {
  it('landingSpeedRetention preserves more speed upon landing for Jumping skill', () => {
    // Katarina Lyons: +1 Jumping (docs/RESEARCH.md line 370)
    const katarina = DRIVERS.find((d) => d.id === 'katarina')!;
    // Snake Sanders: 0 Jumping (docs/RESEARCH.md line 367)
    const snake = DRIVERS.find((d) => d.id === 'snake')!;

    const katarinaPhysics = computeCarPhysics(katarina.skills, 'dirtDevil', {
      armor: 0, engine: 0, tires: 0, shocks: 0, forward: 1, drop: 1, boost: 1,
    });
    const snakePhysics = computeCarPhysics(snake.skills, 'dirtDevil', {
      armor: 0, engine: 0, tires: 0, shocks: 0, forward: 1, drop: 1, boost: 1,
    });

    // Katarina has 0.95 retention vs Snake default 0.92
    expect(katarinaPhysics.landingSpeedRetention).toBeCloseTo(0.95, 4);
    expect(snakePhysics.landingSpeedRetention).toBeCloseTo(0.92, 4);

    // Create two identical cars airborne with horizontal velocity 30 u/s and vertical velocity 5 u/s
    const carKatarina = createCar({ pos: { x: 0, y: 0 }, z: 7, heading: 0 }, 'dirtDevil', katarinaPhysics);
    carKatarina.vel = { x: 30, y: 0 };
    carKatarina.vz = 5;
    carKatarina.grounded = false;

    const carSnake = createCar({ pos: { x: 0, y: 0 }, z: 7, heading: 0 }, 'dirtDevil', snakePhysics);
    carSnake.vel = { x: 30, y: 0 };
    carSnake.vz = 5;
    carSnake.grounded = false;

    const neutralInput = { throttle: 0, steer: 0, fire: false, drop: false, boost: false, hardTurn: false };

    // Step simulation until both cars touch down on the road
    for (let t = 0; t < 60; t++) {
      stepCar(carKatarina, neutralInput, STRAIGHT_TRACK, SIM_DT);
      stepCar(carSnake, neutralInput, STRAIGHT_TRACK, SIM_DT);
    }

    // Both cars have touched down and grounded
    expect(carKatarina.grounded).toBe(true);
    expect(carSnake.grounded).toBe(true);

    // Katarina's car retained strictly more speed upon landing thanks to +1 Jumping
    expect(carSpeed(carKatarina)).toBeGreaterThan(carSpeed(carSnake));
  });

  it('applyCarStats dynamically updates player and AI opponent cars', () => {
    const champ = createChampionship();
    const cars: CarState[] = [
      createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 }, 'dirtDevil'),
      createCar({ pos: { x: 0, y: 5 }, z: 6, heading: 0 }, 'dirtDevil'),
      createCar({ pos: { x: 0, y: 10 }, z: 6, heading: 0 }, 'dirtDevil'),
      createCar({ pos: { x: 0, y: 15 }, z: 6, heading: 0 }, 'dirtDevil'),
    ];

    applyCarStats(cars, champ);

    // Player car has computed stats matching initial Snake driver
    expect(cars[0]!.stats).toBeDefined();
    expect(cars[0]!.stats!.accel).toBeGreaterThan(0);
    expect(cars[0]!.maxArmor).toBe(300); // 3 spheres * 100

    // AI Opponents have sourced stats: skills 0, level 0 parts, armor matching player
    expect(cars[1]!.stats).toBeDefined();
    expect(cars[1]!.stats!.landingSpeedRetention).toBeCloseTo(0.92, 4);
    expect(cars[1]!.maxArmor).toBe(300);

    expect(cars[2]!.stats).toBeDefined();
    expect(cars[2]!.stats!.landingSpeedRetention).toBeCloseTo(0.92, 4);
    expect(cars[2]!.maxArmor).toBe(300);

    expect(cars[3]!.stats).toBeDefined();
    expect(cars[3]!.stats!.landingSpeedRetention).toBeCloseTo(0.92, 4);
    expect(cars[3]!.maxArmor).toBe(300);

    // Dynamic update test: Player selects Katarina Lyons (+1 Cornering, +1 Jumping)
    const katarina = DRIVERS.find((d) => d.id === 'katarina')!;
    champ.driver = katarina;
    applyCarStats(cars, champ);

    expect(cars[0]!.stats!.landingSpeedRetention).toBeCloseTo(0.95, 4);

    // Dynamic update test: Player purchases Rhino Skin Armor upgrade (Lv 1)
    // docs/RESEARCH.md line 403: Opponents upgrade their armor ("Body") when you do.
    champ.upgrades.armor = 1;
    applyCarStats(cars, champ);

    expect(cars[0]!.maxArmor).toBe(400); // 4 spheres * 100
    expect(cars[0]!.armor).toBe(400);
    // Every AI car upgrades to armor level 1 (400)
    expect(cars[1]!.maxArmor).toBe(400);
    expect(cars[2]!.maxArmor).toBe(400);
    expect(cars[3]!.maxArmor).toBe(400);

    // Dynamic update test: Player purchases Hydrosprings Shocks (Lv 1)
    champ.upgrades.shocks = 1;
    applyCarStats(cars, champ);

    // 0.92 base + 0.03 (jumping) + 0.02 (shocks lv 1) = 0.97
    expect(cars[0]!.stats!.landingSpeedRetention).toBeCloseTo(0.97, 4);
  });

  it('getShopCatalogItems presents authentic items and prices from docs/RESEARCH.md', () => {
    const champ = createChampionship();
    champ.money = 50000; // Enough for early upgrades

    const items = getShopCatalogItems(champ);
    const itemMap = new Map(items.map((it) => [it.id, it]));

    // Check Armor Lv 1 Rhino Skin price: $24,000 (docs/RESEARCH.md line 471)
    const armor = itemMap.get('armor')!;
    expect(armor.cost).toBe(24000);
    expect(armor.detail).toContain('Rhino Skin');

    // Check Engine Lv 1 War Hammer price: $40,000 (docs/RESEARCH.md line 470)
    const engine = itemMap.get('engine')!;
    expect(engine.cost).toBe(40000);
    expect(engine.detail).toContain('War Hammer');

    // Check Shocks Lv 1 Hydrosprings price: $20,000 (docs/RESEARCH.md line 472)
    const shocks = itemMap.get('shocks')!;
    expect(shocks.cost).toBe(20000);
    expect(shocks.detail).toContain('Hydrosprings');

    // Check Tires Lv 1 Road Warriors price: $30,000 (docs/RESEARCH.md line 473)
    const tires = itemMap.get('tires')!;
    expect(tires.cost).toBe(30000);
    expect(tires.detail).toContain('Road Warriors');

    // Check Armament prices for Dirt Devil:
    // VK Plasma Rifle: $14,000 (docs/RESEARCH.md line 453)
    const forward = itemMap.get('forward')!;
    expect(forward.cost).toBe(14000);
    expect(forward.label).toContain('VK Plasma Rifle');

    // BF's Slip Sauce: $20,000 (docs/RESEARCH.md line 456)
    const drop = itemMap.get('drop')!;
    expect(drop.cost).toBe(20000);
    expect(drop.label).toContain("BF's Slip Sauce");

    // Locust Jump Jets: $6,000 (docs/RESEARCH.md line 459)
    const boost = itemMap.get('boost')!;
    expect(boost.cost).toBe(6000);
    expect(boost.label).toContain('Locust Jump Jets');

    // Purchase Rhino Skin ($24,000)
    armor.buy();

    expect(champ.upgrades.armor).toBe(1);
    expect(champ.money).toBe(50000 - 24000); // $26,000 remaining
  });
});
