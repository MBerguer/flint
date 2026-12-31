// src/render/hazardTextures.ts - High-detail procedural 256x256 Canvas textures for SNES-faithful track hazards & weapons
import * as THREE from 'three';

function makeCanvas(size = 256): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

function toTex(canvas: HTMLCanvasElement): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

/** Draws an organic multi-lobe splat/puddle silhouette using harmonic radii. */
function traceOrganicBlob(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  baseR: number,
  seed: number,
  lobes = 7,
  roughness = 0.22,
): void {
  const pts = 72;
  ctx.beginPath();
  for (let i = 0; i <= pts; i++) {
    const a = (i / pts) * Math.PI * 2;
    const n =
      Math.sin(a * lobes + seed) * roughness * 0.55 +
      Math.cos(a * (lobes - 2) - seed * 1.7) * roughness * 0.45 +
      Math.sin(a * (lobes + 4) + seed * 2.3) * roughness * 0.22;
    const r = baseR * (1 + n);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
}

const texCache = new Map<string, THREE.CanvasTexture>();

/** Drakonis radioactive green slime/acid pool: thick organic splat, dark rim, glowing neon core, specular bubbles. */
export function getSlimeTexture(): THREE.CanvasTexture {
  const cached = texCache.get('slime');
  if (cached) return cached;
  const [c, ctx] = makeCanvas(256);
  // Outer wet shadow / stain
  traceOrganicBlob(ctx, 128, 128, 96, 1.2, 6, 0.24);
  ctx.fillStyle = 'rgba(5, 46, 22, 0.72)';
  ctx.fill();

  // Main viscous green body
  traceOrganicBlob(ctx, 128, 128, 88, 1.2, 6, 0.24);
  const grad = ctx.createRadialGradient(118, 118, 12, 128, 128, 96);
  grad.addColorStop(0, '#bbf7d0');
  grad.addColorStop(0.28, '#4ade80');
  grad.addColorStop(0.7, '#16a34a');
  grad.addColorStop(1, '#14532d');
  ctx.fillStyle = grad;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = '#052e16';
  ctx.stroke();

  // Splatter droplets around the main puddle
  for (const [dx, dy, r] of [[212, 84, 13], [46, 178, 15], [198, 198, 10], [64, 58, 9]] as const) {
    traceOrganicBlob(ctx, dx, dy, r, dx * 0.1, 5, 0.2);
    ctx.fillStyle = '#22c55e';
    ctx.fill();
    ctx.lineWidth = 2;
    ctx.strokeStyle = '#052e16';
    ctx.stroke();
  }

  // Glossy specular bubbles with bright highlight dots
  const bubbles = [
    [102, 108, 15], [154, 96, 11], [142, 152, 18], [88, 150, 9], [170, 134, 8], [122, 128, 7],
  ] as const;
  for (const [bx, by, br] of bubbles) {
    const bg = ctx.createRadialGradient(bx - br * 0.3, by - br * 0.3, br * 0.1, bx, by, br);
    bg.addColorStop(0, 'rgba(240, 253, 244, 0.95)');
    bg.addColorStop(0.5, 'rgba(134, 239, 172, 0.55)');
    bg.addColorStop(1, 'rgba(20, 83, 45, 0.85)');
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fillStyle = bg;
    ctx.fill();
    ctx.beginPath();
    ctx.arc(bx - br * 0.32, by - br * 0.32, Math.max(2, br * 0.22), 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
  }

  const tex = toTex(c);
  texCache.set('slime', tex);
  return tex;
}

/** Bogmire deep swamp water puddle: wet dark mud rim, murky teal-blue depth, subtle caustics & specular ripples. */
export function getWaterTexture(): THREE.CanvasTexture {
  const cached = texCache.get('water');
  if (cached) return cached;
  const [c, ctx] = makeCanvas(256);

  // Damp dark mud bank around puddle
  traceOrganicBlob(ctx, 128, 128, 102, 2.7, 5, 0.22);
  ctx.fillStyle = 'rgba(12, 26, 30, 0.65)';
  ctx.fill();

  // Deep reflective swamp water
  traceOrganicBlob(ctx, 128, 128, 90, 2.7, 5, 0.22);
  const grad = ctx.createRadialGradient(112, 108, 10, 128, 128, 96);
  grad.addColorStop(0, '#38bdf8');
  grad.addColorStop(0.4, '#0284c7');
  grad.addColorStop(0.78, '#075985');
  grad.addColorStop(1, '#082f49');
  ctx.fillStyle = grad;
  ctx.fill();

  // Soft organic caustics & natural water sky reflections (no harsh wireframe ellipses)
  ctx.save();
  traceOrganicBlob(ctx, 128, 128, 86, 2.7, 5, 0.22);
  ctx.clip();
  for (const [cx, cy, cr, alpha] of [[104, 102, 46, 0.28], [150, 142, 42, 0.22], [136, 98, 28, 0.3]] as const) {
    const cg = ctx.createRadialGradient(cx, cy, 2, cx, cy, cr);
    cg.addColorStop(0, `rgba(186, 230, 253, ${alpha})`);
    cg.addColorStop(0.65, `rgba(56, 189, 248, ${alpha * 0.35})`);
    cg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = cg;
    ctx.beginPath();
    ctx.arc(cx, cy, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  // Subtle curved glossy water highlight + shoreline foam arc
  ctx.strokeStyle = 'rgba(224, 242, 254, 0.55)';
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(114, 114, 48, 3.3, 4.35);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(186, 230, 253, 0.35)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(134, 136, 36, 0.2, 1.35);
  ctx.stroke();
  ctx.restore();

  // Secondary splash puddle
  traceOrganicBlob(ctx, 206, 174, 16, 4.1, 5, 0.22);
  ctx.fillStyle = '#0369a1';
  ctx.fill();

  const tex = toTex(c);
  texCache.set('water', tex);
  return tex;
}

/** SNES-faithful oil slick (Chem VI / New Mojave / BF's Slip Sauce): jet-black petroleum puddle with crisp white & silver specular highlights (zero purple). */
export function getOilTexture(): THREE.CanvasTexture {
  const cached = texCache.get('oil');
  if (cached) return cached;
  const [c, ctx] = makeCanvas(256);

  // Subtle dark-silver sheen rim so the jet-black oil puddle reads cleanly on dark Chem VI asphalt even on LOW
  traceOrganicBlob(ctx, 128, 128, 96, 3.8, 7, 0.24);
  const base = ctx.createRadialGradient(124, 122, 12, 128, 128, 98);
  base.addColorStop(0, '#101216');
  base.addColorStop(0.55, '#07080a');
  base.addColorStop(0.88, '#040507');
  base.addColorStop(1, '#1a1d22');
  ctx.fillStyle = base;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = 'rgba(180, 188, 198, 0.72)';
  ctx.stroke();

  // Crisp SNES-style white & silver-grey liquid glare reflections clipped inside the black spill
  ctx.save();
  traceOrganicBlob(ctx, 128, 128, 90, 3.8, 7, 0.24);
  ctx.clip();

  // Soft silver-grey specular sheen pools
  for (const [sx, sy, sr, alpha] of [[104, 108, 46, 0.28], [154, 134, 42, 0.22]] as const) {
    const sg = ctx.createRadialGradient(sx, sy, 2, sx, sy, sr);
    sg.addColorStop(0, `rgba(226, 232, 240, ${alpha})`);
    sg.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = sg;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }

  // Sharp white specular highlights (inspired directly by the SNES twin white glare bars + silver lower rim)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.lineWidth = 8;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(124, 126, 54, 3.4, 4.35);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(241, 245, 249, 0.92)';
  ctx.lineWidth = 6;
  ctx.beginPath();
  ctx.arc(132, 128, 34, 3.6, 4.5);
  ctx.stroke();

  ctx.strokeStyle = 'rgba(203, 213, 225, 0.75)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(130, 134, 52, 0.35, 1.35);
  ctx.stroke();

  // Bright white specular glints
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.ellipse(98, 96, 12, 5, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(148, 102, 8, 4, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Separate oil droplets
  for (const [dx, dy, r] of [[212, 102, 12], [50, 188, 14], [192, 206, 9]] as const) {
    traceOrganicBlob(ctx, dx, dy, r, dy * 0.2, 5, 0.2);
    ctx.fillStyle = '#0b0b16';
    ctx.fill();
    ctx.strokeStyle = 'rgba(99, 102, 241, 0.5)';
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }

  const tex = toTex(c);
  texCache.set('oil', tex);
  return tex;
}

/** Inferno molten lava pit: charred volcanic basalt rim, incandescent yellow-orange magma, dark floating crust plates. */
export function getLavaTexture(): THREE.CanvasTexture {
  const cached = texCache.get('lava');
  if (cached) return cached;
  const [c, ctx] = makeCanvas(256);

  // Scorched basalt outer crust
  traceOrganicBlob(ctx, 128, 128, 102, 5.4, 7, 0.2);
  ctx.fillStyle = '#1c0a04';
  ctx.fill();

  // Molten glowing magma core
  traceOrganicBlob(ctx, 128, 128, 90, 5.4, 7, 0.2);
  const grad = ctx.createRadialGradient(124, 122, 8, 128, 128, 92);
  grad.addColorStop(0, '#fef9c3');
  grad.addColorStop(0.28, '#facc15');
  grad.addColorStop(0.62, '#f97316');
  grad.addColorStop(0.88, '#dc2626');
  grad.addColorStop(1, '#450a0a');
  ctx.fillStyle = grad;
  ctx.fill();

  // Floating jagged volcanic basalt crust plates with glowing molten edges
  const rockPolys: ReadonlyArray<ReadonlyArray<[number, number]>> = [
    [[78, 96], [96, 80], [116, 92], [110, 112], [86, 114]],
    [[140, 96], [166, 90], [178, 110], [164, 128], [142, 118]],
    [[102, 146], [128, 138], [138, 156], [122, 174], [96, 164]],
    [[154, 148], [172, 146], [176, 162], [158, 168]],
  ];
  for (const poly of rockPolys) {
    ctx.beginPath();
    poly.forEach(([px, py], idx) => (idx === 0 ? ctx.moveTo(px, py) : ctx.lineTo(px, py)));
    ctx.closePath();
    ctx.fillStyle = '#240c06';
    ctx.fill();
    ctx.lineWidth = 3;
    ctx.strokeStyle = '#fb923c';
    ctx.stroke();
  }

  // Hot white-yellow magma veins & bubbles
  for (const [bx, by, br] of [[126, 120, 12], [104, 132, 7], [148, 86, 8], [140, 146, 6]] as const) {
    const bg = ctx.createRadialGradient(bx, by, 1, bx, by, br);
    bg.addColorStop(0, '#ffffff');
    bg.addColorStop(0.55, '#fde047');
    bg.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.arc(bx, by, br, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = toTex(c);
  texCache.set('lava', tex);
  return tex;
}

/** Nho snowdrift patch: sculpted frosty white drift with icy blue shadow contours & sparkle highlights. */
export function getSnowTexture(): THREE.CanvasTexture {
  const cached = texCache.get('snow');
  if (cached) return cached;
  const [c, ctx] = makeCanvas(256);

  traceOrganicBlob(ctx, 128, 128, 98, 6.2, 6, 0.22);
  ctx.fillStyle = 'rgba(148, 197, 232, 0.55)';
  ctx.fill();

  traceOrganicBlob(ctx, 128, 124, 88, 6.2, 6, 0.22);
  const grad = ctx.createRadialGradient(110, 102, 12, 128, 128, 92);
  grad.addColorStop(0, '#ffffff');
  grad.addColorStop(0.55, '#e0f2fe');
  grad.addColorStop(0.88, '#93c5fd');
  grad.addColorStop(1, '#3b82f6');
  ctx.fillStyle = grad;
  ctx.fill();

  // Wind-sculpted drift ridges
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(76, 118);
  ctx.quadraticCurveTo(126, 94, 174, 112);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(88, 146);
  ctx.quadraticCurveTo(132, 130, 168, 142);
  ctx.stroke();

  const tex = toTex(c);
  texCache.set('snow', tex);
  return tex;
}

export { getTurboPadTexture, getWarpPadTexture } from './padTextures';
