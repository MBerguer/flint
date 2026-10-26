import { describe, expect, it } from 'vitest';
import { buildTrackFromSpec, specToPieces, MAX_TRACK_STEPS, type TrackSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { buildChem6Track2 } from '../src/data/tracks/chem6-2';
import { buildChem6Track3 } from '../src/data/tracks/chem6-3';
import { buildChem6Track4 } from '../src/data/tracks/chem6-4';
import { LEVEL_IN_TILES, TILE } from '../src/sim/track';

const ROAD_WIDTH = 2;

/** Plain ring on the full 8x8 grid: the perimeter of an 8x8 square, 28 road tiles. */
const plainRing: TrackSpec = {
  id: 'plain-ring',
  planet: 'chem6',
  name: 'Plain Ring',
  grid: [
    '########',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '########',
  ],
  start: { row: 7, col: 0, dir: 'E' },
  width: ROAD_WIDTH,
};

/** Small ring on a 3x3 grid: the perimeter of a 3x3 square. */
const tinyRing: TrackSpec = {
  id: 'tiny-ring',
  planet: 'chem6',
  name: 'Tiny Ring',
  grid: ['###', '#.#', '###'],
  start: { row: 2, col: 0, dir: 'E' },
  width: ROAD_WIDTH,
};

/** The same plain ring with one empty tile on the bottom straight: a single jump. */
const gapRing: TrackSpec = {
  ...plainRing,
  id: 'gap-ring',
  grid: [
    '########',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '#......#',
    '###.####',
  ],
};

/** Open straight that never comes back to the start tile. */
const deadEnd: TrackSpec = {
  id: 'dead-end',
  planet: 'chem6',
  name: 'Dead End',
  grid: ['#####'],
  start: { row: 0, col: 0, dir: 'E' },
};

/** Long straight that walks past the step limit before it closes. */
const longLine: TrackSpec = {
  id: 'long-line',
  planet: 'chem6',
  name: 'Long Line',
  grid: ['#'.repeat(70)],
  start: { row: 0, col: 0, dir: 'E' },
};

describe('specToPieces', () => {
  it('closes a plain 8x8 ring and walks 28 tiles', () => {
    const pieces = specToPieces(plainRing);
    expect(pieces.filter((p) => p.kind === 'straight')).toHaveLength(28);
    const track = buildTrackFromSpec(plainRing);
    expect(track.closureError).toBeLessThan(0.05);
    expect(track.headingError).toBeLessThan(1e-6);
  });

  it('closes a 3x3 ring', () => {
    const track = buildTrackFromSpec(tinyRing);
    expect(track.closureError).toBeLessThan(0.05);
    expect(track.headingError).toBeLessThan(1e-6);
  });

  it('produces exactly one gap piece and closes when a straight has one empty tile', () => {
    const pieces = specToPieces(gapRing);
    expect(pieces.filter((p) => p.kind === 'gap')).toHaveLength(1);
    const track = buildTrackFromSpec(gapRing);
    expect(track.closureError).toBeLessThan(0.05);
    expect(track.samples.some((s) => s.gap)).toBe(true);
  });

  it('throws on a grid with a dead end', () => {
    expect(() => specToPieces(deadEnd)).toThrow(/dead end/);
    expect(() => buildTrackFromSpec(deadEnd)).toThrow(/dead end/);
  });

  it('throws when the walk needs more than the step limit', () => {
    expect(() => specToPieces(longLine)).toThrow(new RegExp(`more than the ${MAX_TRACK_STEPS} step limit`));
  });
});

describe('heights and slopes', () => {
  it('turns a height change between consecutive tiles into a slope', () => {
    const track = buildTrackFromSpec({ ...plainRing, id: 'height-ring', heights: { '0,4': 1 } });
    expect(track.samples.some((s) => Math.abs(s.z - LEVEL_IN_TILES * TILE) < 1e-6)).toBe(true);
  });

  it('gives Chem VI track 1 the two slope bands and closes on the new heights', () => {
    const pieces = specToPieces(CHEM6_1);
    expect(pieces.filter((p) => p.kind === 'slope')).toHaveLength(4);
    const track = buildTrackFromSpec(CHEM6_1);
    const maxZ = Math.max(...track.samples.map((s) => s.z));
    expect(maxZ).toBeCloseTo(LEVEL_IN_TILES * TILE, 5);
    expect(track.closureError).toBeLessThan(0.05);
  });

  it('builds Chem VI tracks 2, 3 and 4 with low closure error', () => {
    for (const builder of [buildChem6Track2, buildChem6Track3, buildChem6Track4]) {
      const track = builder();
      expect(track.samples.length).toBeGreaterThan(10);
      expect(track.closureError).toBeLessThan(0.05);
    }
  });
});
