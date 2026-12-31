import { describe, expect, it } from 'vitest';
import { createCombatState, stepCombat } from '../src/sim/combat';
import { createCar, resolveCarCollisions, stepCar } from '../src/sim/car';
import { stepLaps } from '../src/sim/race';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { WEAPON } from '../src/data/tuning';
import type { InputState } from '../src/sim/types';

const TRACK = buildTrackFromSpec(CHEM6_1);

function testInput(partial: Partial<InputState> = {}): InputState {
  return {
    throttle: 0,
    steer: 0,
    hardTurn: false,
    fire: false,
    drop: false,
    boost: false,
    ...partial,
  };
}

describe('combat mechanics & events', () => {
  it('fires weapon, spawns projectile and emits weapon_fire event', () => {
    const combat = createCombatState(TRACK);
    const car0 = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    car0.forwardCharges = 3;
    const car1 = createCar({ pos: { x: 20, y: 0 }, z: 6, heading: 0 });
    const cars = [car0, car1];

    stepCombat(combat, cars, [testInput({ fire: true })], TRACK, 1 / 60);

    expect(combat.projectiles).toHaveLength(1);
    expect(combat.events).toEqual([{ type: 'weapon_fire', carIndex: 0 }]);
    expect(car0.forwardCharges).toBe(2);
  });

  it('damages target car on projectile hit and emits about_to_blow when armor <= 100', () => {
    const combat = createCombatState(TRACK);
    const car0 = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    const car1 = createCar({ pos: { x: 10, y: 0 }, z: 6, heading: 0 });
    car1.armor = 150;
    const cars = [car0, car1];

    // Spawn projectile directly near car1
    combat.projectiles.push({
      id: 99,
      ownerIndex: 0,
      pos: { x: 9.8, y: 0 },
      vel: { x: 20, y: 0 },
      z: 6,
      damage: 60, // 150 - 60 = 90 (<= 100)
      life: 1.0,
    });

    stepCombat(combat, cars, [testInput()], TRACK, 1 / 60);

    expect(car1.armor).toBe(90);
    const types = combat.events.map((e) => e.type);
    expect(types).toContain('hit');
    expect(types).toContain('about_to_blow');
  });

  it('destroys car when armor drops to zero, triggering explosion event and kill award', () => {
    const combat = createCombatState(TRACK);
    const car0 = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    const car1 = createCar({ pos: { x: 10, y: 0 }, z: 6, heading: 0 });
    car1.armor = 40;
    const cars = [car0, car1];

    combat.projectiles.push({
      id: 99,
      ownerIndex: 0,
      pos: { x: 9.8, y: 0 },
      vel: { x: 20, y: 0 },
      z: 6,
      damage: 60,
      life: 1.0,
    });

    stepCombat(combat, cars, [testInput()], TRACK, 1 / 60);

    expect(car1.armor).toBeLessThanOrEqual(0);
    expect(combat.explosions).toHaveLength(1);
    const types = combat.events.map((e) => e.type);
    expect(types).toContain('explosion');
    expect(types).toContain('rival_destroyed');
    expect((car0 as any).kills).toBe(1);
  });

  it('detonates mine on contact, damaging car and triggering explosion', () => {
    const combat = createCombatState(TRACK);
    const car0 = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    const car1 = createCar({ pos: { x: 5, y: 0 }, z: 6, heading: 0 });
    car1.armor = 180;
    const cars = [car0, car1];

    combat.mines.push({
      id: 101,
      ownerIndex: 0,
      pos: { x: 5.1, y: 0.1 },
      z: 6,
      damage: WEAPON.BEAR_CLAW_DMG, // 90 damage: 180 -> 90
      life: 10,
    });

    stepCombat(combat, cars, [testInput()], TRACK, 1 / 60);

    expect(car1.armor).toBe(90);
    expect(combat.explosions).toHaveLength(1);
    const types = combat.events.map((e) => e.type);
    expect(types).toContain('hit');
    expect(types).toContain('about_to_blow');
  });

  it('all charges refill at every lap: empties all three charges, crosses the line, and finds them full again', () => {
    const car = createCar({ pos: TRACK.samples[0]!.pos, z: 6, heading: TRACK.samples[0]!.heading });
    car.maxForwardCharges = 5;
    car.maxDropCharges = 4;
    car.maxBoostCharges = 3;

    // Empty all charges
    car.forwardCharges = 0;
    car.dropCharges = 0;
    car.boostCharges = 0;
    car.charges = 0;

    // Simulate car having completed half lap and approaching finish line
    car.lap.progress = TRACK.length - 0.5;
    const fwd = { x: Math.cos(TRACK.samples[0]!.heading), y: Math.sin(TRACK.samples[0]!.heading) };
    car.vel = { x: fwd.x * 20, y: fwd.y * 20 };

    stepLaps([car], TRACK, 0.1);

    expect(car.lap.lap).toBe(1);
    expect(car.forwardCharges).toBe(5);
    expect(car.dropCharges).toBe(4);
    expect(car.boostCharges).toBe(3);
    expect(car.charges).toBe(5);
  });

  it('triggers explosion, respawn delay, and invulnerable drop-in when armor drops to zero from ramming/fall', () => {
    const combat = createCombatState(TRACK);
    const start = TRACK.samples[0]!;
    const car = createCar({ pos: { x: start.pos.x, y: start.pos.y }, z: 14, heading: start.heading });
    car.maxArmor = 400;
    car.armor = 0; // killed by ramming or falling (respawnTimer starts at 0)
    car.vel = { x: 20, y: 0 };

    stepCombat(combat, [car], [testInput()], TRACK, 1 / 60);
    expect(car.respawnTimer).toBeGreaterThan(0);
    expect(combat.events.some((e) => e.type === 'explosion')).toBe(true);
    expect(combat.explosions.length).toBeGreaterThan(0);

    // Advance past respawn delay
    for (let i = 0; i < 180; i++) {
      stepCombat(combat, [car], [testInput()], TRACK, 1 / 60);
    }
    expect(car.armor).toBe(400);
    expect(car.invulnTimer).toBeGreaterThan(0);
  });

  it('a kill awards money but adds no charge', () => {
    const combat = createCombatState(TRACK);
    const car0 = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    car0.charges = 2;
    car0.forwardCharges = 2;
    car0.money = 500;

    const car1 = createCar({ pos: { x: 10, y: 0 }, z: 6, heading: 0 });
    car1.armor = 20;
    const cars = [car0, car1];

    combat.projectiles.push({
      id: 202,
      ownerIndex: 0,
      pos: { x: 9.8, y: 0 },
      vel: { x: 20, y: 0 },
      z: 6,
      damage: 50,
      life: 1.0,
    });

    stepCombat(combat, cars, [testInput()], TRACK, 1 / 60);

    expect(car1.armor).toBeLessThanOrEqual(0);
    expect(car0.kills).toBe(1);
    expect(car0.money).toBe(1500); // Received $1,000 for the kill
    expect(car0.charges).toBe(2); // No charge added
    expect(car0.forwardCharges).toBe(2); // No forward charge added
  });

  it('car-to-car collision damages both cars with harder hit dealing more damage and falling off track damages car', () => {
    // 1. Soft ram vs hard ram
    const softA = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    const softB = createCar({ pos: { x: 1.5, y: 0 }, z: 6, heading: 0 });
    softA.vel = { x: 4, y: 0 };
    softB.vel = { x: 0, y: 0 };
    resolveCarCollisions([softA, softB]);

    const softDamageA = 300 - softA.armor;
    const softDamageB = 300 - softB.armor;
    expect(softDamageA).toBeGreaterThan(0);
    expect(softDamageB).toBeGreaterThan(0);

    const hardA = createCar({ pos: { x: 0, y: 0 }, z: 6, heading: 0 });
    const hardB = createCar({ pos: { x: 1.5, y: 0 }, z: 6, heading: 0 });
    hardA.vel = { x: 16, y: 0 };
    hardB.vel = { x: 0, y: 0 };
    resolveCarCollisions([hardA, hardB]);

    const hardDamageA = 300 - hardA.armor;
    const hardDamageB = 300 - hardB.armor;
    expect(hardDamageA).toBeGreaterThan(softDamageA);
    expect(hardDamageB).toBeGreaterThan(softDamageB);

    // 2. Falling off track damages car
    const fallingCar = createCar({ pos: TRACK.samples[0]!.pos, z: 6, heading: 0 });
    fallingCar.grounded = false;
    fallingCar.z = -2; // Road is at z=6, so z=-2 is 8 units below road (< roadZ - 6)
    stepCar(fallingCar, testInput(), TRACK, 1 / 60);

    expect(fallingCar.armor).toBe(200); // 300 - 100
    expect(fallingCar.grounded).toBe(true);
    expect(fallingCar.z).toBe(14);
  });

  it('floor pickups are strictly money/armor and one-shot per race (never respawn)', () => {
    const combat = createCombatState(TRACK);
    expect(combat.pickups.every((p) => p.kind === 'money' || p.kind === 'armor')).toBe(true);
    const first = combat.pickups[0]!;
    const car = createCar({ pos: { x: first.pos.x, y: first.pos.y }, z: first.z, heading: 0 });
    stepCombat(combat, [car], [testInput()], TRACK, 1 / 60);
    expect(first.active).toBe(false);
    // Advance 20 seconds: pickup must NEVER respawn in SNES rules
    for (let t = 0; t < 1200; t++) stepCombat(combat, [car], [testInput()], TRACK, 1 / 60);
    expect(first.active).toBe(false);
  });

  it('tier-1 cars (dirtDevil/marauder) jump without nitro; tier-2+ (airBlade/battleTrak/havac) nitro without jumping & missiles home gently', () => {
    const combat = createCombatState(TRACK);
    const jumper = createCar({ pos: { x: 0, y: 0 }, z: 14, heading: 0 }, 'dirtDevil');
    jumper.boostCharges = 2;
    const nitroCar = createCar({ pos: { x: 0, y: 20 }, z: 14, heading: 0 }, 'airBlade');
    nitroCar.boostCharges = 2;
    nitroCar.forwardCharges = 2;
    const rival = createCar({ pos: { x: 24, y: 25 }, z: 14, heading: 0 }, 'marauder');

    stepCombat(combat, [jumper, nitroCar, rival], [testInput({ boost: true }), testInput({ boost: true, fire: true }), testInput()], TRACK, 1 / 60);
    // Jumper jumps vertically with zero horizontal nitro acceleration
    expect(jumper.grounded).toBe(false);
    expect(jumper.vz).toBeGreaterThan(5);
    expect(jumper.vel.x).toBe(0);
    // Air Blade stays grounded with nitro thrust and fires a homing missile
    expect(nitroCar.grounded).toBe(true);
    expect(nitroCar.vel.x).toBeGreaterThan(0);
    const missile = combat.projectiles[0]!;
    expect(missile.kind).toBe('missile');
    // Step 10 ticks: missile should curve upward (+y) toward rival at y=25
    for (let t = 0; t < 10; t++) stepCombat(combat, [jumper, nitroCar, rival], [testInput(), testInput(), testInput()], TRACK, 1 / 60);
    expect(missile.vel.y).toBeGreaterThan(0.5);
  });
});
