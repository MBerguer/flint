// src/render/decals.ts - Persistent ring-buffered blast craters & scorch marks on the road

import * as THREE from 'three';
import { toThree } from './coords';
import type { Vec2 } from '../sim/types';

export interface DecalsHandle {
  mesh: THREE.InstancedMesh;
  stampBlast(pos: Vec2, z: number, radius?: number): void;
}

const MAX_DECALS = 160;

function createScorchTexture(): THREE.CanvasTexture | null {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (!ctx) return null;

  const grad = ctx.createRadialGradient(64, 64, 4, 64, 64, 60);
  grad.addColorStop(0, 'rgba(8, 6, 5, 0.92)');
  grad.addColorStop(0.42, 'rgba(26, 16, 10, 0.72)');
  grad.addColorStop(0.72, 'rgba(52, 24, 8, 0.35)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  // Subtle radial soot streaks
  ctx.strokeStyle = 'rgba(12, 10, 8, 0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2 + (i % 2) * 0.12;
    ctx.beginPath();
    ctx.moveTo(64 + Math.cos(a) * 14, 64 + Math.sin(a) * 14);
    ctx.lineTo(64 + Math.cos(a) * 56, 64 + Math.sin(a) * 56);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

export function createBlastDecals(): DecalsHandle {
  const geom = new THREE.PlaneGeometry(1, 1);
  geom.rotateX(-Math.PI / 2);
  const tex = createScorchTexture();
  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    color: tex ? 0xffffff : 0x111111,
    transparent: true,
    opacity: 0.85,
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
    stampBlast(pos: Vec2, z: number, radius = 4.6): void {
      const p = toThree(pos.x, pos.y, z + 0.05, posScratch);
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
