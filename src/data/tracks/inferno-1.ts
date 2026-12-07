import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createLavaPool, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const INFERNO_1_PIECES: Piece[] = [
  { kind: 'straight', len: 0.75, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 0.6, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 0.2, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 1.6, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.5, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.28, width: 0.6 },
  { kind: 'gap', len: 0.84, width: 0.6 },
  { kind: 'straight', len: 2.88, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 0.75, width: 0.6 },
];

export function buildInfernoTrack1(): TrackGeometry {
  return buildTrack({
    id: 'inferno-1',
    name: 'Inferno 1',
    width: 0.6,
    pieces: INFERNO_1_PIECES,
    start: { row: 0, col: 1, heading: 0 },
  });
}

export function createInferno1Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;
  if (smps.length > 50) {
    const s1 = smps[Math.floor(smps.length * 0.28)]!;
    hazards.push(createLavaPool(1, { x: s1.pos.x, y: s1.pos.y }, s1.z + 6));
    const s2 = smps[Math.floor(smps.length * 0.68)]!;
    hazards.push(createTurboArrow(2, { x: s2.pos.x, y: s2.pos.y }, s2.z + 6, s2.heading));
  }
  return hazards;
}
