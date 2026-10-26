import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

export const CHEM6_3_PIECES: Piece[] = [
  // Bottom loop
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  // Cross to top loop
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  // Cross back to bottom loop
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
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
