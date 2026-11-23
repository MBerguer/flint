import * as THREE from 'three';
import type { TrackKitStyle } from './trackStyles';

export interface PbrTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

/** Deterministic fast PRNG (Mulberry32) so procedural textures look identical on every run. */
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

function toTex(
  canvas: HTMLCanvasElement,
  repeatX = 1,
  repeatY = 1,
  isColor = true,
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates cached albedo + bump + roughness maps for a planet's road surface.
 * Preserves canonical planet colors and diamond grid while adding riveted plates,
 * micro-asphalt grit, and specular wear variation.
 */
export function createRoadPBR(style: TrackKitStyle): PbrTextureSet {
  const size = 128;
  const baseCol = new THREE.Color(style.road);
  const gridCol = new THREE.Color(style.gridLine);
  const rng = mulberry32(baseCol.getHex() ^ gridCol.getHex());

  const [albedoC, ag] = makeCanvas(size);
  const [bumpC, bg] = makeCanvas(size);
  const [roughC, rg] = makeCanvas(size);

  ag.fillStyle = `#${baseCol.getHexString()}`;
  ag.fillRect(0, 0, size, size);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, size, size);
  rg.fillStyle = '#555555';
  rg.fillRect(0, 0, size, size);

  const r = Math.round(baseCol.r * 255);
  const g = Math.round(baseCol.g * 255);
  const b = Math.round(baseCol.b * 255);
  const half = size / 2;
  for (let py = 0; py < 2; py++) {
    for (let px = 0; px < 2; px++) {
      const shift = (px + py) % 2 === 0 ? 5 : -4;
      ag.fillStyle = `rgb(${Math.max(0, Math.min(255, r + shift))},${Math.max(0, Math.min(255, g + shift))},${Math.max(0, Math.min(255, b + shift))})`;
      ag.fillRect(px * half + 1, py * half + 1, half - 2, half - 2);
      rg.fillStyle = (px + py) % 2 === 0 ? '#4a4a4a' : '#646464';
      rg.fillRect(px * half + 1, py * half + 1, half - 2, half - 2);
    }
  }

  for (let i = 0; i < 420; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const delta = (rng() - 0.5) * 18;
    ag.fillStyle = `rgba(${Math.max(0, Math.min(255, r + delta)) | 0},${Math.max(0, Math.min(255, g + delta)) | 0},${Math.max(0, Math.min(255, b + delta)) | 0},0.55)`;
    ag.fillRect(x, y, 2, 2);
    const bv = Math.max(60, Math.min(200, 128 + delta * 2.5)) | 0;
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, 2, 2);
  }

  ag.strokeStyle = 'rgba(0,0,0,0.35)';
  ag.lineWidth = 1;
  ag.beginPath();
  ag.moveTo(half, 0); ag.lineTo(half, size);
  ag.moveTo(0, half); ag.lineTo(size, half);
  ag.stroke();

  bg.strokeStyle = '#383838';
  bg.lineWidth = 2;
  bg.beginPath();
  bg.moveTo(half, 0); bg.lineTo(half, size);
  bg.moveTo(0, half); bg.lineTo(size, half);
  bg.stroke();

  const boltOffsets = [7, half - 7, half + 7, size - 7];
  for (const bx of boltOffsets) {
    for (const by of boltOffsets) {
      bg.fillStyle = '#d8d8d8';
      bg.fillRect(bx - 1, by - 1, 2, 2);
      ag.fillStyle = 'rgba(255,255,255,0.08)';
      ag.fillRect(bx - 1, by - 1, 2, 2);
    }
  }

  const gridHex = `#${gridCol.getHexString()}`;
  ag.strokeStyle = gridHex;
  ag.globalAlpha = 0.35;
  ag.lineWidth = 5;
  ag.strokeRect(0, 0, size, size);
  ag.globalAlpha = 1.0;
  ag.lineWidth = 2;
  ag.strokeRect(0, 0, size, size);

  bg.strokeStyle = '#202020';
  bg.lineWidth = 3;
  bg.strokeRect(0, 0, size, size);
  rg.strokeStyle = '#282828';
  rg.lineWidth = 3;
  rg.strokeRect(0, 0, size, size);

  return {
    map: toTex(albedoC, 1, 1, true),
    bumpMap: toTex(bumpC, 1, 1, false),
    roughnessMap: toTex(roughC, 1, 1, false),
  };
}

/**
 * Generates brushed industrial metal panel textures for plateau columns & curbs.
 */
