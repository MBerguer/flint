import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createOilPuddle, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const NEWMOJAVE_3_PIECES: Piece[] = [
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2.58, width: 0.6 },
  { kind: 'gap', len: 0.84, width: 0.6 },
  { kind: 'straight', len: 2.58, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 6.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 6.0, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1.0, width: 0.6 },
];

export function buildNewMojaveTrack3(): TrackGeometry {
  return buildTrack({
    id: 'newMojave-3',
    name: 'New Mojave 3',
    width: 0.6,
    pieces: NEWMOJAVE_3_PIECES,
    start: { row: 2, col: 7, heading: 270 },
  });
}

export function createNewMojave3Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;
  if (smps.length > 50) {
    const s1 = smps[Math.floor(smps.length * 0.28)]!;
    hazards.push(createOilPuddle(1, { x: s1.pos.x, y: s1.pos.y }, s1.z + 6));
    const s2 = smps[Math.floor(smps.length * 0.68)]!;
    hazards.push(createTurboArrow(2, { x: s2.pos.x, y: s2.pos.y }, s2.z + 6, s2.heading));
  }
  return hazards;
}
