import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createSnowBank, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const NHO_2_PIECES: Piece[] = [
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 0.6, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 3.6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 0.6, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 3.6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 0.6, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 1.2, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 0.6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
];

export function buildNhoTrack2(): TrackGeometry {
  return buildTrack({
    id: 'nho-2',
    name: 'Nho 2',
    width: 0.6,
    pieces: NHO_2_PIECES,
    start: { row: 5, col: 4, heading: 0 },
  });
}

export function createNho2Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;
  if (smps.length > 50) {
    const s1 = smps[Math.floor(smps.length * 0.28)]!;
    hazards.push(createSnowBank(1, { x: s1.pos.x, y: s1.pos.y }, s1.z + 6));
    const s2 = smps[Math.floor(smps.length * 0.68)]!;
    hazards.push(createTurboArrow(2, { x: s2.pos.x, y: s2.pos.y }, s2.z + 6, s2.heading));
  }
  return hazards;
}
