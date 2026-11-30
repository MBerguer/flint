import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

export const CHEM6_2_PIECES: Piece[] = [
  { kind: 'straight', len: 5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
];

export const CHEM6_2_GRID: string[] = [
  '...#####',
  '...#...#',
  '...#...#',
  '####...#',
  '#......#',
  '#......#',
  '#......#',
  '########',
];

export function buildChem6Track2(): TrackGeometry {
  return buildTrack({
    id: 'chem6-2',
    name: 'Chem VI 2',
    width: 0.6,
    pieces: CHEM6_2_PIECES,
    start: { row: 7, col: 2, heading: 0 },
    grid: CHEM6_2_GRID,
  });
}
