// src/render/planetEnv.ts - Per-planet procedural equirectangular HDR-like PMREM sky domes & color grading profiles

import * as THREE from 'three';
import { shouldUseWebGpu } from './backend/webgpuBackend';

export interface PlanetVisualProfile {
  readonly skyTop: number;
  readonly skyHorizon: number;
  readonly groundBounce: number;
  readonly keyLight: number;
  readonly rimLight: number;
  readonly gradeTint: [number, number, number];
  readonly contrast: number;
  readonly saturation: number;
  readonly sprayColor: number;
}

export const PLANET_VISUAL_PROFILES: Record<string, PlanetVisualProfile> = {
  chem6: {
    skyTop: 0x0b1712,
    skyHorizon: 0x3b4a2e,
    groundBounce: 0x6b4b12,
    keyLight: 0xfff0cc,
    rimLight: 0xd9f99d,
    gradeTint: [1.03, 1.01, 0.94],
    contrast: 1.07,
    saturation: 1.12,
    sprayColor: 0x84cc16,
  },
  drakonis: {
    skyTop: 0x090418,
    skyHorizon: 0x3b1363,
    groundBounce: 0x164e3a,
    keyLight: 0xe9d5ff,
    rimLight: 0x22c55e,
    gradeTint: [1.04, 0.96, 1.08],
    contrast: 1.09,
    saturation: 1.18,
    sprayColor: 0xa855f7,
  },
  bogmire: {
    skyTop: 0x091410,
    skyHorizon: 0x1d3b2b,
    groundBounce: 0x3b2c1a,
    keyLight: 0xd9f99d,
    rimLight: 0x38bdf8,
    gradeTint: [0.95, 1.04, 0.98],
    contrast: 1.08,
    saturation: 1.06,
    sprayColor: 0x65a30d,
  },
  newMojave: {
    skyTop: 0x2a0f04,
    skyHorizon: 0xd97706,
    groundBounce: 0x9a3412,
    keyLight: 0xffedd5,
    rimLight: 0xfacc15,
    gradeTint: [1.08, 1.01, 0.91],
    contrast: 1.06,
    saturation: 1.14,
    sprayColor: 0xea580c,
  },
  nho: {
    skyTop: 0x061a2e,
    skyHorizon: 0x38bdf8,
    groundBounce: 0xbae6fd,
    keyLight: 0xf0f9ff,
    rimLight: 0x67e8f9,
    gradeTint: [0.93, 1.02, 1.09],
    contrast: 1.08,
    saturation: 1.12,
    sprayColor: 0xe0f2fe,
  },
  inferno: {
    skyTop: 0x1a0303,
    skyHorizon: 0xb91c1c,
    groundBounce: 0xff4500,
    keyLight: 0xffd7ba,
    rimLight: 0xff6b00,
    gradeTint: [1.1, 0.95, 0.9],
    contrast: 1.12,
    saturation: 1.2,
    sprayColor: 0xff4500,
  },
};

export function getPlanetVisualProfile(planet: string): PlanetVisualProfile {
  return PLANET_VISUAL_PROFILES[planet] ?? PLANET_VISUAL_PROFILES.chem6!;
}

const envCache = new Map<string, THREE.Texture>();

function hexCss(hex: number): string {
  return `#${hex.toString(16).padStart(6, '0')}`;
}

/** Paints a 512x256 equirectangular planetary sky dome (gradient, sun disc + corona, stars, nebula, ground bounce). */
function buildEquirectSkyCanvas(p: PlanetVisualProfile): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 256;
  const ctx = c.getContext('2d')!;

  // 1. Vertical sky -> horizon -> ground bounce gradient
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0.0, hexCss(p.skyTop));
  grad.addColorStop(0.38, hexCss(p.skyHorizon));
  grad.addColorStop(0.5, hexCss(p.rimLight));
  grad.addColorStop(0.58, hexCss(p.skyHorizon));
  grad.addColorStop(1.0, hexCss(p.groundBounce));
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 256);

  // 2. Subtle starfield / atmospheric dust specks in upper hemisphere
  ctx.fillStyle = 'rgba(255,255,255,0.65)';
  for (let i = 0; i < 64; i++) {
    const sx = (i * 79 + 23) % 512;
    const sy = (i * 37 + 11) % 92;
    ctx.fillRect(sx, sy, (i % 3 === 0) ? 2 : 1, (i % 3 === 0) ? 2 : 1);
  }

  // 3. Planetary sun disc + radial specular corona for crisp metallic clearcoat reflections
  const sunX = 160;
  const sunY = 74;
  const sunGrad = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 72);
  sunGrad.addColorStop(0, '#ffffff');
  sunGrad.addColorStop(0.22, hexCss(p.keyLight));
  sunGrad.addColorStop(0.55, `${hexCss(p.rimLight)}66`);
  sunGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = sunGrad;
  ctx.beginPath();
  ctx.arc(sunX, sunY, 72, 0, Math.PI * 2);
  ctx.fill();

  // 4. Secondary horizon rim bounce on opposite azimuth
  const rimGrad = ctx.createRadialGradient(410, 118, 6, 410, 118, 90);
  rimGrad.addColorStop(0, `${hexCss(p.rimLight)}cc`);
  rimGrad.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = rimGrad;
  ctx.beginPath();
  ctx.arc(410, 118, 90, 0, Math.PI * 2);
  ctx.fill();

  return c;
}

/**
 * Generates a rich procedural equirectangular environment map tailored to each planet.
 * Uses standard EquirectangularReflectionMapping CanvasTexture so BOTH WebGPURenderer and WebGLRenderer
 * automatically generate native IBL PMREM without cross-context render-target conflicts.
 */
export function getPlanetEnvironmentTexture(gl: THREE.WebGLRenderer, planet: string): THREE.Texture {
  const key = planet in PLANET_VISUAL_PROFILES ? planet : 'chem6';
  const cached = envCache.get(key);
  if (cached) return cached;

  const p = getPlanetVisualProfile(key);
  let tex: THREE.Texture;

  if (typeof document !== 'undefined') {
    const equirect = new THREE.CanvasTexture(buildEquirectSkyCanvas(p));
    equirect.mapping = THREE.EquirectangularReflectionMapping;
    equirect.colorSpace = THREE.SRGBColorSpace;
    equirect.needsUpdate = true;
    if (!shouldUseWebGpu()) {
      const pmrem = new THREE.PMREMGenerator(gl);
      pmrem.compileEquirectangularShader();
      tex = pmrem.fromEquirectangular(equirect).texture;
      equirect.dispose();
      pmrem.dispose();
    } else {
      tex = equirect;
    }
  } else {
    const data = new Uint8Array([32, 48, 32, 255]);
    const fallback = new THREE.DataTexture(data, 1, 1);
    fallback.mapping = THREE.EquirectangularReflectionMapping;
    fallback.needsUpdate = true;
    tex = fallback;
  }

  envCache.set(key, tex);
  return tex;
}
