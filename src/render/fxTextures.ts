// src/render/fxTextures.ts - Procedural FBM fire, volumetric billowing smoke, spark & blast-wave sprite textures

import * as THREE from 'three';

function hash2(x: number, y: number): number {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
  return s - Math.floor(s);
}

function vnoise(x: number, y: number): number {
  const ix = Math.floor(x), iy = Math.floor(y);
  const fx = x - ix, fy = y - iy;
  const ux = fx * fx * (3 - 2 * fx);
  const uy = fy * fy * (3 - 2 * fy);
  const a = hash2(ix, iy), b = hash2(ix + 1, iy);
  const c = hash2(ix, iy + 1), d = hash2(ix + 1, iy + 1);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
}

function fbm(x: number, y: number): number {
  let v = 0, amp = 0.5;
  for (let i = 0; i < 4; i++) {
    v += amp * vnoise(x, y);
    x *= 2.05;
    y *= 2.05;
    amp *= 0.5;
  }
  return v;
}

let smokeTex: THREE.CanvasTexture | null = null;
let fireTex: THREE.CanvasTexture | null = null;
let waveTex: THREE.CanvasTexture | null = null;

/** Soft FBM-perturbed volumetric smoke puff sprite (alpha-blended, zero hard sphere edges). */
export function getSmokeSpriteTexture(): THREE.CanvasTexture | null {
  if (smokeTex || typeof document === 'undefined') return smokeTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const dist = Math.hypot(nx, ny);
      const n = fbm(nx * 2.6 + 4.1, ny * 2.6 + 1.7);
      const edge = Math.max(0, 1 - (dist + (n - 0.5) * 0.45));
      const alpha = Math.pow(edge, 1.55);
      const shade = Math.round((0.55 + n * 0.45) * 255);
      const idx = (y * size + x) * 4;
      d[idx] = shade; d[idx + 1] = shade; d[idx + 2] = shade;
      d[idx + 3] = Math.round(Math.min(1, alpha) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  smokeTex = new THREE.CanvasTexture(c);
  smokeTex.colorSpace = THREE.SRGBColorSpace;
  return smokeTex;
}

/** Incandescent turbulent plasma/fire cloud sprite for additive explosions & muzzle flashes. */
export function getFireSpriteTexture(): THREE.CanvasTexture | null {
  if (fireTex || typeof document === 'undefined') return fireTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const dist = Math.hypot(nx, ny);
      const n = fbm(nx * 3.2 + 9.4, ny * 3.2 + 3.2);
      const energy = Math.max(0, 1 - (dist * 1.05 + (n - 0.5) * 0.5));
      const core = Math.pow(energy, 1.4);
      const idx = (y * size + x) * 4;
      d[idx] = Math.min(255, Math.round(255 * Math.pow(core, 0.55)));
      d[idx + 1] = Math.min(255, Math.round(255 * Math.pow(core, 1.05)));
      d[idx + 2] = Math.min(255, Math.round(255 * Math.pow(core, 2.2)));
      d[idx + 3] = Math.round(Math.min(1, core * 1.25) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  fireTex = new THREE.CanvasTexture(c);
  fireTex.colorSpace = THREE.SRGBColorSpace;
  return fireTex;
}

/** Soft glowing radial heat-wave blast sprite (replaces flat solid geometric rings). */
export function getShockwaveSpriteTexture(): THREE.CanvasTexture | null {
  if (waveTex || typeof document === 'undefined') return waveTex;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size; c.height = size;
  const ctx = c.getContext('2d')!;
  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const n = fbm(nx * 4.5 + 2.1, ny * 4.5 + 6.3);
      const ring = Math.exp(-Math.pow((r - 0.72 + (n - 0.5) * 0.1) * 7.5, 2));
      const glow = Math.exp(-r * 2.8) * 0.35;
      const a = Math.min(1, ring * 0.9 + glow);
      const idx = (y * size + x) * 4;
      d[idx] = 255;
      d[idx + 1] = Math.round(160 + ring * 85);
      d[idx + 2] = Math.round(50 + ring * 70);
      d[idx + 3] = Math.round(a * 255);
    }
  }
  ctx.putImageData(img, 0, 0);
  waveTex = new THREE.CanvasTexture(c);
  waveTex.colorSpace = THREE.SRGBColorSpace;
  return waveTex;
}
