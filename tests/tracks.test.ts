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
