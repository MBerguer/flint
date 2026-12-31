import type { Vec2 } from './types';

/**
 * Tracks are authored as a list of pieces, like a slot-car set, walked by a turtle from the start line.
 * Distances are in tiles (TILE world units). Heading 0 points along +x; positive turn angles are left (counter-clockwise).
 */
export const TILE = 24;
/** Distance between centerline samples in world units. */
export const SAMPLE_STEP = 0.5;
/**
 * One height level is 0.25 TILE (DESIGN.md D4.2: plateau levels are of 0.25 TILE); a `slope` piece's rise is in tiles.
 */
export const LEVEL_IN_TILES = 0.25;

export type Piece =
  | { kind: 'straight'; len: number; width?: number }
  /** angle in degrees, radius in tiles to the centerline */
  | { kind: 'turn'; dir: 'L' | 'R'; angle: number; radius: number; width?: number }
  /** a straight that changes height by `rise` tiles (negative goes down) */
  | { kind: 'slope'; len: number; rise: number; width?: number }
  /** a straight with no ground under it: cars must be airborne to cross it */
  | { kind: 'gap'; len: number; width?: number };

export interface TrackDef {
  id: string;
  name: string;
  /** default road width in tiles */
  width: number;
  pieces: Piece[];
  /**
   * Authoring start of the centerline: the start tile and the race direction on it; the centerline begins at the
   * entry edge midpoint of that tile (DESIGN.md D4.2 step 1).
   */
  start?: { row: number; col: number; heading: number };
  /** Authoring grid of road tiles (`#`, `S`) and empty cells (`.`), one string per row; dev tracks may omit it. */
  grid?: string[];
  /** Plateau level per tile in levels of 0.25 TILE, keys "row,col"; empty or unlisted tiles rest on the ground. */
  heights?: Record<string, number>;
}

/**
 * Entry edge midpoint of a grid tile, the point where the centerline of the walk begins (DESIGN.md D4.2 step 1).
 */
function entryEdge(row: number, col: number, heading: number): Vec2 {
  const centre = { x: (col + 0.5) * TILE, y: -(row + 0.5) * TILE };
  const forward = { x: Math.cos(heading), y: Math.sin(heading) };
  const back = { x: -forward.x, y: -forward.y };
  return { x: centre.x + back.x * (TILE / 2), y: centre.y + back.y * (TILE / 2) };
}

export interface TrackSample {
  pos: Vec2;
  /** ground height in world units */
  z: number;
  /** radians */
  heading: number;
  /** arc length from the start line in world units */
  s: number;
  /** road width in world units */
  width: number;
  gap: boolean;
  /** True at the launch lip of a subtle SNES micro-rampita (before a gap or X-crossing jump). */
  rampLip?: boolean;
  /** True at the sheer vertical drop edge of a one-way SNES cliff crossing (impassable in reverse). */
  cliffDrop?: boolean;
  /** True on the short non-drivable drop strip between a one-way cliff lip and the lower road's continuous curb. */
  cliffVoid?: boolean;
}

export interface TrackGeometry {
  def: TrackDef;
  samples: TrackSample[];
  /** Optional drivable ROM T-Junction shortcut branches (e.g. bogmire-2, newMojave-1, inferno-4). */
  altBranches?: readonly TrackSample[][];
  length: number;
  /** distance between the end of the last piece and the start line, in world units; ~0 for a closed loop */
  closureError: number;
  headingError: number;
}

export function buildTrack(def: TrackDef): TrackGeometry {
  const samples: TrackSample[] = [];
  const startHeading = def.start ? (def.start.heading * Math.PI) / 180 : 0;
  const startPos = def.start ? entryEdge(def.start.row, def.start.col, startHeading) : { x: 0, y: 0 };
  let x = startPos.x;
  let y = startPos.y;
  let z = 0;
  let heading = startHeading;
  let s = 0;
  const origin = { x, y, z };
  const push = (width: number, gap: boolean) =>
    samples.push({ pos: { x, y }, z, heading, s, width: width * TILE, gap });

  for (const p of def.pieces) {
    const width = p.width ?? def.width;
    if (p.kind === 'turn') {
      const r = p.radius * TILE;
      const total = (p.angle * Math.PI) / 180;
      const arc = r * total;
      const n = Math.max(1, Math.ceil(arc / SAMPLE_STEP));
      const sign = p.dir === 'L' ? 1 : -1;
      for (let i = 0; i < n; i++) {
        const dTheta = (total / n) * sign;
        // advance along the chord of a small arc
        const chord = 2 * r * Math.sin(Math.abs(dTheta) / 2);
        const mid = heading + dTheta / 2;
        x += Math.cos(mid) * chord;
        y += Math.sin(mid) * chord;
        heading += dTheta;
        s += arc / n;
        push(width, false);
      }
    } else {
      const len = p.len * TILE;
      const n = Math.max(1, Math.ceil(len / SAMPLE_STEP));
      const rise = p.kind === 'slope' ? p.rise * TILE : 0;
      for (let i = 0; i < n; i++) {
        x += Math.cos(heading) * (len / n);
        y += Math.sin(heading) * (len / n);
        z += rise / n;
        s += len / n;
        push(width, p.kind === 'gap');
      }
    }
  }

  const closureError = Math.hypot(x - origin.x, y - origin.y) + Math.abs(z - origin.z);
  const twoPi = Math.PI * 2;
  const rawHeadingErr = (((heading - startHeading) % twoPi) + twoPi) % twoPi;
  return { def, samples, length: s, closureError, headingError: Math.min(rawHeadingErr, twoPi - rawHeadingErr) };
}

export interface TrackProjection {
  index: number;
  s: number;
  /** signed distance from the centerline, positive to the left of travel */
  lateral: number;
  z: number;
  onRoad: boolean;
  gap: boolean;
}

/** Projects a world position onto the track. Pass the previous index as a hint so the search stays local. */
export function projectOnTrack(track: TrackGeometry, pos: Vec2, hint?: number): TrackProjection {
  const n = track.samples.length;
  let best = 0;
  let bestD = Infinity;
  const scan = (from: number, to: number) => {
    for (let k = from; k <= to; k++) {
      const i = ((k % n) + n) % n;
      const p = track.samples[i]!.pos;
      const d = (p.x - pos.x) ** 2 + (p.y - pos.y) ** 2;
      if (d < bestD) {
        bestD = d;
        best = i;
      }
    }
  };
  if (hint === undefined) {
    scan(0, n - 1);
  } else {
    scan(hint - 50, hint + 50);
    // Fallback to global scan only if car was teleported far from previous track sample
    if (bestD > 400) scan(0, n - 1);
  }
  let bestSmp = track.samples[best]!;
  // If the track has ROM T-Junction shortcut branches, check if the car is driving on a branch
  if (track.altBranches && track.altBranches.length > 0) {
    for (const branch of track.altBranches) {
      for (let k = 0; k < branch.length; k++) {
        const bp = branch[k]!.pos;
        const bd = (bp.x - pos.x) ** 2 + (bp.y - pos.y) ** 2;
        if (bd < bestD) {
          bestD = bd;
          bestSmp = branch[k]!;
        }
      }
    }
  }
  const nx = -Math.sin(bestSmp.heading);
  const ny = Math.cos(bestSmp.heading);
  const lateral = (pos.x - bestSmp.pos.x) * nx + (pos.y - bestSmp.pos.y) * ny;
  return {
    index: best,
    s: bestSmp.s,
    lateral,
    z: bestSmp.z,
    onRoad: Math.abs(lateral) <= bestSmp.width / 2,
    gap: bestSmp.gap,
  };
}
