import { describe, expect, it } from 'vitest';
import { ROM_CONSTANTS, ROM_TRACK_META } from '../src/data/tracks/romData';
import { ROM_PLANET_PALETTES } from '../src/data/romPalettes';
import { PLANET_TRACK_ENTRIES, getTrackForRace, getHazardsForTrack } from '../src/data/tracks/allTracks';
import type { PlanetType } from '../src/sim/championship';

describe('ROM track data & palettes integration (rrr-boosty/extracted)', () => {
  it('exposes exact RRR_Info.cs & Obstacle.cs constants', () => {
    expect(ROM_CONSTANTS.BLOCK_SIZE_M).toBeCloseTo(27.1529, 3);
    expect(ROM_CONSTANTS.CATHETUS).toBeCloseTo(1.032796, 5);
    expect(ROM_CONSTANTS.CAM_ANGLE_DEG).toBeCloseTo(14.4775, 3);
    expect(ROM_CONSTANTS.OBSTACLE_LATERAL_M).toBe(6.75);
  });

  it('covers all 36 tracks across all 6 planets with valid 32-pt ROM elevations and obstacle lanes', () => {
    const planets: PlanetType[] = ['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno'];
    let totalTracks = 0;

    for (const p of planets) {
      expect(ROM_PLANET_PALETTES[p].colors.length).toBe(16);
      const count = PLANET_TRACK_ENTRIES[p].length;
      for (let i = 0; i < count; i++) {
        const track = getTrackForRace(p, i);
        const meta = ROM_TRACK_META[track.def.id];
        expect(meta, `missing ROM meta for ${track.def.id}`).toBeDefined();
        expect(meta!.elev.length).toBe(32);
        expect(track.samples[0]!.z).toBeCloseTo(0, 3);
        for (const smp of track.samples) {
          expect(Number.isFinite(smp.z)).toBe(true);
        }
        const hazards = getHazardsForTrack(p, i, track);
        expect(hazards.length).toBeLessThanOrEqual(meta!.hazards.length);
        totalTracks++;
      }
    }
    expect(totalTracks).toBe(36);
  });

  it('includes the 5 previously missing ROM hazards on nho-4/5/6 and inferno-5/7', () => {
    expect(ROM_TRACK_META['nho-4']!.hazards.length).toBe(4);
    expect(ROM_TRACK_META['nho-5']!.hazards.length).toBe(5);
    expect(ROM_TRACK_META['nho-6']!.hazards.length).toBe(5);
    expect(ROM_TRACK_META['inferno-5']!.hazards.length).toBe(8);
    expect(ROM_TRACK_META['inferno-7']!.hazards.length).toBe(7);
  });
});
