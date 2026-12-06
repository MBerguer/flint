// src/render/chem6Pbr.ts - 1:1 Chem VI SNES palette remastered in 2K PBR (Albedo + Sobel Normal + Roughness + Metalness + AO)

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
      const invLen = 1 / Math.hypot(dx, dy, 1.0);
      const idx = (y * w + x) * 4;
      d[idx] = Math.round((-dx * invLen * 0.5 + 0.5) * 255);
      d[idx + 1] = Math.round((-dy * invLen * 0.5 + 0.5) * 255);
      d[idx + 2] = Math.round((invLen * 0.5 + 0.5) * 255);
      d[idx + 3] = 255;
    }
  }
  outCtx.putImageData(dst, 0, 0);
  return outC;
}

let cachedRoad: FullPbrSet | null = null;
let cachedMetal: FullPbrSet | null = null;
let cachedSilver: FullPbrSet | null = null;
let cachedGround: FullPbrSet | null = null;

/**
 * Chem VI Road PBR (1:1 SNES dark obsidian-steel road + subtle inlaid crimson-red geometric grid + wet SSR puddles).
 */
export function createChem6RoadPbr2K(): FullPbrSet {
  if (cachedRoad) return cachedRoad;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const rng = mulberry32(0xc62027);
  const s = size / 256;

  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  // Deep pitch-black SNES Chem VI steel deck (zoom_snes_chem6.png, clean without grey blotches)
  ag.fillStyle = '#070304';
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#baBAbA'; // ~0.73 rough asphalt base
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#222222'; // ~0.13 base metalness
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#ededed';
  aog.fillRect(0, 0, size, size);

  // Micro-asphalt grit & subtle steel-plate wear
  for (let i = 0; i < size * 5; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = Math.floor((rng() - 0.5) * 16);
    const v = Math.max(6, Math.min(34, 14 + d));
    ag.fillStyle = `rgba(${v},${v},${v + 2},0.55)`;
    ag.fillRect(x, y, 1.5 * s, 1.5 * s);
    const hv = Math.max(45, Math.min(215, 128 + d * 3));
    hg.fillStyle = `rgb(${hv},${hv},${hv})`;
    hg.fillRect(x, y, 1.5 * s, 1.5 * s);
  }

  // Glossy wet sheen patches (roughness ~0.10 -> crisp WebGPU SSR reflections!)
  for (let i = 0; i < 8; i++) {
    const px = rng() * size;
    const py = rng() * size;
    const rad = (26 + rng() * 44) * s;
    const rGrad = rg.createRadialGradient(px, py, rad * 0.15, px, py, rad);
    rGrad.addColorStop(0, 'rgba(20, 20, 20, 0.9)');
    rGrad.addColorStop(0.65, 'rgba(56, 56, 56, 0.6)');
    rGrad.addColorStop(1, 'rgba(186, 186, 186, 0)');
    rg.fillStyle = rGrad;
    rg.beginPath();
    rg.arc(px, py, rad, 0, Math.PI * 2);
    rg.fill();
  }

  // Iconic subtle crimson-red geometric grid inlaid into recessed steel joints (1:1 snes-start-grid.png)
  const drawInlaidRedJoint = (x1: number, y1: number, x2: number, y2: number, w: number) => {
    hg.strokeStyle = '#202020'; hg.lineWidth = w * 1.6;
    hg.beginPath(); hg.moveTo(x1, y1); hg.lineTo(x2, y2); hg.stroke();
    aog.strokeStyle = '#3a3a3a'; aog.lineWidth = w * 1.8;
    aog.beginPath(); aog.moveTo(x1, y1); aog.lineTo(x2, y2); aog.stroke();
    mg.strokeStyle = '#c8c8c8'; mg.lineWidth = w * 1.8;
    mg.beginPath(); mg.moveTo(x1, y1); mg.lineTo(x2, y2); mg.stroke();
    rg.strokeStyle = '#404040'; rg.lineWidth = w * 1.8;
    rg.beginPath(); rg.moveTo(x1, y1); rg.lineTo(x2, y2); rg.stroke();
    // Crisp SNES crimson-red geometric grid inlaid into pitch-black steel deck (zoom_snes_chem6.png!)
    ag.strokeStyle = 'rgba(195, 20, 28, 0.88)'; ag.lineWidth = w * 1.15;
    ag.beginPath(); ag.moveTo(x1, y1); ag.lineTo(x2, y2); ag.stroke();
  };
  drawInlaidRedJoint(0, 0, size, 0, 2.2 * s);
  drawInlaidRedJoint(0, 0, 0, size, 2.2 * s);
  drawInlaidRedJoint(size / 2, 0, size / 2, size, 1.5 * s);
  drawInlaidRedJoint(0, size / 2, size, size / 2, 1.5 * s);

  // Subtle crimson node cross-diamonds at grid intersections (matching snes-start-grid.png!)
  ag.fillStyle = 'rgba(185, 26, 30, 0.55)';
  for (const ix of [0, size / 2]) {
    for (const iy of [0, size / 2]) {
      ag.beginPath();
      ag.moveTo(ix, iy - 5 * s); ag.lineTo(ix + 5 * s, iy);
      ag.lineTo(ix, iy + 5 * s); ag.lineTo(ix - 5 * s, iy);
      ag.closePath();
      ag.fill();
    }
  }

  const normalC = heightToNormalCanvas(hgtC, 2.6);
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
 * Chem VI Brushed Silver-Chrome Steel Cylinder PBR (for the iconic giant silver canisters under the track).
 */
export function createChem6SilverCylinderPbr2K(): FullPbrSet {
  if (cachedSilver) return cachedSilver;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 512;
  const rng = mulberry32(0xc6a100);
  const s = size / 256;

  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  // Brushed bright metallic silver steel base (matches gleaming SNES Chem VI silver cylinders!)
  const grad = ag.createLinearGradient(0, 0, size, 0);
  grad.addColorStop(0, '#b8c2ce');
  grad.addColorStop(0.5, '#f2f6fa');
  grad.addColorStop(1, '#b8c2ce');
  ag.fillStyle = grad;
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#484848'; // glossy brushed steel (~0.28 roughness)
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#e8e8e8'; // high metalness (~0.91)
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#f2f2f2';
  aog.fillRect(0, 0, size, size);

  // Horizontal brushed steel micro-grain
  for (let i = 0; i < 240; i++) {
    const y = rng() * size;
    ag.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.08)' : 'rgba(20,25,35,0.08)';
    ag.fillRect(0, y, size, 1.5 * s);
  }

  // Horizontal riveted panel band seams (matching the banded silver cylinders in snes-start-grid.png!)
  for (const py of [size * 0.25, size * 0.5, size * 0.75]) {
    hg.fillStyle = '#242424'; hg.fillRect(0, py - 2 * s, size, 4 * s);
    aog.fillStyle = '#484848'; aog.fillRect(0, py - 3 * s, size, 6 * s);
    ag.fillStyle = '#4a525c'; ag.fillRect(0, py - 1.5 * s, size, 3 * s);
    // Rivets along seam
    for (let rx = 14 * s; rx < size; rx += 26 * s) {
      hg.fillStyle = '#f0f0f0';
      hg.beginPath(); hg.arc(rx, py - 7 * s, 2.2 * s, 0, Math.PI * 2); hg.fill();
      hg.beginPath(); hg.arc(rx, py + 7 * s, 2.2 * s, 0, Math.PI * 2); hg.fill();
      ag.fillStyle = '#687280';
      ag.beginPath(); ag.arc(rx, py - 7 * s, 1.8 * s, 0, Math.PI * 2); ag.fill();
      ag.beginPath(); ag.arc(rx, py + 7 * s, 1.8 * s, 0, Math.PI * 2); ag.fill();
    }
  }

  const normalC = heightToNormalCanvas(hgtC, 2.8);
  cachedSilver = {
    map: toTex(albC, 1, 1, true),
    normalMap: toTex(normalC, 1, 1, false),
    roughnessMap: toTex(rghC, 1, 1, false),
    metalnessMap: toTex(metC, 1, 1, false),
    aoMap: toTex(aoC, 1, 1, false),
  };
  return cachedSilver;
}

