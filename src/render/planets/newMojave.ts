import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import { toThree } from '../coords';

export const NEW_MOJAVE_PALETTE = {
  sky: 0x4a1805, // Scorching desert twilight
  ground: 0xb45309, // Orange desert sand
  road: 0x1c2b1e, // Dark olive-green surface
  edge: 0xca8a04, // Yellow stud rails
  cliff: 0x142318, // Dark green lattice / rock
  railAccent: 0xfacc15,
} as const;

export interface NewMojavePropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export function createNewMojaveRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Dark olive green base
  ctx.fillStyle = '#1c2b1e';
  ctx.fillRect(0, 0, 64, 64);

  // Surface texture / faint grid cracks
  ctx.strokeStyle = '#273c2a';
  ctx.lineWidth = 1;
  ctx.strokeRect(4, 4, 56, 56);
  ctx.strokeRect(16, 16, 32, 32);

  // Weathered oil flecks and dry heat cracks
  ctx.fillStyle = '#121c13';
  for (let i = 0; i < 8; i++) {
    const rx = (i * 13) % 54 + 5;
    const ry = (i * 19) % 54 + 5;
    ctx.fillRect(rx, ry, 2, 2);
  }

  // Yellow warning dashes on borders
  ctx.fillStyle = '#ca8a04';
  ctx.fillRect(1, 10, 3, 12);
  ctx.fillRect(1, 42, 3, 12);
  ctx.fillRect(60, 10, 3, 12);
  ctx.fillRect(60, 42, 3, 12);

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

export function buildNewMojaveProps(track: TrackGeometry): NewMojavePropsHandle {
  const group = new THREE.Group();
  group.name = 'new-mojave-props';

  // Sandstone rock material
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x9a3412,
    roughness: 0.9,
    metalness: 0.1,
  });

  // Bone material for skeletons
  const boneMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    roughness: 0.6,
  });

  // Dark crater rim material
  const craterMat = new THREE.MeshStandardMaterial({
    color: 0x451a03,
    roughness: 0.95,
  });

  // Emissive alien egg material
  const eggMat = new THREE.MeshStandardMaterial({
    color: 0xdc2626,
    emissive: 0x991b1b,
    roughness: 0.3,
  });

  const sampleCount = track.samples.length;
  const propInterval = Math.max(1, Math.floor(sampleCount / 6));

  for (let i = 0; i < sampleCount; i += propInterval) {
    const smp = track.samples[i]!;
    const fwd = { x: Math.cos(smp.heading), y: Math.sin(smp.heading) };
    const right = { x: -fwd.y, y: fwd.x };
    const dist = 17;
    const px = smp.pos.x + right.x * dist;
    const py = smp.pos.y + right.y * dist;
    const tPos = toThree(px, py, 0);

    // Weathered desert sandstone spires
    const rockGroup = new THREE.Group();
    const rockGeom = new THREE.DodecahedronGeometry(2.4, 0);
    const rock = new THREE.Mesh(rockGeom, rockMat);
    rock.scale.set(1.2, 2.6, 1.1);
    rock.position.y = 2.8;
    rockGroup.add(rock);
    rockGroup.position.set(tPos.x, tPos.y, tPos.z);
    group.add(rockGroup);

    // Opposite side: crater nest or skeleton
    const opX = smp.pos.x - right.x * (dist + 2);
    const opY = smp.pos.y - right.y * (dist + 2);
    const opPos = toThree(opX, opY, 0);

    if (i % (propInterval * 2) === 0) {
      // Animal skeleton / ribs
      const ribGroup = new THREE.Group();
      for (let r = -2; r <= 2; r++) {
        const archGeom = new THREE.TorusGeometry(1.6, 0.22, 6, 12, Math.PI);
        const arch = new THREE.Mesh(archGeom, boneMat);
        arch.position.set(r * 1.0, 0, 0);
        arch.rotation.y = Math.PI / 2;
        arch.rotation.x = Math.PI / 2;
        ribGroup.add(arch);
      }
      ribGroup.position.set(opPos.x, opPos.y, opPos.z);
      group.add(ribGroup);
    } else {
      // Crater nest with red eggs
      const craterGroup = new THREE.Group();
      const ringGeom = new THREE.TorusGeometry(2.2, 0.8, 8, 12);
      const ring = new THREE.Mesh(ringGeom, craterMat);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.4;
      craterGroup.add(ring);

      // 3 red eggs in center
      for (let e = 0; e < 3; e++) {
        const eggGeom = new THREE.SphereGeometry(0.55, 8, 8);
        const egg = new THREE.Mesh(eggGeom, eggMat);
        const angle = (e * 2 * Math.PI) / 3;
        egg.position.set(Math.cos(angle) * 0.8, 0.4, Math.sin(angle) * 0.8);
        craterGroup.add(egg);
      }
      craterGroup.position.set(opPos.x, opPos.y, opPos.z);
      group.add(craterGroup);
    }
  }

  return {
    group,
    update(_time: number, _dt: number) {},
  };
}
