import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createLavaPool, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const INFERNO_3_PIECES: Piece[] = [
  { kind: 'straight', len: 2.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  // T4: Iconic SNES Inferno R3 triple rolling wave leading toward the bottom turbo jump! (total len = 6.0)
  { kind: 'straight', len: 0.45, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.18, width: 0.6 },
  { kind: 'straight', len: 0.25, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.18, width: 0.6 },
  { kind: 'straight', len: 0.25, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.18, width: 0.6 },
  { kind: 'straight', len: 0.25, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.18, width: 0.6 },
  { kind: 'straight', len: 0.25, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.18, width: 0.6 },
  { kind: 'straight', len: 0.25, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.18, width: 0.6 },
  { kind: 'straight', len: 0.4, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.55, width: 0.6 },
  { kind: 'gap', len: 0.9, width: 0.6 },
  { kind: 'straight', len: 2.55, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 0.6, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: 0.35, width: 0.6 },
  { kind: 'straight', len: 0.5, width: 0.6 },
  { kind: 'slope', len: 0.65, rise: -0.35, width: 0.6 },
  { kind: 'straight', len: 1.6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.0, width: 0.6 },
];

export function buildInfernoTrack3(): TrackGeometry {
  return buildTrack({
    id: 'inferno-3',
    name: 'Inferno 3',
    width: 0.6,
    pieces: INFERNO_3_PIECES,
    start: { row: 0, col: 4, heading: 0 },
  });
}

export function createInferno3Hazards(track: TrackGeometry): SurfaceHazard[] {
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
