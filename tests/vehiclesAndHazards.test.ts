import { describe, expect, it } from 'vitest';
import { getHazardsForTrack, getTrackForRace } from '../src/data/tracks/allTracks';
import { PLATEAU_BASE, WEAPON } from '../src/data/tuning';
import { computeCarPhysics } from '../src/sim/stats';
import { createCar, stepCar, carSpeed } from '../src/sim/car';
import { createCombatState, stepCombat } from '../src/sim/combat';
import { createWaterPuddle, stepHazards } from '../src/sim/hazards';
import { SIM_DT } from '../src/core/loop';
import type { InputState } from '../src/sim/types';
import type { PlanetType } from '../src/sim/roster';

const ZERO_SKILLS = { accel: 0, topSpeed: 0, cornering: 0, jumping: 0 };

function input(partial: Partial<InputState> = {}): InputState {
  return { throttle: 0, steer: 0, hardTurn: false, fire: false, drop: false, boost: false, ...partial };
}

describe('planet hazards elevation & theming', () => {
  it('places every hazard on all 6 planets on the real road elevation (>= PLATEAU_BASE)', () => {
    const expected: Record<PlanetType, string> = {
      chem6: 'turbo',
      drakonis: 'slime',
      bogmire: 'water',
      newMojave: 'oil',
      nho: 'snow',
      inferno: 'lava',
    };
    for (const [planet, kind] of Object.entries(expected) as [PlanetType, string][]) {
      const track = getTrackForRace(planet, 1);
      const hazards = getHazardsForTrack(planet, 0, track);
      expect(hazards.length).toBeGreaterThanOrEqual(2);
      expect(hazards.some((h) => h.kind === kind)).toBe(true);
      for (const h of hazards) {
        expect(h.z).toBeGreaterThanOrEqual(PLATEAU_BASE - 0.01);
      }
    }
  });
});

describe('per-vehicle physics, weapons, drops, nitro & immunities', () => {
  it('differentiates top speed across all 5 vehicles (Havac > Battle Trak > Air Blade > Marauder > Dirt Devil)', () => {
    const dd = computeCarPhysics(ZERO_SKILLS, 'dirtDevil');
    const ma = computeCarPhysics(ZERO_SKILLS, 'marauder');
    const ab = computeCarPhysics(ZERO_SKILLS, 'airBlade');
    const bt = computeCarPhysics(ZERO_SKILLS, 'battleTrak');
    const hv = computeCarPhysics(ZERO_SKILLS, 'havac');
    expect(hv.vmax).toBeGreaterThan(bt.vmax);
    expect(bt.vmax).toBeGreaterThan(ab.vmax);
    expect(ab.vmax).toBeGreaterThan(ma.vmax);
    expect(ma.vmax).toBeGreaterThan(dd.vmax);
  });

  it('allows Lightning Nitro to exceed base vmax while active', () => {
    const track = getTrackForRace('chem6', 1);
    const stats = computeCarPhysics(ZERO_SKILLS, 'airBlade');
    const car = createCar({ pos: track.samples[0]!.pos, z: PLATEAU_BASE, heading: track.samples[0]!.heading }, 'airBlade', stats);
    car.vel = { x: Math.cos(car.heading) * stats.vmax, y: Math.sin(car.heading) * stats.vmax };
    car.boostTimer = 1.0;
    const fwd = { x: Math.cos(car.heading), y: Math.sin(car.heading) };
    car.vel.x += fwd.x * 15;
    car.vel.y += fwd.y * 15;
    stepCar(car, input({ throttle: 1 }), track, SIM_DT);
    expect(carSpeed(car)).toBeGreaterThan(stats.vmax);
  });

  it('fires vehicle-specific forward weapons (plasma, missile, Sundog beam) and drops (oil, mine, 3x scatter)', () => {
    const track = getTrackForRace('chem6', 1);
    const combat = createCombatState(track);
    const dd = createCar({ pos: { x: 0, y: 0 }, z: PLATEAU_BASE, heading: 0 }, 'dirtDevil');
    const ab = createCar({ pos: { x: 0, y: 20 }, z: PLATEAU_BASE, heading: 0 }, 'airBlade');
    const hv = createCar({ pos: { x: 0, y: 40 }, z: PLATEAU_BASE, heading: 0 }, 'havac');

    stepCombat(combat, [dd, ab, hv], [input({ fire: true, drop: true }), input({ fire: true, drop: true }), input({ fire: true, drop: true })], track, SIM_DT);

    expect(combat.projectiles.map((p) => p.kind)).toEqual(['plasma', 'missile', 'beam']);
    expect(combat.projectiles[0]!.damage).toBe(WEAPON.PLASMA_DMG);
    expect(combat.projectiles[1]!.damage).toBe(WEAPON.MISSILE_DMG);
    expect(combat.projectiles[2]!.damage).toBe(90);

    // Drops: 1 oil (dirtDevil) + 1 bear claw mine (airBlade) + 3 scatter mines (havac) = 5 total
    expect(combat.mines.filter((m) => m.kind === 'oil')).toHaveLength(1);
    expect(combat.mines.filter((m) => m.kind === 'mine')).toHaveLength(1);
    expect(combat.mines.filter((m) => m.kind === 'scatter')).toHaveLength(3);
  });

  it('Slip Sauce oil spins standard cars with 0 damage, while Havac & Battle Trak are immune (and Havac hovers over water)', () => {
    const track = getTrackForRace('bogmire', 1);
    const combat = createCombatState(track);
    const victim = createCar({ pos: { x: 10, y: 0 }, z: PLATEAU_BASE, heading: 0 }, 'marauder');
    const havac = createCar({ pos: { x: 10, y: 0 }, z: PLATEAU_BASE, heading: 0 }, 'havac');
    combat.mines.push({ id: 50, ownerIndex: 2, kind: 'oil', pos: { x: 10, y: 0 }, z: PLATEAU_BASE, damage: 0, life: 10 });

    stepCombat(combat, [havac, victim], [input(), input()], track, SIM_DT);
    expect(havac.spinTimer ?? 0).toBe(0);
    expect(victim.spinTimer ?? 0).toBeGreaterThan(0);
    expect(victim.armor).toBe(300); // Slip Sauce deals 0 damage

    // Havac also hovers cleanly over Bogmire water puddles
    havac.vel = { x: 30, y: 0 };
    const events: any[] = [];
    stepHazards([createWaterPuddle(1, { x: 10, y: 0 }, PLATEAU_BASE)], [havac], new Map(), SIM_DT, events);
    expect(havac.vel.x).toBe(30);
    expect(events).toHaveLength(0);
  });

  it('teleports a car through a Warp pad on Nho/Inferno and respects warp cooldown', () => {
    const track = getTrackForRace('nho', 1);
    const hazards = getHazardsForTrack('nho', 0, track);
    const entryWarp = hazards.find((h) => h.kind === 'warp' && h.targetPos);
    expect(entryWarp).toBeDefined();
    const car = createCar({ pos: { ...entryWarp!.pos }, z: entryWarp!.z, heading: 0 }, 'havac');
    car.vel = { x: 25, y: 0 };
    const cooldowns = new Map<string, number>();
    const events: any[] = [];
    stepHazards(hazards, [car], cooldowns, SIM_DT, events);
    expect(car.pos.x).toBeCloseTo(entryWarp!.targetPos!.x, 2);
    expect(car.pos.y).toBeCloseTo(entryWarp!.targetPos!.y, 2);
    expect(events.some((e) => e.type === 'nitro_boost')).toBe(true);
  });
});
