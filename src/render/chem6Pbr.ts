// src/render/chem6Pbr.ts - High-res (2K/1K) PBR texture generator (Albedo + Sobel Normal + Roughness + Metalness + AO) for Chem VI

import * as THREE from 'three';

export interface FullPbrSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function mkCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function toTex(c: HTMLCanvasElement, rx: number, ry: number, isColor: boolean): THREE.CanvasTexture {
  const t = new THREE.CanvasTexture(c);
  t.wrapS = THREE.RepeatWrapping;
  t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(rx, ry);
  t.anisotropy = 8;
  if (isColor) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

/** Converts a grayscale heightfield canvas into a tangent-space RGB NormalMap via Sobel operator. */
function heightToNormalCanvas(heightC: HTMLCanvasElement, strength = 2.6): HTMLCanvasElement {
  const w = heightC.width;
  const h = heightC.height;
  const src = heightC.getContext('2d')!.getImageData(0, 0, w, h).data;
  const [outC, outCtx] = mkCanvas(w);
  const dst = outCtx.createImageData(w, h);
  const d = dst.data;

  const sample = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4]! / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = sample(x - 1, y - 1), t = sample(x, y - 1), tr = sample(x + 1, y - 1);
      const l = sample(x - 1, y), r = sample(x + 1, y);
      const bl = sample(x - 1, y + 1), b = sample(x, y + 1), br = sample(x + 1, y + 1);
      const dx = (tr + 2 * r + br - tl - 2 * l - bl) * strength;
      const dy = (bl + 2 * b + br - tl - 2 * t - tr) * strength;
      const dz = 1.0;
      const invLen = 1 / Math.hypot(dx, dy, dz);
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((dz * invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return outC;
}

let cachedRoad: FullPbrSet | null = null;
let cachedMetal: FullPbrSet | null = null;
let cachedGround: FullPbrSet | null = null;

/**
 * Chem VI Wet Industrial Steel-Asphalt Road PBR (Albedo + Normal + Roughness + Metalness + AO).
 * Replaces the flat black/red grid with riveted steel deck slabs, asphalt micro-aggregate,
 * subtle worn industrial seams, and glossy wet chemical puddles that trigger crisp SSR reflections.
 */
export function createChem6RoadPbr2K(): FullPbrSet {
  if (cachedRoad) return cachedRoad;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const rng = mulberry32(0xc62027);

  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  // Base dark weathered industrial asphalt / slate
  ag.fillStyle = '#14171c';
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#c4c4c4'; // ~0.77 rough asphalt base
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#181818'; // ~0.09 asphalt metalness
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#ececec';
  aog.fillRect(0, 0, size, size);

  const half = size / 2;
  const s = size / 256;

  // 1. Subtle concrete/steel slab tone & roughness variation across 4 quadrants
  for (let py = 0; py < 2; py++) {
    for (let px = 0; px < 2; px++) {
      const v = (px + py) % 2 === 0 ? 22 : 17;
      ag.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
      ag.fillRect(px * half + 3 * s, py * half + 3 * s, half - 6 * s, half - 6 * s);
    }
  }

  // 2. High-density asphalt aggregate & weathered tire wear streaks
  const specks = size * 6;
  for (let i = 0; i < specks; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = Math.floor((rng() - 0.5) * 22);
    const v = Math.max(8, Math.min(46, 20 + d));
    ag.fillStyle = `rgba(${v},${v + 1},${v + 3},0.65)`;
    ag.fillRect(x, y, 1.5 * s, 1.5 * s);
    const hv = Math.max(40, Math.min(220, 128 + d * 3));
    hg.fillStyle = `rgb(${hv},${hv},${hv})`;
    hg.fillRect(x, y, 1.5 * s, 1.5 * s);
  }

  // 3. Wet chemical sheen puddles (low roughness = 0.08..0.16 -> gorgeous SSR reflections on WebGPU!)
  for (let i = 0; i < 9; i++) {
    const px = rng() * size;
    const py = rng() * size;
    const rad = (24 + rng() * 44) * s;
    const rGrad = rg.createRadialGradient(px, py, rad * 0.15, px, py, rad);
    rGrad.addColorStop(0, 'rgba(18, 18, 18, 0.92)'); // mirror-like wet chemical slick
    rGrad.addColorStop(0.65, 'rgba(48, 48, 48, 0.65)');
    rGrad.addColorStop(1, 'rgba(196, 196, 196, 0)');
    rg.fillStyle = rGrad;
    rg.beginPath();
    rg.arc(px, py, rad, 0, Math.PI * 2);
    rg.fill();

    // Darken wet asphalt slightly in albedo
    const aGrad = ag.createRadialGradient(px, py, rad * 0.1, px, py, rad);
    aGrad.addColorStop(0, 'rgba(6, 10, 14, 0.55)');
    aGrad.addColorStop(1, 'rgba(6, 10, 14, 0)');
    ag.fillStyle = aGrad;
    ag.beginPath();
    ag.arc(px, py, rad, 0, Math.PI * 2);
    ag.fill();
  }

  // 4. Recessed steel expansion joints + metal plate borders (high metalness + crisp normal grooves + AO)
  const drawSeam = (x1: number, y1: number, x2: number, y2: number, width: number) => {
    mg.strokeStyle = '#d8d8d8'; mg.lineWidth = width * 2.2;
    mg.beginPath(); mg.moveTo(x1, y1); mg.lineTo(x2, y2); mg.stroke();
    rg.strokeStyle = '#484848'; rg.lineWidth = width * 2.2;
    rg.beginPath(); rg.moveTo(x1, y1); rg.lineTo(x2, y2); rg.stroke();
    hg.strokeStyle = '#242424'; hg.lineWidth = width;
    hg.beginPath(); hg.moveTo(x1, y1); hg.lineTo(x2, y2); hg.stroke();
    aog.strokeStyle = '#383838'; aog.lineWidth = width * 1.6;
    aog.beginPath(); aog.moveTo(x1, y1); aog.lineTo(x2, y2); aog.stroke();
    ag.strokeStyle = '#242a33'; ag.lineWidth = width * 1.4;
    ag.beginPath(); ag.moveTo(x1, y1); ag.lineTo(x2, y2); ag.stroke();
  };
  drawSeam(0, 0, size, 0, 3 * s);
  drawSeam(0, 0, 0, size, 3 * s);
  drawSeam(half, 0, half, size, 2 * s);
  drawSeam(0, half, size, half, 2 * s);

  // 5. Recessed bolted steel plates & subtle amber-rust industrial drainage grates
  const bolts = [12, half - 12, half + 12, 256 - 12];
  for (const bx of bolts) {
    for (const by of bolts) {
      const x = bx * s;
      const y = by * s;
      hg.fillStyle = '#e8e8e8';
      hg.beginPath(); hg.arc(x, y, 2.2 * s, 0, Math.PI * 2); hg.fill();
      mg.fillStyle = '#f0f0f0';
      mg.beginPath(); mg.arc(x, y, 2.6 * s, 0, Math.PI * 2); mg.fill();
      ag.fillStyle = '#3a414d';
      ag.beginPath(); ag.arc(x, y, 2.0 * s, 0, Math.PI * 2); ag.fill();
    }
  }

  // Subtle worn dark-amber industrial lane guide ticks (never loud neon red grid!)
  ag.fillStyle = 'rgba(180, 90, 28, 0.28)';
  ag.fillRect(half - 2 * s, 18 * s, 4 * s, 28 * s);
  ag.fillRect(half - 2 * s, half + 18 * s, 4 * s, 28 * s);

  const normalC = heightToNormalCanvas(hgtC, 2.8);
  cachedRoad = {
    map: toTex(albC, 1, 1, true),
    normalMap: toTex(normalC, 1, 1, false),
    roughnessMap: toTex(rghC, 1, 1, false),
    metalnessMap: toTex(metC, 1, 1, false),
    aoMap: toTex(aoC, 1, 1, false),
  };
  return cachedRoad;
}

/**
 * Chem VI Weathered Corrugated Refinery Steel PBR (Albedo + Normal + Roughness + Metalness + AO).
 */
export function createChem6MetalPbr2K(): FullPbrSet {
  if (cachedMetal) return cachedMetal;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const rng = mulberry32(0xc657ee);
  const s = size / 256;

  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  ag.fillStyle = '#313a34';
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#787878';
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#c8c8c8';
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#e5e5e5';
  aog.fillRect(0, 0, size, size);

  // Corrugated horizontal steel ribs + riveted seams
  for (let y = 0; y < size; y += Math.round(16 * s)) {
    hg.fillStyle = '#b4b4b4';
    hg.fillRect(0, y, size, 6 * s);
    hg.fillStyle = '#4c4c4c';
    hg.fillRect(0, y + 6 * s, size, 4 * s);
    aog.fillStyle = '#7a7a7a';
    aog.fillRect(0, y + 6 * s, size, 3 * s);
  }

  // Rust & oil grime streaks (high roughness, low metalness)
  for (let i = 0; i < 90; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const rw = (3 + rng() * 10) * s;
    const rh = (14 + rng() * 48) * s;
    ag.fillStyle = `rgba(${78 + Math.floor(rng() * 35)}, ${44 + Math.floor(rng() * 18)}, 22, 0.36)`;
    ag.fillRect(x, y, rw, rh);
    rg.fillStyle = 'rgba(235, 235, 235, 0.65)';
    rg.fillRect(x, y, rw, rh);
    mg.fillStyle = 'rgba(25, 25, 25, 0.7)';
    mg.fillRect(x, y, rw, rh);
  }

  const normalC = heightToNormalCanvas(hgtC, 2.5);
  cachedMetal = {
    map: toTex(albC, 1, 1, true),
    normalMap: toTex(normalC, 1, 1, false),
    roughnessMap: toTex(rghC, 1, 1, false),
    metalnessMap: toTex(metC, 1, 1, false),
    aoMap: toTex(aoC, 1, 1, false),
  };
  return cachedMetal;
}

/**
 * Chem VI Scorched Industrial Wasteland Terrain PBR (replaces flat mustard checkerboard).
 * Weathered basalt/concrete refinery basin with cracked plates, drainage grates, ochre-rust grime & subtle toxic seepage.
 */
export function createChem6GroundPbr2K(): FullPbrSet {
  if (cachedGround) return cachedGround;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const rng = mulberry32(0xc6920d);
  const s = size / 256;

  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  // Dark weathered industrial concrete / basalt-ochre basin
  ag.fillStyle = '#262520';
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#d4d4d4';
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#141414';
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#e6e6e6';
  aog.fillRect(0, 0, size, size);

  // Organic scorched earth / rusted industrial sediment patches
  for (let i = 0; i < 42; i++) {
    const px = rng() * size;
    const py = rng() * size;
    const rad = (18 + rng() * 52) * s;
    const warm = i % 3 === 0;
    const grad = ag.createRadialGradient(px, py, rad * 0.1, px, py, rad);
    grad.addColorStop(0, warm ? 'rgba(84, 62, 34, 0.32)' : 'rgba(26, 36, 28, 0.38)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ag.fillStyle = grad;
    ag.beginPath();
    ag.arc(px, py, rad, 0, Math.PI * 2);
    ag.fill();
  }

  // Grit & fractured aggregate rock detail
  for (let i = 0; i < size * 4; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = Math.floor((rng() - 0.5) * 28);
    const v = Math.max(16, Math.min(72, 38 + d));
    ag.fillStyle = `rgba(${v + 4},${v + 2},${v - 4},0.5)`;
    ag.fillRect(x, y, 2 * s, 2 * s);
    const hv = Math.max(30, Math.min(225, 128 + d * 3));
    hg.fillStyle = `rgb(${hv},${hv},${hv})`;
    hg.fillRect(x, y, 2 * s, 2 * s);
  }

  // Subtle recessed drainage trench seams & industrial grate panels
  ag.strokeStyle = 'rgba(12, 14, 12, 0.6)';
  ag.lineWidth = 2.2 * s;
  hg.strokeStyle = '#303030';
  hg.lineWidth = 2.5 * s;
  aog.strokeStyle = '#505050';
  aog.lineWidth = 3.5 * s;
  for (const offset of [0, size / 2]) {
    ag.beginPath(); ag.moveTo(offset, 0); ag.lineTo(offset, size); ag.moveTo(0, offset); ag.lineTo(size, offset); ag.stroke();
    hg.beginPath(); hg.moveTo(offset, 0); hg.lineTo(offset, size); hg.moveTo(0, offset); hg.lineTo(size, offset); hg.stroke();
    aog.beginPath(); aog.moveTo(offset, 0); aog.lineTo(offset, size); aog.moveTo(0, offset); aog.lineTo(size, offset); aog.stroke();
  }

  const normalC = heightToNormalCanvas(hgtC, 2.4);
  cachedGround = {
    map: toTex(albC, 28, 28, true),
    normalMap: toTex(normalC, 28, 28, false),
    roughnessMap: toTex(rghC, 28, 28, false),
    metalnessMap: toTex(metC, 28, 28, false),
    aoMap: toTex(aoC, 28, 28, false),
  };
  return cachedGround;
}