export function createMetalPanelPBR(color: THREE.ColorRepresentation, seed = 42): PbrTextureSet {
  const size = 64;
  const col = new THREE.Color(color);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const rng = mulberry32(seed ^ col.getHex());

  const [albedoC, ag] = makeCanvas(size);
  const [bumpC, bg] = makeCanvas(size);
  const [roughC, rg] = makeCanvas(size);

  ag.fillStyle = `#${col.getHexString()}`;
  ag.fillRect(0, 0, size, size);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, size, size);
  rg.fillStyle = '#606060';
  rg.fillRect(0, 0, size, size);

  for (let i = 0; i < 120; i++) {
    const y = rng() * size;
    const x = rng() * size;
    const w = 6 + rng() * 22;
    const d = (rng() - 0.5) * 26;
    ag.fillStyle = `rgba(${Math.max(0, Math.min(255, r + d)) | 0},${Math.max(0, Math.min(255, g + d)) | 0},${Math.max(0, Math.min(255, b + d)) | 0},0.4)`;
    ag.fillRect(x, y, w, 1);
    const bv = Math.max(70, Math.min(185, 128 + d * 1.6)) | 0;
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, w, 1);
  }

  for (const y of [0, 32]) {
    ag.fillStyle = 'rgba(0,0,0,0.45)';
    ag.fillRect(0, y, size, 2);
    ag.fillStyle = 'rgba(255,255,255,0.18)';
    ag.fillRect(0, y + 2, size, 1);
    bg.fillStyle = '#222222';
    bg.fillRect(0, y, size, 2);
    rg.fillStyle = '#b0b0b0';
    rg.fillRect(0, y, size, 3);
  }

  ag.fillStyle = 'rgba(0,0,0,0.3)';
  ag.fillRect(31, 0, 2, size);
  bg.fillStyle = '#2c2c2c';
  bg.fillRect(31, 0, 2, size);

  for (let y = 7; y < size; y += 12) {
    for (const x of [5, 27, 36, 59]) {
      bg.fillStyle = '#e4e4e4';
      bg.fillRect(x - 1, y - 1, 2, 2);
      ag.fillStyle = 'rgba(255,255,255,0.22)';
      ag.fillRect(x - 1, y - 1, 2, 2);
    }
  }

  return {
    map: toTex(albedoC, 1, 1, true),
    bumpMap: toTex(bumpC, 1, 1, false),
    roughnessMap: toTex(roughC, 1, 1, false),
  };
}

/**
 * Generates an industrial / planetary ground floor texture for the abyss below the plateau
 * so tracks sit over a detailed world rather than a flat untextured plane.
 */
export function createGroundPBR(color: THREE.ColorRepresentation): PbrTextureSet {
  const size = 128;
  const col = new THREE.Color(color);
  const r = Math.round(col.r * 255);
  const g = Math.round(col.g * 255);
  const b = Math.round(col.b * 255);
  const rng = mulberry32(col.getHex() ^ 0x9e3779b9);

  const [albedoC, ag] = makeCanvas(size);
  const [bumpC, bg] = makeCanvas(size);
  const [roughC, rg] = makeCanvas(size);

  ag.fillStyle = `#${col.getHexString()}`;
  ag.fillRect(0, 0, size, size);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, size, size);
  rg.fillStyle = '#c8c8c8';
  rg.fillRect(0, 0, size, size);

  for (let i = 0; i < 6; i++) {
    const px = Math.floor(rng() * 4) * 32;
    const py = Math.floor(rng() * 4) * 32;
    const shade = (rng() - 0.5) * 36;
    ag.fillStyle = `rgb(${Math.max(0, Math.min(255, r + shade)) | 0},${Math.max(0, Math.min(255, g + shade)) | 0},${Math.max(0, Math.min(255, b + shade)) | 0})`;
    ag.fillRect(px + 2, py + 2, 28, 28);
    bg.fillStyle = shade > 0 ? '#a8a8a8' : '#585858';
    bg.fillRect(px + 2, py + 2, 28, 28);
  }

  ag.strokeStyle = 'rgba(0,0,0,0.42)';
  ag.lineWidth = 2;
  for (let k = 0; k < size; k += 32) {
    ag.beginPath();
    ag.moveTo(k, 0); ag.lineTo(k, size);
    ag.moveTo(0, k); ag.lineTo(size, k);
    ag.stroke();
  }
  ag.fillStyle = 'rgba(255,255,255,0.12)';
  ag.fillRect(0, 61, size, 5);
  bg.fillStyle = '#d4d4d4';
  bg.fillRect(0, 61, size, 5);
  rg.fillStyle = '#666666';
  rg.fillRect(0, 61, size, 5);

  for (let i = 0; i < 320; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = (rng() - 0.5) * 28;
    ag.fillStyle = `rgba(${Math.max(0, Math.min(255, r + d)) | 0},${Math.max(0, Math.min(255, g + d)) | 0},${Math.max(0, Math.min(255, b + d)) | 0},0.45)`;
    ag.fillRect(x, y, 2, 2);
  }

  return {
    map: toTex(albedoC, 48, 48, true),
    bumpMap: toTex(bumpC, 48, 48, false),
    roughnessMap: toTex(roughC, 48, 48, false),
  };
}

let cachedShadowTex: THREE.CanvasTexture | null = null;

/** Soft elliptical contact shadow texture placed beneath every car. */
export function getContactShadowTexture(): THREE.CanvasTexture {
  if (cachedShadowTex) return cachedShadowTex;
  const size = 64;
  const [c, g] = makeCanvas(size);
  const grad = g.createRadialGradient(size / 2, size / 2, size * 0.12, size / 2, size / 2, size * 0.48);
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.78)');
  grad.addColorStop(0.65, 'rgba(0, 0, 0, 0.42)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0.0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, size, size);
  cachedShadowTex = new THREE.CanvasTexture(c);
  return cachedShadowTex;
}
