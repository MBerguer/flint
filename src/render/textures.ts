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
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Generates cached albedo + bump + roughness maps for a planet's road surface.
 * Preserves canonical planet colors and diamond grid while adding riveted plates,
 * micro-asphalt grit, and specular wear variation.
 */
export function createRoadPBR(style: TrackKitStyle): PbrTextureSet {
  const size = 256;
  const baseCol = new THREE.Color(style.road);
  const gridCol = new THREE.Color(style.gridLine);
  const rng = mulberry32(baseCol.getHex() ^ gridCol.getHex());

  const [albedoC, ag] = makeCanvas(size);
  const [bumpC, bg] = makeCanvas(size);
  const [roughC, rg] = makeCanvas(size);

  // Base fills
  ag.fillStyle = `#${baseCol.getHexString()}`;
  ag.fillRect(0, 0, size, size);
  bg.fillStyle = '#808080';
  bg.fillRect(0, 0, size, size);
  rg.fillStyle = '#555555'; // slightly glossy base
  rg.fillRect(0, 0, size, size);

  // Subtle metallic/stone sub-plate quadrants for rich surface breakup
  const r = Math.round(baseCol.r * 255);
  const g = Math.round(baseCol.g * 255);
  const b = Math.round(baseCol.b * 255);
  const half = size / 2;
  for (let py = 0; py < 2; py++) {
    for (let px = 0; px < 2; px++) {
      const shift = (px + py) % 2 === 0 ? 5 : -4;
      const cr = Math.max(0, Math.min(255, r + shift));
      const cg = Math.max(0, Math.min(255, g + shift));
      const cb = Math.max(0, Math.min(255, b + shift));
      ag.fillStyle = `rgb(${cr},${cg},${cb})`;
      ag.fillRect(px * half + 2, py * half + 2, half - 4, half - 4);
      rg.fillStyle = (px + py) % 2 === 0 ? '#4a4a4a' : '#646464';
      rg.fillRect(px * half + 2, py * half + 2, half - 4, half - 4);
    }
  }

  // Fine asphalt/metal grain and micro-scratches
  for (let i = 0; i < 2200; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const delta = (rng() - 0.5) * 18;
    const cr = Math.max(0, Math.min(255, r + delta));
    const cg = Math.max(0, Math.min(255, g + delta));
    const cb = Math.max(0, Math.min(255, b + delta));
    ag.fillStyle = `rgba(${cr | 0},${cg | 0},${cb | 0},0.55)`;
    ag.fillRect(x, y, 2, 2);

    const bv = Math.max(60, Math.min(200, 128 + delta * 2.5)) | 0;
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, 2, 2);
  }

  // Subtle internal plate seams + corner rivets
  ag.strokeStyle = 'rgba(0,0,0,0.35)';
  ag.lineWidth = 2;
  ag.beginPath();
  ag.moveTo(half, 0); ag.lineTo(half, size);
  ag.moveTo(0, half); ag.lineTo(size, half);
  ag.stroke();

  bg.strokeStyle = '#383838';
  bg.lineWidth = 3;
  bg.beginPath();
  bg.moveTo(half, 0); bg.lineTo(half, size);
  bg.moveTo(0, half); bg.lineTo(size, half);
  bg.stroke();

  // Corner bolts / rivets on each plate
  const boltOffsets = [14, half - 14, half + 14, size - 14];
  for (const bx of boltOffsets) {
    for (const by of boltOffsets) {
      bg.fillStyle = '#d8d8d8';
      bg.beginPath();
      bg.arc(bx, by, 2.5, 0, Math.PI * 2);
      bg.fill();
      ag.fillStyle = 'rgba(255,255,255,0.08)';
      ag.beginPath();
      ag.arc(bx, by, 2, 0, Math.PI * 2);
      ag.fill();
    }
  }

  // Canonical diamond grid border with subtle double-line glow
  const gridHex = `#${gridCol.getHexString()}`;
  ag.strokeStyle = gridHex;
  ag.globalAlpha = 0.35;
  ag.lineWidth = 10;
  ag.strokeRect(0, 0, size, size);
  ag.globalAlpha = 1.0;
  ag.lineWidth = 4;
  ag.strokeRect(0, 0, size, size);

  // Recessed groove in bump map for grid lines & glossy highlight in roughness
  bg.strokeStyle = '#202020';
  bg.lineWidth = 6;
  bg.strokeRect(0, 0, size, size);
  rg.strokeStyle = '#282828';
  rg.lineWidth = 6;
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
  const size = 128;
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

  // Horizontal brushed metal streaks
  for (let i = 0; i < 320; i++) {
    const y = rng() * size;
    const x = rng() * size;
    const w = 12 + rng() * 44;
    const d = (rng() - 0.5) * 26;
    ag.fillStyle = `rgba(${Math.max(0, Math.min(255, r + d)) | 0},${Math.max(0, Math.min(255, g + d)) | 0},${Math.max(0, Math.min(255, b + d)) | 0},0.4)`;
    ag.fillRect(x, y, w, 1.5);
    const bv = Math.max(70, Math.min(185, 128 + d * 1.6)) | 0;
    bg.fillStyle = `rgb(${bv},${bv},${bv})`;
    bg.fillRect(x, y, w, 1.5);
  }

  // Heavy horizontal panel seam bands & bolts
  for (const y of [0, 64]) {
    ag.fillStyle = 'rgba(0,0,0,0.45)';
    ag.fillRect(0, y, size, 4);
    ag.fillStyle = 'rgba(255,255,255,0.18)';
    ag.fillRect(0, y + 4, size, 2);
    bg.fillStyle = '#222222';
    bg.fillRect(0, y, size, 4);
    rg.fillStyle = '#b0b0b0';
    rg.fillRect(0, y, size, 5);
  }

  // Vertical seam + rivets
  ag.fillStyle = 'rgba(0,0,0,0.3)';
  ag.fillRect(62, 0, 3, size);
  bg.fillStyle = '#2c2c2c';
  bg.fillRect(62, 0, 3, size);

  for (let y = 14; y < size; y += 24) {
    for (const x of [10, 54, 72, 118]) {
      bg.fillStyle = '#e4e4e4';
      bg.beginPath();
      bg.arc(x, y, 2.2, 0, Math.PI * 2);
      bg.fill();
      ag.fillStyle = 'rgba(255,255,255,0.22)';
      ag.beginPath();
      ag.arc(x, y, 1.8, 0, Math.PI * 2);
      ag.fill();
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
  const size = 256;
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

  // Terrain / industrial floor panels & pipes
  for (let i = 0; i < 6; i++) {
    const px = Math.floor(rng() * 4) * 64;
    const py = Math.floor(rng() * 4) * 64;
    const shade = (rng() - 0.5) * 36;
    ag.fillStyle = `rgb(${Math.max(0, Math.min(255, r + shade)) | 0},${Math.max(0, Math.min(255, g + shade)) | 0},${Math.max(0, Math.min(255, b + shade)) | 0})`;
    ag.fillRect(px + 3, py + 3, 58, 58);
    bg.fillStyle = shade > 0 ? '#a8a8a8' : '#585858';
    bg.fillRect(px + 3, py + 3, 58, 58);
  }

  // Structural trench lines & industrial conduits
  ag.strokeStyle = 'rgba(0,0,0,0.42)';
  ag.lineWidth = 4;
  for (let k = 0; k < size; k += 64) {
    ag.beginPath();
    ag.moveTo(k, 0); ag.lineTo(k, size);
    ag.moveTo(0, k); ag.lineTo(size, k);
    ag.stroke();
  }
  // Subtle metallic conduit stripe
  ag.fillStyle = 'rgba(255,255,255,0.12)';
  ag.fillRect(0, 122, size, 10);
  bg.fillStyle = '#d4d4d4';
  bg.fillRect(0, 122, size, 10);
  rg.fillStyle = '#666666';
  rg.fillRect(0, 122, size, 10);

  // Surface noise
  for (let i = 0; i < 1600; i++) {
    const x = rng() * size;
    const y = rng() * size;
    const d = (rng() - 0.5) * 28;
    ag.fillStyle = `rgba(${Math.max(0, Math.min(255, r + d)) | 0},${Math.max(0, Math.min(255, g + d)) | 0},${Math.max(0, Math.min(255, b + d)) | 0},0.45)`;
    ag.fillRect(x, y, 3, 3);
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
  const size = 128;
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
