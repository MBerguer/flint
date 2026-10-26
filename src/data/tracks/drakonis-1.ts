import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createSlimePuddle, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const DRAKONIS_1_PIECES: Piece[] = [
  { kind: 'straight', len: 5, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
  { kind: 'turn', dir: 'R', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 3, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 4, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 7, width: 0.6 },
  { kind: 'turn', dir: 'L', angle: 90, radius: 0.5, width: 0.6 },
  { kind: 'straight', len: 2, width: 0.6 },
];

export const DRAKONIS_1_GRID: string[] = [
  '######..',
  '#....#..',
  '#....#..',
  '#....###',
  '#......#',
  '#......#',
  '#......#',
  '########',
];

export function buildDrakonisTrack1(): TrackGeometry {
  return buildTrack({
    id: 'drakonis-1',
    name: 'Drakonis 1',
    width: 0.6,
    pieces: DRAKONIS_1_PIECES,
    start: { row: 7, col: 2, heading: 0 },
    grid: DRAKONIS_1_GRID,
  });
}

export function createDrakonis1Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;

  // Place green slime puddles at corner entries
  if (smps.length > 100) {
    const slimeSampleIdx = Math.floor(smps.length * 0.35);
    const smp1 = smps[slimeSampleIdx]!;
    hazards.push(createSlimePuddle(1, { x: smp1.pos.x, y: smp1.pos.y }, smp1.z + 6));

    const slimeSampleIdx2 = Math.floor(smps.length * 0.7);
    const smp2 = smps[slimeSampleIdx2]!;
    hazards.push(createSlimePuddle(2, { x: smp2.pos.x, y: smp2.pos.y }, smp2.z + 6));

    // Place turbo arrows on the long straightaways
    const turboSampleIdx = Math.floor(smps.length * 0.15);
    const smpTurbo = smps[turboSampleIdx]!;
    hazards.push(createTurboArrow(3, { x: smpTurbo.pos.x, y: smpTurbo.pos.y }, smpTurbo.z + 6, smpTurbo.heading));

    const turboSampleIdx2 = Math.floor(smps.length * 0.85);
    const smpTurbo2 = smps[turboSampleIdx2]!;
    hazards.push(createTurboArrow(4, { x: smpTurbo2.pos.x, y: smpTurbo2.pos.y }, smpTurbo2.z + 6, smpTurbo2.heading));
  }

  return hazards;
}
