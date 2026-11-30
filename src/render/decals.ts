// src/render/decals.ts - Soft FBM-feathered persistent scorch & blast marks on the road

import * as THREE from 'three';
import { toThree } from './coords';
import type { Vec2 } from '../sim/types';

export interface DecalsHandle {
  mesh: THREE.InstancedMesh;
  stampBlast(pos: Vec2, z: number, radius?: number): void;
}

const MAX_DECALS = 120;

function createSoftScorchTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const img = ctx.createImageData(size, size);
  const d = img.data;
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const nx = (x / size) * 2 - 1;
      const ny = (y / size) * 2 - 1;
      const r = Math.hypot(nx, ny);
      const ang = Math.atan2(ny, nx);
      // Organic star-like soot rays + soft Gaussian falloff (zero hard ring!)
      const ray = 0.5 + 0.5 * Math.sin(ang * 7.0 + Math.sin(ang * 3.0) * 1.4);
      const distortedR = r / (0.78 + ray * 0.24);
      const alpha = Math.max(0, Math.exp(-distortedR * distortedR * 3.6) - 0.04) * 0.72;
      const idx = (y * size + x) * 4;
      d[idx] = 14;
      d[idx + 1] = 11;
      d[idx + 2] = 9;
      d[idx + 3] = Math.round(Math.min(1, alpha) * 255);
    }
  }
  ctx.putImageData(img, 0, 0);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createBlastDecals(): DecalsHandle {
  const geom = new THREE.PlaneGeometry(1, 1);
  geom.rotateX(-Math.PI / 2);
  const tex = createSoftScorchTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -3,
  });

  const mesh = new THREE.InstancedMesh(geom, mat, MAX_DECALS);
  mesh.name = 'blast-decals';
  mesh.count = 0;
  mesh.frustumCulled = false;

  const dummy = new THREE.Object3D();
  const posScratch = new THREE.Vector3();
  let cursor = 0;
  let filled = 0;

  return {
    mesh,
    stampBlast(pos: Vec2, z: number, radius = 4.2): void {
      const p = toThree(pos.x, pos.y, z + 0.04, posScratch);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, Math.random() * Math.PI * 2, 0);
      dummy.scale.set(radius, 1, radius);
      dummy.updateMatrix();
      mesh.setMatrixAt(cursor, dummy.matrix);
      cursor = (cursor + 1) % MAX_DECALS;
      filled = Math.min(MAX_DECALS, filled + 1);
      mesh.count = filled;
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
