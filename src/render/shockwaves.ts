// src/render/shockwaves.ts - Expanding glowing ground shockwave ring pool for explosions

import * as THREE from 'three';

export interface ShockwaveHandle {
  group: THREE.Group;
  emit(x: number, y: number, z: number): void;
  update(dt: number): void;
}

export function createShockwavePool(maxWaves = 6): ShockwaveHandle {
  const group = new THREE.Group();
  group.name = 'shockwave-rings';
  const geom = new THREE.RingGeometry(0.75, 1.0, 24);
  geom.rotateX(-Math.PI / 2);

  const waves = Array.from({ length: maxWaves }, () => {
    const mat = new THREE.MeshBasicMaterial({
      color: 0xffaa33,
      transparent: true,
      opacity: 0,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const mesh = new THREE.Mesh(geom, mat);
    mesh.visible = false;
    group.add(mesh);
    return { mesh, mat, life: 0, maxLife: 0.42 };
  });
  let nextWave = 0;

  return {
    group,
    emit(x: number, y: number, z: number): void {
      const wave = waves[nextWave]!;
      nextWave = (nextWave + 1) % maxWaves;
      wave.mesh.position.set(x, y + 0.12, z);
      wave.mesh.scale.set(0.8, 1, 0.8);
      wave.mesh.visible = true;
      wave.life = wave.maxLife;
      wave.mat.opacity = 0.85;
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
        const radius = 0.8 + prog * 11.5;
        w.mesh.scale.set(radius, 1, radius);
        w.mat.opacity = (1 - prog) * 0.85;
      }
    },
  };
}
