import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

export const CHEM6_2_PIECES: Piece[] = [
  { kind: 'straight', len: 1.5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.5, width: 0.6 },
];

export function buildChem6Track2(): TrackGeometry {
  return buildTrack({
    id: 'chem6-2',
    name: 'Chem VI 2',
    width: 0.6,
    pieces: CHEM6_2_PIECES,
    start: { row: 6, col: 0, heading: 270 },
  });
}
