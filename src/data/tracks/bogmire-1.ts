import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createWaterPuddle, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const BOGMIRE_1_PIECES: Piece[] = [
  { kind: 'straight', len: 4, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 5, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 1, width: 0.6 },
];

export const BOGMIRE_1_GRID: string[] = [
  '##S###..',
  '#....#..',
  '#....###',
  '###....#',
  '..#....#',
  '..#....#',
  '..#...##',
  '..#####.',
];

export function buildBogmireTrack1(): TrackGeometry {
  return buildTrack({
    id: 'bogmire-1',
    name: 'Bogmire 1',
    width: 0.6,
    pieces: BOGMIRE_1_PIECES,
    start: { row: 0, col: 2, heading: 0 },
    grid: BOGMIRE_1_GRID,
  });
}

export function createBogmire1Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;

  if (smps.length > 80) {
    // Water puddles on sharp corner exits
    const waterIdx1 = Math.floor(smps.length * 0.25);
    const smp1 = smps[waterIdx1]!;
    hazards.push(createWaterPuddle(101, { x: smp1.pos.x, y: smp1.pos.y }, smp1.z + 6));

    const waterIdx2 = Math.floor(smps.length * 0.65);
    const smp2 = smps[waterIdx2]!;
    hazards.push(createWaterPuddle(102, { x: smp2.pos.x, y: smp2.pos.y }, smp2.z + 6));

    // Turbo arrow on the main bottom straight
    const turboIdx = Math.floor(smps.length * 0.45);
    const smpTurbo = smps[turboIdx]!;
    hazards.push(createTurboArrow(103, { x: smpTurbo.pos.x, y: smpTurbo.pos.y }, smpTurbo.z + 6, smpTurbo.heading));
  }

  return hazards;
}
