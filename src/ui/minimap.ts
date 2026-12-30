import type { TrackGeometry } from '../sim/track';
import type { CarState } from '../sim/car';
import { CAR_COLORS } from '../render/carMesh';

/**
 * SNES 1993 authentic 1P minimap:
 *  - Flat 90° top-down view (NOT squashed isometric)
 *  - Draws ONLY the left & right track boundaries (transparent interior so the game shows through
 *    and crossings/overlaps read cleanly just like the SNES original)
 *  - Draws transverse jump/rampita cut lines wherever a gap or rampLip exists, revealing which
 *    direction has a jump at intersections!
 */
export const MINIMAP_SIZE = 168;
const PAD = 14;
const EDGE_LIGHT = '#cfd4dc';
const EDGE_SHADOW = 'rgba(0, 0, 0, 0.88)';
const HALF_TRACK_PX = 3.2;

/** Flat 90° top-down projection matching the SNES minimap grid (+x right, +y up -> -v). */
const topDown = (x: number, y: number) => ({ u: x, v: -y });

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
    const p = topDown(s.pos.x, s.pos.y);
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

/** Canvas pixel position of a sim-space point on the 90° top-down minimap. */
export function minimapPoint(track: TrackGeometry, x: number, y: number): { x: number; y: number } {
  const f = fitFor(track);
  const p = topDown(x, y);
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

function edgePt(track: TrackGeometry, idx: number, side: -1 | 1): { x: number; y: number } {
  const s = track.samples[idx]!;
  const p = minimapPoint(track, s.pos.x, s.pos.y);
  // Heading in sim is (cos h, sin h); in top-down canvas (u=x, v=-y), tangent is (cos h, -sin h)
  // Left/right normal in canvas coords is (sin h, cos h)
  const nx = Math.sin(s.heading);
  const ny = Math.cos(s.heading);
  return { x: p.x + nx * HALF_TRACK_PX * side, y: p.y + ny * HALF_TRACK_PX * side };
}

function strokeTrackBoundaries(
  ctx: CanvasRenderingContext2D,
  track: TrackGeometry,
  lineWidth: number,
  color: string,
): void {
  const smps = track.samples;
  const n = smps.length;
  if (n < 2) return;

  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'butt';

  // Stroke left and right boundary rails separately, breaking cleanly across void gaps
  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    let pen = false;
    for (let i = 0; i <= n; i++) {
      const idx = i % n;
      if (smps[idx]!.gap) {
        pen = false;
        continue;
      }
      const pt = edgePt(track, idx, side);
      if (pen) ctx.lineTo(pt.x, pt.y);
      else ctx.moveTo(pt.x, pt.y);
      pen = true;
    }
    ctx.stroke();
  }

  // Draw SNES-style transverse jump/rampita cut bars at gap lips and crossing rampLips
  ctx.beginPath();
  for (let i = 0; i < n; i++) {
    const cur = smps[i]!;
    const prev = smps[(i - 1 + n) % n]!;
    const next = smps[(i + 1) % n]!;
    const isGapEdge = !cur.gap && (prev.gap || next.gap);
    const isRampCut = Boolean(cur.rampLip) && !cur.gap;
    if (isGapEdge || isRampCut) {
      const L = edgePt(track, i, -1);
      const R = edgePt(track, i, 1);
      ctx.moveTo(L.x, L.y);
      ctx.lineTo(R.x, R.y);
    }
  }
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
  // Dark outer shadow behind boundary lines + crisp metallic SNES rail outline (interior stays transparent!)
  strokeTrackBoundaries(octx, track, 3.6, EDGE_SHADOW);
  strokeTrackBoundaries(octx, track, 1.4, EDGE_LIGHT);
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
    strokeTrackBoundaries(ctx, track, 3.6, EDGE_SHADOW);
    strokeTrackBoundaries(ctx, track, 1.4, EDGE_LIGHT);
  }
  // Draw the player last so its dot is always on top
  for (let i = cars.length - 1; i >= 0; i -= 1) {
    const car = cars[i]!;
    if (car.armor <= 0) continue;
    const p = minimapPoint(track, car.pos.x, car.pos.y);
    ctx.fillStyle = '#000';
    ctx.beginPath();
    ctx.arc(p.x, p.y, 4.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = `#${(CAR_COLORS[i] ?? 0xffffff).toString(16).padStart(6, '0')}`;
    ctx.beginPath();
    ctx.arc(p.x, p.y, 3.3, 0, Math.PI * 2);
    ctx.fill();
  }
}
