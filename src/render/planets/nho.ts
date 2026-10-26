import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import { toThree } from '../coords';

export const NHO_PALETTE = {
  sky: 0x07111e, // Deep arctic night
  ground: 0xe2e8f0, // Pure snow blanket
  road: 0x1d4ed8, // Vibrant blue glacial ice
  edge: 0x93c5fd, // Frosty cyan rails
  cliff: 0x0f172a, // Dark slate permafrost
  railAccent: 0xe0f2fe,
} as const;

export interface NhoPropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export function createNhoRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Deep glacial ice blue
  ctx.fillStyle = '#1e40af';
  ctx.fillRect(0, 0, 64, 64);

  // Hexagonal ice frost cracks
  ctx.strokeStyle = '#60a5fa';
  ctx.lineWidth = 1;
  ctx.beginPath();
  // Draw hexagonal crystal grid
  for (let y = 0; y < 64; y += 16) {
    for (let x = 0; x < 64; x += 16) {
      ctx.moveTo(x + 4, y);
      ctx.lineTo(x + 12, y);
      ctx.lineTo(x + 16, y + 8);
      ctx.lineTo(x + 12, y + 16);
      ctx.lineTo(x + 4, y + 16);
      ctx.lineTo(x, y + 8);
      ctx.closePath();
    }
  }
  ctx.stroke();

  // White frost sheen highlights
  ctx.fillStyle = '#dbeafe';
  for (let i = 0; i < 8; i++) {
    const rx = (i * 17) % 56 + 4;
    const ry = (i * 23) % 56 + 4;
    ctx.fillRect(rx, ry, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

export function buildNhoProps(track: TrackGeometry): NhoPropsHandle {
  const group = new THREE.Group();
  group.name = 'nho-props';

  // Pine needles & snow cap materials
  const pineMat = new THREE.MeshStandardMaterial({
    color: 0x14532d,
    roughness: 0.8,
  });

  const snowMat = new THREE.MeshStandardMaterial({
    color: 0xf8fafc,
    roughness: 0.9,
  });

  const trunkMat = new THREE.MeshStandardMaterial({
    color: 0x3e2723,
    roughness: 0.9,
  });

  // Glacial ice crystal material
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x38bdf8,
    roughness: 0.1,
    metalness: 0.8,
    transparent: true,
    opacity: 0.9,
  });

  const sampleCount = track.samples.length;
  const propInterval = Math.max(1, Math.floor(sampleCount / 6));

  for (let i = 0; i < sampleCount; i += propInterval) {
    const smp = track.samples[i]!;
    const fwd = { x: Math.cos(smp.heading), y: Math.sin(smp.heading) };
    const right = { x: -fwd.y, y: fwd.x };
    const dist = 16;
    const px = smp.pos.x + right.x * dist;
    const py = smp.pos.y + right.y * dist;
    const tPos = toThree(px, py, 0);

    // Frosted pine tree
    const treeGroup = new THREE.Group();
    // Trunk
    const trunkGeom = new THREE.CylinderGeometry(0.5, 0.7, 2, 6);
    const trunk = new THREE.Mesh(trunkGeom, trunkMat);
    trunk.position.y = 1;
    treeGroup.add(trunk);

    // Pine foliage tiers with snow
    for (let tier = 0; tier < 3; tier++) {
      const radius = 2.4 - tier * 0.6;
      const height = 1.8;
      const coneGeom = new THREE.ConeGeometry(radius, height, 7);
      const cone = new THREE.Mesh(coneGeom, pineMat);
      cone.position.y = 2.2 + tier * 1.3;
      treeGroup.add(cone);

      // Snow cap
      const capGeom = new THREE.ConeGeometry(radius * 0.55, height * 0.45, 7);
      const cap = new THREE.Mesh(capGeom, snowMat);
      cap.position.y = 2.2 + tier * 1.3 + height * 0.3;
      treeGroup.add(cap);
    }

    treeGroup.position.set(tPos.x, tPos.y, tPos.z);
    group.add(treeGroup);

    // Opposite side: Ice crystal spire cluster
    const opX = smp.pos.x - right.x * (dist + 3);
    const opY = smp.pos.y - right.y * (dist + 3);
    const opPos = toThree(opX, opY, 0);

    const spireGroup = new THREE.Group();
    for (let c = 0; c < 3; c++) {
      const spireGeom = new THREE.ConeGeometry(0.8 - c * 0.15, 3.8 - c * 0.6, 5);
      const spire = new THREE.Mesh(spireGeom, crystalMat);
      const angle = (c * 2 * Math.PI) / 3;
      spire.position.set(Math.cos(angle) * 0.7, 1.9 - c * 0.3, Math.sin(angle) * 0.7);
      spire.rotation.z = (c - 1) * 0.15;
      spireGroup.add(spire);
    }
    spireGroup.position.set(opPos.x, opPos.y, opPos.z);
    group.add(spireGroup);
  }

  return {
    group,
    update(_time: number, _dt: number) {},
  };
}
