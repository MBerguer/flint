import type { TrackGeometry } from '../sim/track';
import type { CarState } from '../sim/car';
import { CAR_COLORS } from '../render/carMesh';

/**
 * SNES 1993 authentic 1P minimap:
 *  - Flat 90° top-down view (NOT squashed isometric)
 *  - Draws ONLY the left & right track boundaries (transparent interior so the game shows through)
 *  - At every X-intersection with a one-way cliff/rampita, the CONTINUOUS arm (underArm, j) cleanly
 *    interrupts/cuts the CLIFF arm's lines (overArm, i) — ZERO `#` grid box inside the intersection —
 *    so just glancing at the minimap tells you immediately which direction is continuous and which
 *    direction drops/jumps!
 */
export const MINIMAP_SIZE = 168;
const PAD = 14;
const EDGE_LIGHT = '#cfd4dc';
const EDGE_SHADOW = 'rgba(0, 0, 0, 0.88)';
const HALF_TRACK_PX = 3.4;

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
  const nx = Math.sin(s.heading);
  const ny = Math.cos(s.heading);
  return { x: p.x + nx * HALF_TRACK_PX * side, y: p.y + ny * HALF_TRACK_PX * side };
}

/**
 * Finds all 2D self-crossings (i < j). In SNES convention, the continuous arm `j` draws unbroken
 * across the crossing while the cliff/jump arm `i` stops cleanly at `j`'s outer boundary rails.
 */
function findContinuousCrossingRanges(track: TrackGeometry): Array<{ start: number; end: number }> {
  const smps = track.samples;
  const n = smps.length;
  const centers: number[] = [];
  for (let i = 0; i < n; i += 2) {
    for (let j = i + 40; j < n; j += 2) {
      if (n - (j - i) < 40) continue;
      if (Math.hypot(smps[i]!.pos.x - smps[j]!.pos.x, smps[i]!.pos.y - smps[j]!.pos.y) < 4.5) {
        if (!centers.some((c) => Math.abs(c - j) < 25)) {
          centers.push(j);
        }
      }
    }
  }
  return centers.map((c) => ({ start: c - 24, end: c + 24 }));
}

function strokeBoundaryRange(
  ctx: CanvasRenderingContext2D,
  track: TrackGeometry,
  startIdx: number,
  endIdx: number,
  lineWidth: number,
  color: string,
): void {
  const smps = track.samples;
  const n = smps.length;
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color;
  ctx.lineJoin = 'miter';
  ctx.lineCap = 'butt';

  for (const side of [-1, 1] as const) {
    ctx.beginPath();
    let pen = false;
    for (let i = startIdx; i <= endIdx; i++) {
      const idx = ((i % n) + n) % n;
      if (smps[idx]!.gap || smps[idx]!.cliffVoid) {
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
}

function renderSnEsMinimapLayer(ctx: CanvasRenderingContext2D, track: TrackGeometry): void {
  const smps = track.samples;
  const n = smps.length;
  if (n < 2) return;

  // 1. Draw full track boundaries (shadow + crisp metallic rail outline, transparent interior)
  strokeBoundaryRange(ctx, track, 0, n, 3.6, EDGE_SHADOW);
  strokeBoundaryRange(ctx, track, 0, n, 1.4, EDGE_LIGHT);

  // 1b. Draw optional ROM T-Junction shortcut branches (bogmire-2, newMojave-1, inferno-4)
  if (track.altBranches) {
    for (const br of track.altBranches) {
      for (const [lw, col] of [[3.6, EDGE_SHADOW], [1.4, EDGE_LIGHT]] as const) {
        ctx.lineWidth = lw;
        ctx.strokeStyle = col;
        for (const side of [-1, 1] as const) {
          ctx.beginPath();
          for (let i = 0; i < br.length; i++) {
            const s = br[i]!;
            const p = minimapPoint(track, s.pos.x, s.pos.y);
            const nx = Math.sin(s.heading);
            const ny = Math.cos(s.heading);
            const px = p.x + nx * HALF_TRACK_PX * side;
            const py = p.y + ny * HALF_TRACK_PX * side;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.stroke();
        }
      }
      // Open the T-Junction mouths cleanly so main-road rails don't cut across the shortcut entrance/exit
      ctx.save();
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = HALF_TRACK_PX * 2 - 0.8;
      ctx.lineCap = 'butt';
      ctx.beginPath();
      for (let i = 0; i < br.length; i++) {
        const p = minimapPoint(track, br[i]!.pos.x, br[i]!.pos.y);
        if (i === 0) ctx.moveTo(p.x, p.y);
        else ctx.lineTo(p.x, p.y);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  // 2. Draw end-caps at real void gaps AND at one-way cliff lips (closing the green U before the cliffVoid!)
  for (const [lw, col] of [[3.6, EDGE_SHADOW], [1.4, EDGE_LIGHT]] as const) {
    ctx.lineWidth = lw;
    ctx.strokeStyle = col;
    ctx.beginPath();
    for (let i = 0; i < n; i++) {
      const cur = smps[i]!;
      const prev = smps[(i - 1 + n) % n]!;
      const next = smps[(i + 1) % n]!;
      const isGapEnd = !cur.gap && (prev.gap || next.gap);
      const isCliffEnd = Boolean(cur.cliffDrop) && Boolean(next.cliffVoid);
      if (isGapEnd || isCliffEnd) {
        const L = edgePt(track, i, -1);
        const R = edgePt(track, i, 1);
        ctx.moveTo(L.x, L.y);
        ctx.lineTo(R.x, R.y);
      }
    }
    ctx.stroke();
  }

  // 3. SNES crossing cutout: erase the interior of each continuous arm (underArm) across the intersection
  //    so the perpendicular cliff arm's lines stop cleanly at the continuous arm's outer rails!
  const continuousRanges = findContinuousCrossingRanges(track);
  for (const r of continuousRanges) {
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    ctx.lineWidth = HALF_TRACK_PX * 2 - 0.4;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';
    ctx.beginPath();
    let pen = false;
    for (let i = r.start; i <= r.end; i++) {
      const idx = ((i % n) + n) % n;
      if (smps[idx]!.gap) {
        pen = false;
        continue;
      }
      const p = minimapPoint(track, smps[idx]!.pos.x, smps[idx]!.pos.y);
      if (pen) ctx.lineTo(p.x, p.y);
      else ctx.moveTo(p.x, p.y);
      pen = true;
    }
    ctx.stroke();
    ctx.restore();

    // Re-stroke the continuous arm's unbroken rails cleanly on top
    strokeBoundaryRange(ctx, track, r.start, r.end, 3.6, EDGE_SHADOW);
    strokeBoundaryRange(ctx, track, r.start, r.end, 1.4, EDGE_LIGHT);
  }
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
  renderSnEsMinimapLayer(octx, track);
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
    renderSnEsMinimapLayer(ctx, track);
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
