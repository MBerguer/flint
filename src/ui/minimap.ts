import { TILE, type TrackGeometry } from '../sim/track';
import type { CarState } from '../sim/car';

/**
 * Task T014: the 1P minimap of DESIGN.md D8, top-left of the screen, drawing the track grid and the coloured car
 * dots of the race. The original fits an 8 x 8 tile grid on the minimap (RESEARCH.md 2.1).
 */
export const MINIMAP_SIZE = 128;
/** Side of one grid cell on the minimap, in pixels; the grid is square. */
export const TRACK_CELLS = 8;
/** Task T014: car dot colours; the per-driver roster of T024 replaces this fixed palette. */
const CAR_DOT_COLORS = [0xff3b30, 0x4da3ff, 0xffb02e, 0x57d977];
const BACKGROUND_COLOR = '#10121a';
const ROAD_COLOR = '#3f4656';

/**
 * The grid cells (row * TRACK_CELLS + col) that hold road; empty and chasm cells are false. The centerline of the
 * track walks the edges of the grid tiles, so the cells are read off the samples themselves.
 */
export function roadCells(track: TrackGeometry): boolean[] {
  const cells: boolean[] = new Array<boolean>(TRACK_CELLS * TRACK_CELLS).fill(false);
  for (const sample of track.samples) {
    if (sample.gap) continue;
    const col = Math.min(TRACK_CELLS - 1, Math.max(0, Math.floor(sample.pos.x / TILE)));
    const row = Math.min(TRACK_CELLS - 1, Math.max(0, Math.floor(-sample.pos.y / TILE)));
    cells[row * TRACK_CELLS + col] = true;
  }
  return cells;
}

/** Creates the minimap canvas of the 1P HUD and appends it to the top-left overlay layer. */
export function createMinimap(parent: HTMLElement): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.id = 'minimap';
  canvas.width = MINIMAP_SIZE;
  canvas.height = MINIMAP_SIZE;
  parent.appendChild(canvas);
  return canvas;
}

/** Task T014: redraws the track grid and the coloured car dots of every car on the minimap canvas. */
export function drawMinimap(canvas: HTMLCanvasElement, track: TrackGeometry, cars: CarState[]): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const cells = roadCells(track);
  ctx.fillStyle = BACKGROUND_COLOR;
  ctx.fillRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
  const cell = MINIMAP_SIZE / TRACK_CELLS;
  for (let row = 0; row < TRACK_CELLS; row += 1) {
    for (let col = 0; col < TRACK_CELLS; col += 1) {
      const index = row * TRACK_CELLS + col;
      if (!cells[index]) continue;
      ctx.fillStyle = ROAD_COLOR;
      ctx.fillRect(col * cell, row * cell, cell, cell);
    }
  }
  for (let i = 0; i < cars.length; i += 1) {
    const car = cars[i]!;
    const col = Math.min(TRACK_CELLS - 1, Math.max(0, Math.floor(car.pos.x / TILE)));
    const row = Math.min(TRACK_CELLS - 1, Math.max(0, Math.floor(-car.pos.y / TILE)));
    ctx.fillStyle = `#${CAR_DOT_COLORS[i % CAR_DOT_COLORS.length]!.toString(16).padStart(6, '0')}`;
    ctx.beginPath();
    ctx.arc((col + 0.5) * cell, (row + 0.5) * cell, cell * 0.3, 0, Math.PI * 2);
    ctx.fill();
  }
}
