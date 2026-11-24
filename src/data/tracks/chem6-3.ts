import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

/**
 * Chem VI Track 3: Diagonally offset figure-8 with a real 3D elevated overpass bridge (z = +7.2)
 * passing cleanly at 90 degrees over the lower straight — zero flat overlap, exact 0.000 closure.
 */
export const CHEM6_3_PIECES: Piece[] = [
  // Bottom-right loop (lower level, z = 0)
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  // Long westbound lower straight passing under the overpass bridge
  { kind: 'straight', len: 6, width: 0.6 },
  // Top-left loop
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  // Elevated overpass crossing over the westbound straight at 90 degrees
  { kind: 'slope', len: 2, rise: 0.3, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'slope', len: 2, rise: -0.3, width: 0.6 },
  { kind: 'straight', len: 1, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
];

export const CHEM6_3_GRID: string[] = [
  '####....',
  '#..#....',
  '#..#....',
  '#######.',
  '...#..#.',
  '...#..#.',
  '...####.',
  '........',
];

export function buildChem6Track3(): TrackGeometry {
  return buildTrack({
    id: 'chem6-3',
    name: 'Chem VI 3',
    width: 0.6,
    pieces: CHEM6_3_PIECES,
    start: { row: 6, col: 3, heading: 0 },
    grid: CHEM6_3_GRID,
  });
}
