import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createLavaPool, createTurboArrow, createReverseTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const INFERNO_6_PIECES: Piece[] = [
  {
    "kind": "straight",
    "len": 5,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "L",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 7,
    "width": 0.6
  },
  {
    "kind": "gap",
    "len": 1,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "L",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "gap",
    "len": 1,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "L",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 4,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "L",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "R",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "R",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "L",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 2,
    "width": 0.6
  },
  {
    "kind": "turn",
    "dir": "L",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  }
];

export const INFERNO_6_GRID: string[] = [
  "###.##..",
  "#....#..",
  "#..#####",
  "#..#.#.#",
  "#..#.#.#",
  "#..###..",
  "#......#",
  "##S#####"
];

export function buildInfernoTrack6(): TrackGeometry {
  return buildTrack({
    id: 'inferno-6',
    name: 'Inferno 6',
    width: 0.6,
    pieces: INFERNO_6_PIECES,
    start: { row: 7, col: 2, heading: 0 },
    grid: INFERNO_6_GRID,
  });
}

export function createInferno6Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;
  if (smps.length > 50) {
    const s1 = smps[Math.floor(smps.length * 0.25)]!;
    hazards.push(createLavaPool(1, { x: s1.pos.x, y: s1.pos.y }, s1.z + 6));
    const s2 = smps[Math.floor(smps.length * 0.5)]!;
    hazards.push(createReverseTurboArrow(2, { x: s2.pos.x, y: s2.pos.y }, s2.z + 6, s2.heading));
    const s3 = smps[Math.floor(smps.length * 0.75)]!;
    hazards.push(createTurboArrow(3, { x: s3.pos.x, y: s3.pos.y }, s3.z + 6, s3.heading));
  }
  return hazards;
}
