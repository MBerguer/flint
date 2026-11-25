// src/render/planetEnv.ts - Per-planet procedural HDR PMREM environments & cinematic color grading LUTs

import * as THREE from 'three';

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

/**
 * Generates a rich procedural HDR-like PMREM environment map tailored to each planet
 * so clearcoat car bodies, chrome spikes, and wet/icy roads reflect authentic world lighting.
 */
export function getPlanetEnvironmentTexture(gl: THREE.WebGLRenderer, planet: string): THREE.Texture {
  const key = planet in PLANET_VISUAL_PROFILES ? planet : 'chem6';
  const cached = envCache.get(key);
  if (cached) return cached;

  const p = getPlanetVisualProfile(key);
  const envScene = new THREE.Scene();
  envScene.background = new THREE.Color(p.skyTop);

  // Upper sky dome panel
  const topPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(40, 40),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(p.keyLight).multiplyScalar(2.4), side: THREE.DoubleSide }),
  );
  topPanel.position.set(0, 18, 0);
  topPanel.rotation.x = Math.PI / 2;
  envScene.add(topPanel);

  // Horizon ring panels for dramatic metallic car reflections
  const horizonColor = new THREE.Color(p.skyHorizon).multiplyScalar(1.9);
  const rimColor = new THREE.Color(p.rimLight).multiplyScalar(2.6);
  for (let i = 0; i < 4; i++) {
    const ang = (i / 4) * Math.PI * 2;
    const panel = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 12),
      new THREE.MeshBasicMaterial({ color: i % 2 === 0 ? horizonColor : rimColor, side: THREE.DoubleSide }),
    );
    panel.position.set(Math.cos(ang) * 20, 3, Math.sin(ang) * 20);
    panel.lookAt(0, 3, 0);
    envScene.add(panel);
  }

  // Ground bounce (especially dramatic orange under-glow on Inferno & green on Chem VI)
  const floorPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(44, 44),
    new THREE.MeshBasicMaterial({ color: new THREE.Color(p.groundBounce).multiplyScalar(1.4), side: THREE.DoubleSide }),
  );
  floorPanel.position.set(0, -14, 0);
  floorPanel.rotation.x = -Math.PI / 2;
  envScene.add(floorPanel);

  const pmrem = new THREE.PMREMGenerator(gl);
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  envCache.set(key, rt.texture);
  return rt.texture;
}
