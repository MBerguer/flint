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
import { createStartGrid, stepLaps } from '../src/sim/race';
import { projectOnTrack } from '../src/sim/track';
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

describe('All 36 tracks flat X-intersection & racing trajectory audit', () => {
  it('models all 18 SNES 2D crossings as authentic flat 4-way X-intersections (zero fake overpasses)', () => {
    let flatCrossings = 0;
    for (const track of getAllTracks()) {
      const n = track.samples.length;
      const seen: { i: number; j: number }[] = [];
      for (let i = 0; i < n; i += 2) {
        for (let j = i + 40; j < n; j += 2) {
          if (n - (j - i) < 40) continue;
          const a = track.samples[i]!;
          const b = track.samples[j]!;
          if (Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y) < 4.5) {
            if (!seen.some((c) => Math.abs(c.i - i) < 25 && Math.abs(c.j - j) < 25)) {
              seen.push({ i, j });
              expect(
                Math.abs(a.z - b.z),
                `${track.def.id} crossing (${i},${j}) must be a flat SNES 4-way X-intersection`,
              ).toBeLessThan(0.5);
              flatCrossings++;
            }
          }
        }
      }
    }
    expect(flatCrossings).toBe(18);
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

  it('spawns all 4 (Classic) and 6 (Edition 2027) start-grid cars aligned (< 5 deg) with zero wall clipping on all 36 tracks', () => {
    const MAX_HEADING_DIFF_DEG = 5;
    const CAR_HALF_WIDTH = 1.1;
    const angleDiffDeg = (a: number, b: number): number => {
      const d = ((((a - b) % (Math.PI * 2)) + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      return Math.abs((d * 180) / Math.PI);
    };

    const all = getAllTracks();
    expect(all).toHaveLength(36);

    const chem6_1 = all.find((t) => t.def.id === 'chem6-1')!;
    expect(angleDiffDeg(chem6_1.samples[0]!.heading, Math.PI)).toBeLessThan(1e-3);

    // 34 ROM tracks start heading NW (180°) or NE (90°); newMojave-7 & nho-7 start E (0°) so their one-way ROM jumps align
    const romEastStart = new Set(['newMojave-7', 'nho-7']);
    for (const track of all) {
      const deg = (((track.samples[0]!.heading * 180) / Math.PI) % 360 + 360) % 360;
      const expected = romEastStart.has(track.def.id)
        ? Math.abs(deg) < 5 || Math.abs(deg - 360) < 5
        : Math.abs(deg - 180) < 5 || Math.abs(deg - 90) < 5;
      expect(expected, `${track.def.id} start heading ${deg.toFixed(1)}° must match ROM start direction`).toBe(true);
    }

    for (const track of all) {
      const startHeading = track.samples[0]!.heading;
      for (const count of [4, 6] as const) {
        const cars = createStartGrid(track, count);
        expect(cars).toHaveLength(count);
        for (let idx = 0; idx < cars.length; idx++) {
          const car = cars[idx]!;
          const diffDeg = angleDiffDeg(car.heading, startHeading);
          expect(
            diffDeg,
            `${track.def.id} (${count}P) car ${idx} heading diff ${diffDeg.toFixed(2)}° exceeds ${MAX_HEADING_DIFF_DEG}°`,
          ).toBeLessThan(MAX_HEADING_DIFF_DEG);

          const proj = projectOnTrack(track, car.pos);
          const smp = track.samples[proj.index]!;
          expect(
            Math.abs(proj.lateral) + CAR_HALF_WIDTH,
            `${track.def.id} (${count}P) car ${idx} clips track edge (lat=${proj.lateral.toFixed(2)}, halfW=${(smp.width / 2).toFixed(2)})`,
          ).toBeLessThanOrEqual(smp.width / 2);
        }
      }
    }
  });
});
