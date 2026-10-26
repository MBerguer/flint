import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import { toThree } from '../coords';

export const DRAKONIS_PALETTE = {
  sky: 0x0d0718,
  ground: 0x160c28,
  road: 0x241838,
  edge: 0x3d2b59,
  cliff: 0x1a2130,
  railAccent: 0xa855f7, // Bright purple organic bumped rail
} as const;

export interface DrakonisPropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export function createDrakonisRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#241838';
  ctx.fillRect(0, 0, 64, 64);

  // Subtle dark violet tech grid
  ctx.strokeStyle = '#2f2048';
  ctx.lineWidth = 1;
  ctx.strokeRect(0, 0, 64, 64);
  ctx.strokeRect(16, 16, 32, 32);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(12, 12);
  return texture;
}

export function buildDrakonisProps(track: TrackGeometry): DrakonisPropsHandle {
  const group = new THREE.Group();
  group.name = 'drakonis-props';

  // Alien Crystal Cluster Material
  const crystalMat = new THREE.MeshStandardMaterial({
    color: 0x8b5cf6,
    emissive: 0x3b0764,
    roughness: 0.2,
    metalness: 0.8,
  });

  // Alien Pod Material
  const podMat = new THREE.MeshStandardMaterial({
    color: 0x312e81,
    roughness: 0.5,
    metalness: 0.3,
  });

  const animatedLights: THREE.PointLight[] = [];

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

    // Glowing alien crystal cluster
    const cluster = new THREE.Group();
    const spireGeom = new THREE.ConeGeometry(1.4, 6, 5);
    const spire = new THREE.Mesh(spireGeom, crystalMat);
    spire.position.y = 3;
    spire.rotation.z = (Math.random() - 0.5) * 0.3;
    cluster.add(spire);

    const subGeom = new THREE.ConeGeometry(0.8, 3.5, 5);
    const subSpire = new THREE.Mesh(subGeom, crystalMat);
    subSpire.position.set(1.2, 1.75, 0.5);
    subSpire.rotation.z = 0.3;
    cluster.add(subSpire);

    // Bioluminescent crystal light
    const light = new THREE.PointLight(0xa855f7, 2, 35);
    light.position.set(0, 4, 0);
    cluster.add(light);
    animatedLights.push(light);

    cluster.position.set(tPos.x, tPos.y, tPos.z);
    group.add(cluster);

    // Alien organic spore pod on opposite side
    const opX = smp.pos.x - right.x * (dist + 4);
    const opY = smp.pos.y - right.y * (dist + 4);
    const opPos = toThree(opX, opY, 0);
    const podGeom = new THREE.DodecahedronGeometry(2.5);
    const pod = new THREE.Mesh(podGeom, podMat);
    pod.position.set(opPos.x, opPos.y + 2.5, opPos.z);
    group.add(pod);
  }

  return {
    group,
    update(time: number) {
      for (let i = 0; i < animatedLights.length; i++) {
        animatedLights[i]!.intensity = 1.8 + 0.6 * Math.sin(time * 3 + i);
      }
    },
  };
}
