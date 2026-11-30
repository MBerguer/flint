import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import {
  createLavaPool,
  createReverseTurboArrow,
  createTurboArrow,
  type SurfaceHazard,
} from '../../sim/hazards';

export const INFERNO_1_PIECES: Piece[] = [
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
];

export const INFERNO_1_GRID: string[] = [
  '...#####',
  '...#...#',
  '...#...#',
  '####...#',
  '#......#',
  '#......#',
  '#......#',
  '########',
];

export function buildInfernoTrack1(): TrackGeometry {
  return buildTrack({
    id: 'inferno-1',
    name: 'Inferno 1',
    width: 0.6,
    pieces: INFERNO_1_PIECES,
    start: { row: 3, col: 2, heading: 0 },
    grid: INFERNO_1_GRID,
  });
}

export function createInferno1Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;

  if (smps.length > 80) {
    // Lava pool
    const lavaIdx1 = Math.floor(smps.length * 0.25);
    const smp1 = smps[lavaIdx1]!;
    hazards.push(createLavaPool(401, { x: smp1.pos.x, y: smp1.pos.y }, smp1.z + 6));

    const lavaIdx2 = Math.floor(smps.length * 0.7);
    const smp2 = smps[lavaIdx2]!;
    hazards.push(createLavaPool(402, { x: smp2.pos.x, y: smp2.pos.y }, smp2.z + 6));

    // Reverse turbo arrow (traps the unwary!)
    const revIdx = Math.floor(smps.length * 0.45);
    const smpRev = smps[revIdx]!;
    hazards.push(
      createReverseTurboArrow(
        403,
        { x: smpRev.pos.x, y: smpRev.pos.y },
        smpRev.z + 6,
        smpRev.heading,
      ),
    );

    // Normal turbo arrow
    const turboIdx = Math.floor(smps.length * 0.88);
    const smpTurbo = smps[turboIdx]!;
    hazards.push(
      createTurboArrow(
        404,
        { x: smpTurbo.pos.x, y: smpTurbo.pos.y },
        smpTurbo.z + 6,
        smpTurbo.heading,
      ),
    );
  }

  return hazards;
}
