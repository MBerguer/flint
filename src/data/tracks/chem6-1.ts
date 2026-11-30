import type { TrackSpec } from '../../sim/trackGrid';

/**
 * Chem VI track 1: plain square ring on the full 8x8 grid, clockwise (dir: 'W') starting on a clean
 * flat bottom straight with 4 straight tiles behind the line (matches docs/reference/snes-start-grid.png).
 * Two slope bands on the far straights: one tile up by one level on each far straight, back down on the next tile.
 */
export const CHEM6_1: TrackSpec = {
  id: 'chem6-1',
  planet: 'chem6',
  name: 'Chem VI 1',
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
  start: { row: 7, col: 3, dir: 'W' },
  width: 0.6,
  heights: { '0,4': 1, '3,0': 1 },
};