/**
 * Chem VI Steel Curb & Bronze Pillar PBR.
 */
export function createChem6MetalPbr2K(): FullPbrSet {
  if (cachedMetal) return cachedMetal;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 512;
  const rng = mulberry32(0xc657ee);
  const s = size / 256;

  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  ag.fillStyle = '#6e7680';
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#646464';
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#d4d4d4';
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#eaeaea';
  aog.fillRect(0, 0, size, size);

  for (let y = 0; y < size; y += Math.round(24 * s)) {
    hg.fillStyle = '#b4b4b4'; hg.fillRect(0, y, size, 6 * s);
    hg.fillStyle = '#404040'; hg.fillRect(0, y + 6 * s, size, 3 * s);
    aog.fillStyle = '#686868'; aog.fillRect(0, y + 6 * s, size, 3 * s);
  }
  for (let i = 0; i < 60; i++) {
    ag.fillStyle = 'rgba(40,46,52,0.18)';
    ag.fillRect(rng() * size, rng() * size, (4 + rng() * 10) * s, (12 + rng() * 32) * s);
  }

  const normalC = heightToNormalCanvas(hgtC, 2.4);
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
 * Chem VI Warm Golden-Mustard / Ochre Industrial Canyon Floor PBR (1:1 snes-start-grid.png palette, remastered with stone/metal PBR).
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

  // Warm golden-mustard / ochre industrial canyon floor (1:1 snes-start-grid.png!)
  ag.fillStyle = '#9c781e';
  ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080';
  hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#d0d0d0';
  rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#181818';
  mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#ebebeb';
  aog.fillRect(0, 0, size, size);

  // Subtle weathered ochre/bronze geological rock patches
  for (let i = 0; i < 48; i++) {
    const px = rng() * size;
    const py = rng() * size;
    const rad = (18 + rng() * 54) * s;
    const grad = ag.createRadialGradient(px, py, rad * 0.1, px, py, rad);
    grad.addColorStop(0, i % 2 === 0 ? 'rgba(130, 96, 22, 0.36)' : 'rgba(182, 144, 44, 0.28)');
    grad.addColorStop(1, 'rgba(0,0,0,0)');
    ag.fillStyle = grad;
    ag.beginPath();
    ag.arc(px, py, rad, 0, Math.PI * 2);
    ag.fill();
  }

  // Natural sandstone / weathered industrial grit
  for (let i = 0; i < size * 4; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = Math.floor((rng() - 0.5) * 28);
    ag.fillStyle = `rgba(${Math.max(70, Math.min(210, 154 + d))},${Math.max(50, Math.min(170, 118 + d))},${Math.max(12, Math.min(60, 28 + (d >> 1)))},0.45)`;
    ag.fillRect(x, y, 2 * s, 2 * s);
    const hv = Math.max(35, Math.min(220, 128 + d * 3));
    hg.fillStyle = `rgb(${hv},${hv},${hv})`;
    hg.fillRect(x, y, 2 * s, 2 * s);
  }

  // Subtle recessed architectural basin joints (soft, never loud cartoon grid)
  ag.strokeStyle = 'rgba(84, 58, 12, 0.42)';
  ag.lineWidth = 2.0 * s;
  hg.strokeStyle = '#3a3a3a';
  hg.lineWidth = 2.5 * s;
  aog.strokeStyle = '#666666';
  aog.lineWidth = 3.0 * s;
  for (const offset of [0, size / 2]) {
    ag.beginPath(); ag.moveTo(offset, 0); ag.lineTo(offset, size); ag.moveTo(0, offset); ag.lineTo(size, offset); ag.stroke();
    hg.beginPath(); hg.moveTo(offset, 0); hg.lineTo(offset, size); hg.moveTo(0, offset); hg.lineTo(size, offset); hg.stroke();
    aog.beginPath(); aog.moveTo(offset, 0); aog.lineTo(offset, size); aog.moveTo(0, offset); aog.lineTo(size, offset); aog.stroke();
  }

  const normalC = heightToNormalCanvas(hgtC, 2.2);
  cachedGround = {
    map: toTex(albC, 26, 26, true),
    normalMap: toTex(normalC, 26, 26, false),
    roughnessMap: toTex(rghC, 26, 26, false),
    metalnessMap: toTex(metC, 26, 26, false),
    aoMap: toTex(aoC, 26, 26, false),
  };
  return cachedGround;
}
