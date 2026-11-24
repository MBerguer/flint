import type { TrackGeometry } from '../sim/track';
import type { CarState } from '../sim/car';
import { CAR_COLORS } from '../render/carMesh';

/**
 * The 1P minimap of the original (docs/ART-TARGET.md "HUD"): the track centreline drawn as a thick light-grey
 * line with a dark outline, no box, and one dot per car in the car's paint colour. It is drawn in the same
 * isometric orientation as the camera, so "up the screen" on the map is "up the screen" in the race.
 */
export const MINIMAP_SIZE = 168;
const PAD = 12;
const LINE = '#c9ccd3';
const OUTLINE = 'rgba(0, 0, 0, 0.75)';

/** Isometric projection matching the camera: grid x/y to screen, before fitting into the canvas. */
const iso = (x: number, y: number) => ({ u: (x + y) * 0.7071, v: (x - y) * 0.7071 * Math.sin(Math.atan(0.5)) });

interface Fit {
  scale: number;
  ox: number;
  oy: number;
}

const fits = new WeakMap<TrackGeometry, Fit>();

function fitFor(track: TrackGeometry): Fit {
  const cached = fits.get(track);
  if (cached) return cached;
  let minU = Infinity;
  let maxU = -Infinity;
  let minV = Infinity;
  let maxV = -Infinity;
  for (const s of track.samples) {
    const p = iso(s.pos.x, s.pos.y);
    minU = Math.min(minU, p.u);
    maxU = Math.max(maxU, p.u);
    minV = Math.min(minV, p.v);
    maxV = Math.max(maxV, p.v);
  }
  const inner = MINIMAP_SIZE - PAD * 2;
  const scale = inner / Math.max(maxU - minU, maxV - minV, 1);
  const fit = {
    scale,
    ox: PAD + (inner - (maxU - minU) * scale) / 2 - minU * scale,
    oy: PAD + (inner - (maxV - minV) * scale) / 2 - minV * scale,
  };
  fits.set(track, fit);
  return fit;
}

/** Canvas pixel position of a sim-space point on the minimap. */
export function minimapPoint(track: TrackGeometry, x: number, y: number): { x: number; y: number } {
  const f = fitFor(track);
  const p = iso(x, y);
  return { x: f.ox + p.u * f.scale, y: f.oy + p.v * f.scale };
}

export function createMinimap(parent: HTMLElement, playerId = 0): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.id = playerId === 0 ? 'minimap' : `minimap-p${playerId}`;
  canvas.width = MINIMAP_SIZE;
  canvas.height = MINIMAP_SIZE;
  const topPos = playerId === 1 ? 'calc(50% + 8px)' : '8px';
  canvas.style.cssText = `position:absolute;top:${topPos};left:8px;width:${MINIMAP_SIZE}px;height:${MINIMAP_SIZE}px;`;
  parent.appendChild(canvas);
  return canvas;
}

function strokeTrack(ctx: CanvasRenderingContext2D, track: TrackGeometry, width: number, color: string): void {
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.beginPath();
  let pen = false;
  for (const s of track.samples) {
    if (s.gap) {
      pen = false;
      continue;
    }
    const p = minimapPoint(track, s.pos.x, s.pos.y);
    if (pen) ctx.lineTo(p.x, p.y);
    else ctx.moveTo(p.x, p.y);
    pen = true;
  }
  ctx.closePath();
  ctx.stroke();
}

const trackCaches = new WeakMap<TrackGeometry, HTMLCanvasElement>();

function getTrackLayer(track: TrackGeometry): HTMLCanvasElement | null {
  if (typeof document === 'undefined') return null;
  const cached = trackCaches.get(track);
  if (cached) return cached;
  const off = document.createElement('canvas');
  off.width = MINIMAP_SIZE;
  off.height = MINIMAP_SIZE;
  const octx = off.getContext('2d');
  if (!octx) return null;
  strokeTrack(octx, track, 9, OUTLINE);
  strokeTrack(octx, track, 5, LINE);
  trackCaches.set(track, off);
  return off;
}

export function drawMinimap(canvas: HTMLCanvasElement, track: TrackGeometry, cars: CarState[]): void {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.clearRect(0, 0, MINIMAP_SIZE, MINIMAP_SIZE);
  const layer = getTrackLayer(track);
  if (layer) {
    ctx.drawImage(layer, 0, 0);
  } else {
    strokeTrack(ctx, track, 9, OUTLINE);
    strokeTrack(ctx, track, 5, LINE);
  }
  // draw the player last so its dot is always on top
  for (let i = cars.length - 1; i >= 0; i -= 1) {
    const car = cars[i]!;
    if (car.armor <= 0) continue;
    const p = minimapPoint(track, car.pos.x, car.pos.y);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 5.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `#${(CAR_COLORS[i] ?? 0xffffff).toString(16).padStart(6, '0')}`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
    ctx.fill();
  }
}
