// src/render/shockwaves.ts - Textured additive heat-wave blast decals (no flat geometric rings)

import * as THREE from 'three';
import { getShockwaveSpriteTexture } from './fxTextures';

export interface ShockwaveHandle {
  group: THREE.Group;
  emit(x: number, y: number, z: number): void;
  update(dt: number): void;
}

export function createShockwavePool(maxWaves = 6): ShockwaveHandle {
  const group = new THREE.Group();
  group.name = 'shockwave-waves';
  const geom = new THREE.PlaneGeometry(2.0, 2.0);
  geom.rotateX(-Math.PI / 2);
  const tex = getShockwaveSpriteTexture();

  const waves = Array.from({ length: maxWaves }, () => {
    const mat = new THREE.MeshBasicMaterial({
      map: tex,
      color: 0xffaa44,
      transparent: true,
      opacity: 0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, mat, life: 0, maxLife: 0.45 };
  });
  let nextWave = 0;

  return {
    group,
    emit(x: number, y: number, z: number): void {
      const wave = waves[nextWave]!;
      nextWave = (nextWave + 1) % maxWaves;
      wave.mesh.position.set(x, y + 0.14, z);
      wave.mesh.rotation.y = Math.random() * Math.PI * 2;
      wave.mesh.scale.set(0.9, 1, 0.9);
      wave.mesh.visible = true;
      wave.life = wave.maxLife;
      wave.mat.opacity = 0.95;
    },
    update(dt: number): void {
      for (const w of waves) {
        if (w.life <= 0) continue;
        w.life -= dt;
        if (w.life <= 0) {
          w.mesh.visible = false;
          continue;
        }
        const prog = 1 - w.life / w.maxLife;
        const radius = 0.9 + prog * 9.5;
        w.mesh.scale.set(radius, 1, radius);
        w.mat.opacity = Math.pow(1 - prog, 1.5) * 0.92;
      }
    },
  };
}
