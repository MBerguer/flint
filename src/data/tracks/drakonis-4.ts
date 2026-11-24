import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { createSlimePuddle, createTurboArrow, type SurfaceHazard } from '../../sim/hazards';

export const DRAKONIS_4_PIECES: Piece[] = [
  {
    "kind": "straight",
    "len": 6,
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
    "kind": "turn",
    "dir": "R",
    "angle": 90,
    "radius": 0.5,
    "width": 0.6
  },
  {
    "kind": "slope",
    "len": 1.5,
    "rise": 0.3,
    "width": 0.6
  },
  {
    "kind": "straight",
    "len": 3,
    "width": 0.6
  },
  {
    "kind": "slope",
    "len": 1.5,
    "rise": -0.3,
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
    "len": 1,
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

export const DRAKONIS_4_GRID: string[] = [
  "..####..",
  "..#..#..",
  "###..#..",
  "#....#..",
  "#....#..",
  "##S#####",
  ".....#.#",
  ".....###"
];

export function buildDrakonisTrack4(): TrackGeometry {
  return buildTrack({
    id: 'drakonis-4',
    name: 'Drakonis 4',
    width: 0.6,
    pieces: DRAKONIS_4_PIECES,
    start: { row: 5, col: 0, heading: 0 },
    grid: DRAKONIS_4_GRID,
  });
}

export function createDrakonis4Hazards(track: TrackGeometry): SurfaceHazard[] {
  const hazards: SurfaceHazard[] = [];
  const smps = track.samples;
  if (smps.length > 50) {
    const s1 = smps[Math.floor(smps.length * 0.3)]!;
    hazards.push(createSlimePuddle(1, { x: s1.pos.x, y: s1.pos.y }, s1.z + 6));
    const s2 = smps[Math.floor(smps.length * 0.7)]!;
    hazards.push(createTurboArrow(2, { x: s2.pos.x, y: s2.pos.y }, s2.z + 6, s2.heading));
  }
  return hazards;
}
