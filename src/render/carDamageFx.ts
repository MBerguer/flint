// src/render/carDamageFx.ts - Ballistic wreck debris instanced pool & progressive damage visuals

import * as THREE from 'three';
import { toThree } from './coords';
import { PLATEAU_BASE } from '../data/tuning';
import type { Vec2 } from '../sim/types';
import type { CarState } from '../sim/car';
import type { CarMeshHandle } from './carMesh';

export interface DebrisHandle {
  group: THREE.Group;
  emitWreck(pos: Vec2, z: number, bodyColor: number): void;
  update(dt: number): void;
}

interface DebrisChunk {
  active: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  rot: THREE.Euler;
  angVel: THREE.Vector3;
  scale: THREE.Vector3;
  color: THREE.Color;
  life: number;
  maxLife: number;
  floorY: number;
}

const MAX_DEBRIS = 120;

export function createWreckDebris(): DebrisHandle {
  const group = new THREE.Group();
  group.name = 'wreck-debris';

  const geom = new THREE.BoxGeometry(0.55, 0.25, 0.75);
  const mat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.55,
    metalness: 0.65,
  });
  const mesh = new THREE.InstancedMesh(geom, mat, MAX_DEBRIS);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_DEBRIS * 3), 3);
  mesh.count = 0;
  mesh.frustumCulled = false;
  mesh.castShadow = !navigator.webdriver;
  group.add(mesh);

  const pool: DebrisChunk[] = Array.from({ length: MAX_DEBRIS }, () => ({
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    rot: new THREE.Euler(),
    angVel: new THREE.Vector3(),
    scale: new THREE.Vector3(1, 1, 1),
    color: new THREE.Color(),
    life: 0,
    maxLife: 2.5,
    floorY: PLATEAU_BASE,
  }));

  let nextIdx = 0;
  const dummy = new THREE.Object3D();
  const posScratch = new THREE.Vector3();

  return {
    group,
    emitWreck(pos: Vec2, z: number, bodyColor: number): void {
      const origin = toThree(pos.x, pos.y, z + 0.7, posScratch);
      const floorY = origin.y - 0.55;
      const palette = [bodyColor, 0x1c1c1c, 0x3f3f46, 0x7c2d12, 0xd97706];
      for (let i = 0; i < 16; i++) {
        const d = pool[nextIdx]!;
        nextIdx = (nextIdx + 1) % MAX_DEBRIS;
        const angle = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 5 + Math.random() * 11;
        d.active = true;
        d.pos.set(
          origin.x + (Math.random() - 0.5) * 1.1,
          origin.y + Math.random() * 0.6,
          origin.z + (Math.random() - 0.5) * 1.1,
        );
        d.vel.set(Math.cos(angle) * speed, 6 + Math.random() * 9, Math.sin(angle) * speed);
        d.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        d.angVel.set((Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 14);
        const isWheel = i < 4;
        d.scale.set(
          isWheel ? 0.85 : 0.5 + Math.random() * 1.0,
          isWheel ? 1.4 : 0.4 + Math.random() * 0.8,
          isWheel ? 0.85 : 0.6 + Math.random() * 1.1,
        );
        d.color.setHex(isWheel ? 0x141414 : palette[i % palette.length]!);
        d.maxLife = 2.2 + Math.random() * 1.4;
        d.life = d.maxLife;
        d.floorY = floorY;
      }
    },
    update(dt: number): void {
      let count = 0;
      for (let i = 0; i < MAX_DEBRIS; i++) {
        const d = pool[i]!;
        if (!d.active) continue;
        d.life -= dt;
        if (d.life <= 0) {
          d.active = false;
          continue;
        }
        d.pos.addScaledVector(d.vel, dt);
        d.vel.y -= 24.0 * dt;
        if (d.pos.y < d.floorY && d.vel.y < 0) {
          d.pos.y = d.floorY;
          d.vel.y = -d.vel.y * 0.42;
          d.vel.x *= 0.72;
          d.vel.z *= 0.72;
          d.angVel.multiplyScalar(0.75);
        }
        d.rot.x += d.angVel.x * dt;
        d.rot.y += d.angVel.y * dt;
        d.rot.z += d.angVel.z * dt;

        const fade = d.life < 0.5 ? d.life / 0.5 : 1;
        dummy.position.copy(d.pos);
        dummy.rotation.copy(d.rot);
        dummy.scale.copy(d.scale).multiplyScalar(fade);
        dummy.updateMatrix();
        mesh.setMatrixAt(count, dummy.matrix);
        mesh.setColorAt(count, d.color);
        count++;
      }
      mesh.count = count;
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    },
  };
}

/** Applies subtle critical-damage hazard flicker to chassis materials when armor < 35%. */
export function updateCarDamageGlow(carMeshes: CarMeshHandle[], cars: CarState[], timeSec: number): void {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i]!;
    const handle = carMeshes[i];
    if (!handle || car.armor <= 0) continue;
    const ratio = car.armor / Math.max(1, car.maxArmor ?? 400);
    const crit = ratio < 0.35 ? (0.35 - ratio) / 0.35 : 0;
    const pulse = crit > 0 ? 0.5 + 0.5 * Math.sin(timeSec * (10 + crit * 14)) : 0;
    // Slight heat-pulse jitter on engine/body when critically damaged (preserving suspension baseY!)
    if (handle.bodyGroup) {
      if (handle.bodyGroup.userData.baseY === undefined) {
        handle.bodyGroup.userData.baseY = handle.bodyGroup.position.y;
      }
      const baseY = handle.bodyGroup.userData.baseY as number;
      if (crit > 0.2) {
        handle.bodyGroup.position.y = baseY + Math.sin(timeSec * 36 + i) * 0.03 * crit * pulse;
      } else if (handle.bodyGroup.position.y !== baseY) {
        handle.bodyGroup.position.y = baseY;
      }
    }
  }
}
