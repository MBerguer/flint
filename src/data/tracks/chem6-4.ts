import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

export const CHEM6_4_PIECES: Piece[] = [
  { kind: 'straight', len: 1.5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 5.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 5.5, width: 0.6 },
];

export function buildChem6Track4(): TrackGeometry {
  return buildTrack({
    id: 'chem6-4',
    name: 'Chem VI 4',
    width: 0.6,
    pieces: CHEM6_4_PIECES,
    start: { row: 8, col: 6, heading: 0 },
  });
}
