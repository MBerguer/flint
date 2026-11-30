import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createSnowBank, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const NHO_1_PIECES: Piece[] = [
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 6, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
];

export const NHO_1_GRID: string[] = [
  '.######.',
  '.#....#.',
  '.#....#.',
  '.#..###.',
  '.#..#...',
  '.#..#...',
  '.#..####',
  '.####...',
];

export function buildNhoTrack1(): TrackGeometry {
  return buildTrack({
    id: 'nho-1',
    name: 'Nho 1',
    width: 0.6,
    pieces: NHO_1_PIECES,
    start: { row: 0, col: 3, heading: 0 },
    grid: NHO_1_GRID,
  });
}

export function createNho1Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;

  if (smps.length > 80) {
    // Snow banks on corners
    const snowIdx1 = Math.floor(smps.length * 0.22);
    const smp1 = smps[snowIdx1]!;
    hazards.push(createSnowBank(301, { x: smp1.pos.x, y: smp1.pos.y }, smp1.z + 6));

    const snowIdx2 = Math.floor(smps.length * 0.62);
    const smp2 = smps[snowIdx2]!;
    hazards.push(createSnowBank(302, { x: smp2.pos.x, y: smp2.pos.y }, smp2.z + 6));

    // Turbo arrow on the long back straight
    const turboIdx = Math.floor(smps.length * 0.42);
    const smpTurbo = smps[turboIdx]!;
    hazards.push(createTurboArrow(303, { x: smpTurbo.pos.x, y: smpTurbo.pos.y }, smpTurbo.z + 6, smpTurbo.heading));
  }

  return hazards;
}
