import { describe, expect, it } from 'vitest';
import { getAllTracks } from '../src/data/tracks/allTracks';
import { createCar, stepCar } from '../src/sim/car';
import { DRIVE, JUMP, PLATEAU_BASE } from '../src/data/tuning';
import { SIM_DT } from '../src/core/loop';
import type { InputState } from '../src/sim/types';

const THROTTLE_ONLY: InputState = {
  throttle: 1,
  steer: 0,
  hardTurn: false,
  fire: false,
  drop: false,
  boost: false,
};

const COAST: InputState = {
  throttle: 0,
  steer: 0,
  hardTurn: false,
  fire: false,
  drop: false,
  boost: false,
};

describe('SNES 36-track hills, ramp launch, gravity & void-fall physics', () => {
  it('gives every track with straights or crossings real elevation relief (hills, waves, or overpasses)', () => {
    const all = getAllTracks();
    expect(all).toHaveLength(36);
    let withElevation = 0;
    for (const t of all) {
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (const s of t.samples) {
        if (s.z < minZ) minZ = s.z;
        if (s.z > maxZ) maxZ = s.z;
      }
      if (maxZ - minZ >= 2.0) withElevation++;
    }
    // 29 of the 36 SNES tracks have >= 2.0 units of real elevation relief (the remaining 7 are genuinely flat SNES tracks/figure-8s)
    expect(withElevation).toBeGreaterThanOrEqual(29);
  });

  it('clears every single jump gap across all 36 tracks with the slowest starter car (Dirt Devil) at racing speed', () => {
    const all = getAllTracks();
    const slowestVmax = DRIVE.VMAX * DRIVE.DIRT_DEVIL_VMAX;
    let totalGapsTested = 0;

    for (const track of all) {
      const n = track.samples.length;
      for (let i = 1; i < n; i++) {
        if (track.samples[i]!.gap && !track.samples[i - 1]!.gap) {
          totalGapsTested++;
          // Spawn 4 samples before the gap edge at full Dirt Devil racing speed
          const launchIdx = (i - 4 + n) % n;
          const s = track.samples[launchIdx]!;
          const car = createCar(
            {
              pos: { x: s.pos.x, y: s.pos.y },
              z: PLATEAU_BASE + s.z,
              heading: s.heading,
            },
            'dirtDevil',
          );
          car.trackIndex = launchIdx;
          car.vel.x = Math.cos(s.heading) * slowestVmax;
          car.vel.y = Math.sin(s.heading) * slowestVmax;
          const startArmor = car.armor;
          let wentAirborne = false;

          for (let step = 0; step < 90; step++) {
            stepCar(car, THROTTLE_ONLY, track, SIM_DT);
            if (!car.grounded) wentAirborne = true;
            if (wentAirborne && car.grounded) break;
          }

          expect(wentAirborne, `${track.def.id} gap@${i} should launch car airborne`).toBe(true);
          expect(car.armor, `${track.def.id} gap@${i} must be cleared cleanly without falling`).toBe(startArmor);
          expect(car.grounded, `${track.def.id} gap@${i} must land cleanly on far lip`).toBe(true);
        }
      }
    }

    expect(totalGapsTested).toBeGreaterThanOrEqual(10);
  });

  it('actually drops a slow/crawling car into the void instead of teleporting it onto the far edge', () => {
    const track = getAllTracks().find((t) => t.def.id === 'inferno-3')!;
    const n = track.samples.length;
    const gapStart = track.samples.findIndex((s, idx) => idx > 0 && s.gap && !track.samples[idx - 1]!.gap);
    expect(gapStart).toBeGreaterThan(0);

    const launchIdx = (gapStart - 2 + n) % n;
    const s = track.samples[launchIdx]!;
    const car = createCar(
      {
        pos: { x: s.pos.x, y: s.pos.y },
        z: PLATEAU_BASE + s.z,
        heading: s.heading,
      },
      'dirtDevil',
    );
    car.trackIndex = launchIdx;
    // Crawling speed (12 u/s) — far too slow to clear a 20-unit abyss without Nitro or Jump Jets!
    car.vel.x = Math.cos(s.heading) * 12;
    car.vel.y = Math.sin(s.heading) * 12;
    const startArmor = car.armor;

    for (let step = 0; step < 120; step++) {
      stepCar(car, COAST, track, SIM_DT);
    }

    expect(car.armor, 'Slow car entering a gap must fall into the void and take fall damage').toBeLessThan(startArmor);
  });

  it('lets Jump Jets save a car at moderate speed across a gap', () => {
    const track = getAllTracks().find((t) => t.def.id === 'nho-5')!;
    const n = track.samples.length;
    const gapStart = track.samples.findIndex((s, idx) => idx > 0 && s.gap && !track.samples[idx - 1]!.gap);
    const launchIdx = (gapStart - 2 + n) % n;
    const s = track.samples[launchIdx]!;
    const car = createCar(
      {
        pos: { x: s.pos.x, y: s.pos.y },
        z: PLATEAU_BASE + s.z,
        heading: s.heading,
      },
      'marauder',
    );
    car.trackIndex = launchIdx;
    car.vel.x = Math.cos(s.heading) * 26;
    car.vel.y = Math.sin(s.heading) * 26;
    car.vz = JUMP.JET_VY;
    const startArmor = car.armor;

    for (let step = 0; step < 90; step++) {
      stepCar(car, THROTTLE_ONLY, track, SIM_DT);
      if (step > 10 && car.grounded) break;
    }

    expect(car.armor).toBe(startArmor);
    expect(car.grounded).toBe(true);
  });

  it('launches a racing-speed car airborne off a SNES ramped X-intersection (e.g. bogmire-4) and lands cleanly', () => {
    const track = getAllTracks().find((t) => t.def.id === 'bogmire-4')!;
    const n = track.samples.length;
    // Find the first crossing rampita approach (where z climbs > 0.5)
    const rampStart = track.samples.findIndex((s, idx) => idx > 10 && s.z > 0.5 && track.samples[idx - 1]!.z <= 0.5);
    expect(rampStart).toBeGreaterThan(10);
    const launchIdx = (rampStart - 6 + n) % n;
    const s = track.samples[launchIdx]!;
    const car = createCar(
      { pos: { x: s.pos.x, y: s.pos.y }, z: PLATEAU_BASE + s.z, heading: s.heading },
      'marauder',
    );
    car.trackIndex = launchIdx;
    car.vel.x = Math.cos(s.heading) * 34;
    car.vel.y = Math.sin(s.heading) * 34;
    const startArmor = car.armor;
    let wentAirborne = false;

    for (let step = 0; step < 90; step++) {
      stepCar(car, THROTTLE_ONLY, track, SIM_DT);
      if (!car.grounded) wentAirborne = true;
      if (wentAirborne && car.grounded) break;
    }

    expect(wentAirborne, 'Car hitting bogmire-4 intersection rampita at speed must launch airborne').toBe(true);
    expect(car.armor).toBe(startArmor);
    expect(car.grounded).toBe(true);
  });

  it('drops a car into the void when Jump Jets carry it sideways over the curb wall off the track', () => {
    const track = getAllTracks().find((t) => t.def.id === 'drakonis-1')!;
    const s = track.samples[10]!;
    const nx = -Math.sin(s.heading);
    const ny = Math.cos(s.heading);
    const car = createCar(
      { pos: { x: s.pos.x + nx * 3.0, y: s.pos.y + ny * 3.0 }, z: PLATEAU_BASE + s.z, heading: s.heading + Math.PI / 2 },
      'marauder',
    );
    car.trackIndex = 10;
    // Launch upward with Jump Jets while moving sideways off the track edge
    car.vz = JUMP.JET_VY;
    car.vel.x = nx * 24;
    car.vel.y = ny * 24;
    const startArmor = car.armor;

    for (let step = 0; step < 150; step++) {
      stepCar(car, COAST, track, SIM_DT);
    }

    expect(car.armor, 'Jumping off the side of the track must fall into the void and deal fall damage').toBeLessThan(startArmor);
  });
});
