import { describe, expect, it } from 'vitest';
import { ROM_CONSTANTS, ROM_TRACK_META } from '../src/data/tracks/romData';
import { ROM_PLANET_PALETTES } from '../src/data/romPalettes';
import { PLANET_TRACK_ENTRIES, getTrackForRace, getHazardsForTrack } from '../src/data/tracks/allTracks';
import { projectOnTrack } from '../src/sim/track';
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

  it('matches exact ROM distances, flat crossroads (bogmire-4, nho-2, inferno-1), and drivable T-Junction shortcuts', () => {
    const countCliffs = (p: PlanetType, race: number) =>
      getTrackForRace(p, race).samples.filter((s) => s.cliffDrop).length;
    expect(countCliffs('bogmire', 4)).toBe(1);
    expect(countCliffs('nho', 2)).toBe(3);
    expect(countCliffs('inferno', 1)).toBe(1);
    expect(countCliffs('newMojave', 1)).toBe(1);
    expect(countCliffs('inferno', 7)).toBe(1);

    // Verify all 3 ROM T-Junction shortcut tracks have drivable altBranches
    for (const [p, race] of [['bogmire', 2], ['newMojave', 1], ['inferno', 4]] as const) {
      const t = getTrackForRace(p, race);
      expect(t.altBranches?.length, `${t.def.id} must have ROM altBranch shortcut`).toBe(1);
      const br = t.altBranches![0]!;
      const mid = br[Math.floor(br.length / 2)]!;
      const proj = projectOnTrack(t, mid.pos);
      expect(proj.onRoad, `${t.def.id} shortcut midpoint must project onRoad`).toBe(true);
    }

    // Verify tight ROM distance scale across all 36 tracks (ideal TILE/BLOCK_SIZE_M = 0.884; includes altBranches road)
    for (const [id, meta] of Object.entries(ROM_TRACK_META)) {
      const [planet, num] = id.split('-') as [PlanetType, string];
      const t = getTrackForRace(planet, Number(num));
      let branchLen = 0;
      for (const br of t.altBranches ?? []) {
        for (let k = 1; k < br.length; k++) {
          branchLen += Math.hypot(br[k]!.pos.x - br[k - 1]!.pos.x, br[k]!.pos.y - br[k - 1]!.pos.y);
        }
      }
      const ratio = (t.length + branchLen) / meta.lengthM;
      expect(ratio, `${id} scale ${ratio.toFixed(3)} out of ROM bounds`).toBeGreaterThan(0.78);
      expect(ratio, `${id} scale ${ratio.toFixed(3)} out of ROM bounds`).toBeLessThan(0.96);
    }
  });
});
