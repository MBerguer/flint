import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

export const CHEM6_4_PIECES: Piece[] = [
  { kind: 'straight', len: 5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 5, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
];

export const CHEM6_4_GRID: string[] = [
  '###.....',
  '#.#.....',
  '#.#.....',
  '#.#.....',
  '#.######',
  '#......#',
  '#......#',
  '########',
];

export function buildChem6Track4(): TrackGeometry {
  return buildTrack({
    id: 'chem6-4',
    name: 'Chem VI 4',
    width: 0.6,
    pieces: CHEM6_4_PIECES,
    start: { row: 7, col: 2, heading: 0 },
    grid: CHEM6_4_GRID,
  });
}
