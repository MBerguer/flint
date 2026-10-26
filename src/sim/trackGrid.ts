import { buildTrack, LEVEL_IN_TILES, type Piece, type TrackGeometry } from './track';

/** Race direction of a grid tile; heading 0 points along +x and positive turns are left. */
export type GridDirection = 'N' | 'E' | 'S' | 'W';

export interface TrackStart {
  row: number;
  col: number;
  dir: GridDirection;
}

/**
 * Authoring format of a track: an array of grid rows of road tiles (`#`, `S` for the start line) and empty
 * cells (`.`). Heights (D4.2 step 4) become slope pieces; features are accepted as data but not handled yet.
 */
export interface TrackSpec {
  id: string;
  planet: string;
  name: string;
  grid: string[];
  start: TrackStart;
  /** Road width in tiles. */
  width?: number;
  /** Plateau level per tile in levels of 0.25 TILE, keys "row,col". A change between consecutive tiles is a slope. */
  heights?: Record<string, number>;
}

/** Hard cap on the tile walk; longer runs are refused instead of silently edited. */
export const MAX_TRACK_STEPS = 64;

const TURN_ANGLE = 90;
const TURN_RADIUS = 0.5;

export const HEADING: Record<GridDirection, number> = { E: 0, N: 90, W: 180, S: 270 };
const DELTA: Record<GridDirection, { dr: number; dc: number }> = {
  E: { dr: 0, dc: 1 },
  N: { dr: -1, dc: 0 },
  W: { dr: 0, dc: -1 },
  S: { dr: 1, dc: 0 },
};

function dirOf(heading: number): GridDirection {
  switch (heading) {
    case 0:
      return 'E';
    case 90:
      return 'N';
    case 180:
      return 'W';
    default:
      return 'S';
  }
}

function turnHeading(heading: number, dir: 'L' | 'R'): number {
  const delta = dir === 'L' ? TURN_ANGLE : -TURN_ANGLE;
  const next = heading + delta;
  return ((next % 360) + 360) % 360;
}

function stepByHeading(r: number, c: number, heading: number): { r: number; c: number } {
  const d = DELTA[dirOf(heading)];
  return { r: r + d.dr, c: c + d.dc };
}

function tileAt(grid: string[], r: number, c: number): string | undefined {
  if (r < 0 || r >= grid.length) return undefined;
  const row = grid[r];
  if (row === undefined) return undefined;
  return row[c];
}

function isRoad(grid: string[], r: number, c: number): boolean {
  const ch = tileAt(grid, r, c);
  return ch === '#' || ch === 'S';
}

/** Plateau level of a tile in levels of 0.25 TILE; empty or unlisted tiles rest on the ground (level 0). */
function heightAt(grid: string[], heights: Record<string, number> | undefined, r: number, c: number): number {
  const row = grid[r];
  if (row === undefined) return 0;
  const level = heights?.[`${r},${c}`];
  if (level === undefined) return 0;
  return level;
}

/**
 * Walks the track grid tile by tile and turns it into the list of pieces that `buildTrack` replays.
 * Follows docs/DESIGN.md section 4.2 steps 1, 2, 3, 4 and 5.
 */
export function specToPieces(spec: TrackSpec): Piece[] {
  const grid = spec.grid;
  const pieces: Piece[] = [];
  const width = spec.width ?? 2;
  const startHeading = HEADING[spec.start.dir];
  let row = spec.start.row;
  let col = spec.start.col;
  let heading = startHeading;
  let steps = 0;
  let emitted = false;
  let level = heightAt(grid, spec.heights, row, col);

  if (!isRoad(grid, row, col)) {
    throw new Error(`track ${spec.id} start tile (${row},${col}) is not a road tile`);
  }

  const push = (piece: Piece) => {
    steps += 1;
    if (steps > MAX_TRACK_STEPS) {
      throw new Error(`track ${spec.id} needs ${steps} steps, more than the ${MAX_TRACK_STEPS} step limit`);
    }
    pieces.push(piece);
    emitted = true;
  };

  const seen = new Set<string>();
  for (;;) {
    if (emitted && row === spec.start.row && col === spec.start.col && heading === startHeading) break;
    const state = `${row},${col},${heading}`;
    if (seen.has(state)) {
      throw new Error(`track ${spec.id} revisits tile (${row},${col}) facing ${dirOf(heading)} before closing`);
    }
    seen.add(state);
    const ahead = stepByHeading(row, col, heading);
    const aheadCh = tileAt(grid, ahead.r, ahead.c);
    if (aheadCh === '.') {
      const after = stepByHeading(ahead.r, ahead.c, heading);
      const afterCh = tileAt(grid, after.r, after.c);
      if (afterCh === '#' || afterCh === 'S') {
        push({ kind: 'gap', len: 1, width });
        row = ahead.r;
        col = ahead.c;
        continue;
      }
      const left = stepByHeading(row, col, turnHeading(heading, 'L'));
      const right = stepByHeading(row, col, turnHeading(heading, 'R'));
      if (isRoad(grid, left.r, left.c) || isRoad(grid, right.r, right.c)) {
        const turnDir: 'L' | 'R' = isRoad(grid, left.r, left.c) ? 'L' : 'R';
        push({ kind: 'turn', dir: turnDir, angle: TURN_ANGLE, radius: TURN_RADIUS, width });
        heading = turnHeading(heading, turnDir);
        continue;
      }
      throw new Error(`track ${spec.id} dead end at tile (${ahead.r},${ahead.c})`);
    }
    if (aheadCh === '#' || aheadCh === 'S') {
      const nextLevel = heightAt(grid, spec.heights, ahead.r, ahead.c);
      const rise = (nextLevel - level) * LEVEL_IN_TILES;
      if (nextLevel !== level) {
        push({ kind: 'slope', len: 1, rise, width });
      } else {
        push({ kind: 'straight', len: 1, width });
      }
      level = nextLevel;
      row = ahead.r;
      col = ahead.c;
      continue;
    }
    const left = stepByHeading(row, col, turnHeading(heading, 'L'));
    const right = stepByHeading(row, col, turnHeading(heading, 'R'));
    const turnDir: 'L' | 'R' = isRoad(grid, left.r, left.c) ? 'L' : 'R';
    const turnTile = turnDir === 'L' ? left : right;
    if (!isRoad(grid, turnTile.r, turnTile.c)) {
      throw new Error(`track ${spec.id} dead end at tile (${row},${col}) facing ${dirOf(heading)}`);
    }
    push({ kind: 'turn', dir: turnDir, angle: TURN_ANGLE, radius: TURN_RADIUS, width });
    heading = turnHeading(heading, turnDir);
  }

  return pieces;
}

/** Builds the full track geometry of a grid spec through the shared piece list. */
export function buildTrackFromSpec(spec: TrackSpec): TrackGeometry {
  return buildTrack({
    id: spec.id,
    name: spec.name,
    width: spec.width ?? 2,
    pieces: specToPieces(spec),
    start: { row: spec.start.row, col: spec.start.col, heading: HEADING[spec.start.dir] },
    grid: spec.grid,
    heights: spec.heights,
  });
}
