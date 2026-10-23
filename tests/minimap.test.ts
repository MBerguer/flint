import { describe, expect, it } from 'vitest';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { roadCells, TRACK_CELLS } from '../src/ui/minimap';

/**
 * Task T014: the minimap draws the track grid of the 8x8 grid. The Chem VI track is a plain ring, so the road has
 * to be exactly the 28 border tiles and no interior tile.
 */
describe('minimap track grid', () => {
  it('marks the 28 road tiles of the plain ring and no interior tile', () => {
    const track = buildTrackFromSpec(CHEM6_1);
    const cells = roadCells(track);
    let roadCount = 0;
    for (let i = 0; i < cells.length; i += 1) {
      const row = Math.floor(i / TRACK_CELLS);
      const col = i % TRACK_CELLS;
      const isRoad = cells[i] ?? false;
      const border = row === 0 || row === TRACK_CELLS - 1 || col === 0 || col === TRACK_CELLS - 1;
      expect(isRoad, `the cell ${row},${col} must be road exactly when it is on the border`).toBe(border);
      if (isRoad) roadCount += 1;
    }
    expect(roadCount).toBe(28);
  });
});
