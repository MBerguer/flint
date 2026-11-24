import { describe, expect, it } from 'vitest';
import {
  getAllTracks,
  getTrackForRace,
  getTrackIndexForRace,
  PLANET_TRACK_ENTRIES,
} from '../src/data/tracks/allTracks';
import {
  PLANET_ORDER,
  PLANET_RACES_COUNT,
  type PlanetType,
} from '../src/sim/championship';
import { createCar, stepCar } from '../src/sim/car';
import { autopilotInput } from '../src/sim/ai';
import { stepLaps } from '../src/sim/race';
import { PLATEAU_BASE } from '../src/data/tuning';
import { SIM_DT } from '../src/core/loop';

describe('All 36 tracks build and close', () => {
  it('builds all 36 distinct tracks in the game', () => {
    const all = getAllTracks();
    expect(all).toHaveLength(36);

    const ids = new Set(all.map((t) => t.def.id));
    expect(ids.size).toBe(36);

    for (const track of all) {
      expect(track.samples.length).toBeGreaterThan(10);
      expect(track.closureError).toBeLessThan(0.05);
      expect(track.headingError).toBeLessThan(1e-4);
    }
  });

  it('has the exact track count per planet matching RESEARCH.md', () => {
    expect(PLANET_TRACK_ENTRIES.chem6).toHaveLength(4);
    expect(PLANET_TRACK_ENTRIES.drakonis).toHaveLength(5);
    expect(PLANET_TRACK_ENTRIES.bogmire).toHaveLength(6);
    expect(PLANET_TRACK_ENTRIES.newMojave).toHaveLength(7);
    expect(PLANET_TRACK_ENTRIES.nho).toHaveLength(7);
    expect(PLANET_TRACK_ENTRIES.inferno).toHaveLength(7);
  });
});

describe('Championship season visits each track twice', () => {
  it('visits every track on each planet exactly twice in season order', () => {
    for (const planet of PLANET_ORDER) {
      const raceCount = PLANET_RACES_COUNT[planet];
      const trackEntries = PLANET_TRACK_ENTRIES[planet];
      const numTracks = trackEntries.length;

      // Each track is visited twice: raceCount must equal 2 * numTracks
      expect(raceCount).toBe(numTracks * 2);

      const visits = new Map<number, number>();
      for (let race = 1; race <= raceCount; race++) {
        const idx = getTrackIndexForRace(planet, race);
        visits.set(idx, (visits.get(idx) ?? 0) + 1);

        const track = getTrackForRace(planet, race);
        expect(track).toBeDefined();
        expect(track.samples.length).toBeGreaterThan(10);
      }

      // Verify every track was visited exactly 2 times
      expect(visits.size).toBe(numTracks);
      for (let i = 0; i < numTracks; i++) {
        expect(visits.get(i)).toBe(2);
      }
    }
  });
});

describe('All 36 tracks overpass & racing trajectory audit', () => {
  it('has zero flat 2D self-crossings (every crossing has >= 2 units of overpass elevation clearance)', () => {
    for (const track of getAllTracks()) {
      const n = track.samples.length;
      for (let i = 0; i < n; i += 4) {
        for (let j = i + 60; j < n; j += 4) {
          if (n - (j - i) < 60) continue;
          const a = track.samples[i]!;
          const b = track.samples[j]!;
          const dist2d = Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y);
          if (dist2d < 10) {
            expect(
              Math.abs(a.z - b.z),
              `${track.def.id} flat crossing between sample ${i} and ${j}`,
            ).toBeGreaterThanOrEqual(2.0);
          }
        }
      }
    }
  });

  it('completes a clean lap under 30s with zero wrong-way triggers on all 36 tracks', () => {
    for (const track of getAllTracks()) {
      const start = track.samples[0]!;
      const car = createCar({ pos: { x: start.pos.x, y: start.pos.y }, z: PLATEAU_BASE + start.z, heading: start.heading });
      let wrongWayTicks = 0;
      for (let step = 0; step < 1800 && car.lap.lap < 1; step++) {
        stepCar(car, autopilotInput(car, track), track, SIM_DT);
        stepLaps([car], track, SIM_DT);
        if (car.lap.wrongWay) wrongWayTicks++;
      }
      expect(car.lap.lap, `${track.def.id} must complete lap 1 within 30s`).toBe(1);
      expect(wrongWayTicks, `${track.def.id} must not trigger false wrongWay`).toBe(0);
    }
  }, 20_000);
});
