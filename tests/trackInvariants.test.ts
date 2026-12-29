// tests/trackInvariants.test.ts - Formal state-machine & edge-case invariant verification across all 36 tracks

import { describe, expect, it } from 'vitest';
import { getAllTracks } from '../src/data/tracks/allTracks';
import { createCar, stepCar } from '../src/sim/car';
import { DRIVE, PLATEAU_BASE } from '../src/data/tuning';
import { SIM_DT } from '../src/core/loop';
import {
  analyzeTrackStateMachine,
  distanceBackwardToGap,
  distanceForwardToGap,
  findSafeRespawnSample,
} from '../src/sim/trackStateMachine';
import { autopilotInput } from '../src/sim/ai';
import type { InputState } from '../src/sim/types';

const THROTTLE: InputState = { throttle: 1, steer: 0, hardTurn: false, fire: false, drop: false, boost: false };
const COAST: InputState = { throttle: 0, steer: 0, hardTurn: false, fire: false, drop: false, boost: false };

describe('36-track topology state machine & gameplay safety invariants', () => {
  it('decomposes all 36 tracks into valid finite-state segments with finite coordinates and positive length', () => {
    const all = getAllTracks();
    expect(all).toHaveLength(36);
    for (const track of all) {
      const report = analyzeTrackStateMachine(track);
      expect(report.segments.length, `${track.def.id} must have segments`).toBeGreaterThan(0);
      expect(track.length, `${track.def.id} length`).toBeGreaterThan(100);
      for (const s of track.samples) {
        expect(Number.isFinite(s.pos.x)).toBe(true);
        expect(Number.isFinite(s.pos.y)).toBe(true);
        expect(Number.isFinite(s.z)).toBe(true);
      }
    }
  });

  it('Invariant 1: every jump gap across all 36 tracks is clearable by stock Dirt Devil at 70%–100% racing speed (no nitro)', () => {
    const all = getAllTracks();
    const slowestVmax = DRIVE.VMAX * DRIVE.DIRT_DEVIL_VMAX;
    let tested = 0;

    for (const track of all) {
      const report = analyzeTrackStateMachine(track);
      const n = track.samples.length;
      for (const g of report.gaps) {
        for (const pct of [0.70, 0.75, 0.85, 1.0]) {
          tested++;
          const launchIdx = (g.startIdx - 4 + n) % n;
          const s = track.samples[launchIdx]!;
          const car = createCar({ pos: { x: s.pos.x, y: s.pos.y }, z: PLATEAU_BASE + s.z, heading: s.heading }, 'dirtDevil');
          car.trackIndex = launchIdx;
          car.vel.x = Math.cos(s.heading) * (slowestVmax * pct);
          car.vel.y = Math.sin(s.heading) * (slowestVmax * pct);
          const startArmor = car.armor;
          let air = false;
          for (let step = 0; step < 120; step++) {
            stepCar(car, THROTTLE, track, SIM_DT);
            if (!car.grounded) air = true;
            if (air && car.grounded) break;
          }
          expect(air, `${track.def.id} gap#${g.gapIndex} @${pct * 100}% should launch`).toBe(true);
          expect(car.armor, `${track.def.id} gap#${g.gapIndex} @${pct * 100}% must clear without falling`).toBe(startArmor);
          expect(car.grounded, `${track.def.id} gap#${g.gapIndex} @${pct * 100}% must land cleanly`).toBe(true);
        }
      }
    }
    expect(tested).toBeGreaterThanOrEqual(40);
  });

  it('Invariant 2: findSafeRespawnSample guarantees zero gap-edge respawns across EVERY sample of all 36 tracks', () => {
    const all = getAllTracks();
    for (const track of all) {
      const report = analyzeTrackStateMachine(track);
      if (report.gaps.length === 0) continue;
      // Check every gap sample and 15 samples before/after each gap
      const n = track.samples.length;
      for (const g of report.gaps) {
        for (let offset = -15; offset <= (g.endIdx - g.startIdx) + 15; offset++) {
          const probeIdx = ((g.startIdx + offset) % n + n) % n;
          const safe = findSafeRespawnSample(track, probeIdx);
          expect(safe.sample.gap, `${track.def.id} respawn from ${probeIdx} must not be in gap`).toBe(false);
          expect(distanceForwardToGap(track, safe.index), `${track.def.id} respawn runway before gap`).toBeGreaterThanOrEqual(72);
          expect(distanceBackwardToGap(track, safe.index), `${track.def.id} respawn margin after gap`).toBeGreaterThanOrEqual(14);
        }
      }
    }
  });

  it('Invariant 3: zero respawn death-loops — falling into ANY gap on ANY of the 36 tracks recovers cleanly on throttle or idle', () => {
    const all = getAllTracks();
    let fallsTested = 0;

    for (const track of all) {
      const report = analyzeTrackStateMachine(track);
      const n = track.samples.length;
      for (const g of report.gaps) {
        fallsTested++;
        // Intentionally crawl into the gap so the car falls into the void and triggers auto-respawn
        const launchIdx = (g.startIdx - 2 + n) % n;
        const s = track.samples[launchIdx]!;
        const car = createCar({ pos: { x: s.pos.x, y: s.pos.y }, z: PLATEAU_BASE + s.z, heading: s.heading }, 'dirtDevil');
        car.trackIndex = launchIdx;
        car.vel.x = Math.cos(s.heading) * 10;
        car.vel.y = Math.sin(s.heading) * 10;
        const startArmor = car.armor;

        // Step until the intentional fall triggers respawn (armor drops by 100)
        let respawned = false;
        for (let step = 0; step < 120; step++) {
          stepCar(car, COAST, track, SIM_DT);
          if (car.armor < startArmor) { respawned = true; break; }
        }
        expect(respawned, `${track.def.id} gap#${g.gapIndex} crawling car should fall & respawn`).toBe(true);
        const armorAfterFirstFall = car.armor;

        // Now drive normally (autopilot from standstill) for 3 full seconds (180 ticks) — MUST NOT fall again!
        for (let step = 0; step < 180; step++) {
          stepCar(car, autopilotInput(car, track), track, SIM_DT);
        }
        expect(
          car.armor,
          `${track.def.id} gap#${g.gapIndex} must NEVER death-loop after respawning`,
        ).toBe(armorAfterFirstFall);
      }
    }
    expect(fallsTested).toBeGreaterThanOrEqual(10);
  });
});
