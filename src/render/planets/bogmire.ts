import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import { toThree } from '../coords';

export const BOGMIRE_PALETTE = {
  sky: 0x071e30,
  ground: 0x0d2b45, // Deep swamp water
  road: 0x42291a, // Dark mud surface
  edge: 0x71717a, // Grey metal spike rails
  cliff: 0x24150c, // Dark wooden bark
  railAccent: 0xd4d4d8,
} as const;

export interface BogmirePropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export function createBogmireRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#42291a';
  ctx.fillRect(0, 0, 64, 64);

  // Muddy tire tread tracks
  ctx.fillStyle = '#341f13';
  ctx.fillRect(10, 0, 8, 64);
  ctx.fillRect(46, 0, 8, 64);

  // Irregular wet spots
  ctx.fillStyle = '#26160d';
  for (let i = 0; i < 6; i++) {
    const rx = (i * 11) % 50 + 5;
    const ry = (i * 17) % 50 + 5;
    ctx.beginPath();
    ctx.arc(rx, ry, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

export function buildBogmireProps(track: TrackGeometry): BogmirePropsHandle {
  const group = new THREE.Group();
  group.name = 'bogmire-props';

  // Bark & wood materials
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x3d2415,
    roughness: 0.9,
    metalness: 0.1,
  });

  const mossMat = new THREE.MeshStandardMaterial({
    color: 0x166534,
    roughness: 0.8,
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

    // Tree stump in swamp water
    const stump = new THREE.Group();
    const trunkGeom = new THREE.CylinderGeometry(1.6, 2.2, 4.5, 8);
    const trunk = new THREE.Mesh(trunkGeom, woodMat);
    trunk.position.y = 2.25;
    stump.add(trunk);

    // Moss layer on top
    const capGeom = new THREE.CylinderGeometry(1.65, 1.65, 0.4, 8);
    const cap = new THREE.Mesh(capGeom, mossMat);
    cap.position.y = 4.4;
    stump.add(cap);

    stump.position.set(tPos.x, tPos.y, tPos.z);
    group.add(stump);

    // Floating log on opposite side
    const opX = smp.pos.x - right.x * (dist + 3);
    const opY = smp.pos.y - right.y * (dist + 3);
    const opPos = toThree(opX, opY, 0.4);
    const logGeom = new THREE.CylinderGeometry(0.7, 0.7, 6, 6);
    const log = new THREE.Mesh(logGeom, woodMat);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = smp.heading + 0.3;
    log.position.set(opPos.x, opPos.y, opPos.z);
    group.add(log);
  }

  return {
    group,
    update(_time: number) {},
  };
}
