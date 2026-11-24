import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createSnowBank, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const NHO_7_PIECES: Piece[] = [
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
  },
  {
    "kind": "straight",
    "len": 3,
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
    "len": 1,
    "width": 0.6
  },
  {
    "kind": "gap",
    "len": 1,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 1,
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
    "kind": "slope",
    "len": 2,
    "rise": 0.3,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 4,
    "width": 0.6
  },
  {
    "kind": "slope",
    "len": 2,
    "rise": -0.3,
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

export const NHO_7_GRID: string[] = [
  "###.##..",
  "#....#..",
  "####.#S#",
  "...#...#",
  "...#...#",
  "####.###",
  "#....#..",
  "######.."
];

export function buildNhoTrack7(): TrackGeometry {
  return buildTrack({
    id: 'nho-7',
    name: 'Nho 7',
    width: 0.6,
    pieces: NHO_7_PIECES,
    start: { row: 2, col: 6, heading: 0 },
    grid: NHO_7_GRID,
  });
}

export function createNho7Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;
  if (smps.length > 50) {
    const s1 = smps[Math.floor(smps.length * 0.3)]!;
    hazards.push(createSnowBank(1, { x: s1.pos.x, y: s1.pos.y }, s1.z + 6));
    const s2 = smps[Math.floor(smps.length * 0.7)]!;
    hazards.push(createTurboArrow(2, { x: s2.pos.x, y: s2.pos.y }, s2.z + 6, s2.heading));
  }
  return hazards;
}
