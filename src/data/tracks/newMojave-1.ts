import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createOilPuddle, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const NEW_MOJAVE_1_PIECES: Piece[] = [
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
];

export const NEW_MOJAVE_1_GRID: string[] = [
  '...#####',
  '...#...#',
  '...#...#',
  '.###...#',
  '.#.....#',
  '.#######',
  '........',
  '........',
];

export function buildNewMojaveTrack1(): TrackGeometry {
  return buildTrack({
    id: 'new-mojave-1',
    name: 'New Mojave 1',
    width: 0.6,
    pieces: NEW_MOJAVE_1_PIECES,
    start: { row: 0, col: 5, heading: 0 },
    grid: NEW_MOJAVE_1_GRID,
  });
}

export function createNewMojave1Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;

  if (smps.length > 80) {
    // Tar/oil puddles
    const oilIdx1 = Math.floor(smps.length * 0.28);
    const smp1 = smps[oilIdx1]!;
    hazards.push(createOilPuddle(201, { x: smp1.pos.x, y: smp1.pos.y }, smp1.z + 6));

    const oilIdx2 = Math.floor(smps.length * 0.68);
    const smp2 = smps[oilIdx2]!;
    hazards.push(createOilPuddle(202, { x: smp2.pos.x, y: smp2.pos.y }, smp2.z + 6));

    // Turbo arrow on the long bottom straight
    const turboIdx = Math.floor(smps.length * 0.48);
    const smpTurbo = smps[turboIdx]!;
    hazards.push(createTurboArrow(203, { x: smpTurbo.pos.x, y: smpTurbo.pos.y }, smpTurbo.z + 6, smpTurbo.heading));
  }

  return hazards;
}
