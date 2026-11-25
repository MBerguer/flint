// src/render/carDamageFx.ts - Multi-mesh ballistic wreck debris (spinning wheels + armor plates) & progressive scorch glow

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
  isWheel: boolean;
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

const MAX_PLATES = 96;
const MAX_WHEELS = 32;
const TOTAL = MAX_PLATES + MAX_WHEELS;

export function createWreckDebris(): DebrisHandle {
  const group = new THREE.Group();
  group.name = 'wreck-debris';

  const plateGeom = new THREE.BoxGeometry(0.75, 0.14, 0.9);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.48, metalness: 0.72 });
  const plateMesh = new THREE.InstancedMesh(plateGeom, plateMat, MAX_PLATES);
  plateMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  plateMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PLATES * 3), 3);
  plateMesh.count = 0;
  plateMesh.frustumCulled = false;

  const wheelGeom = new THREE.CylinderGeometry(0.46, 0.46, 0.34, 10);
  wheelGeom.rotateZ(Math.PI / 2);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.88, metalness: 0.15 });
  const wheelMesh = new THREE.InstancedMesh(wheelGeom, wheelMat, MAX_WHEELS);
  wheelMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  wheelMesh.count = 0;
  wheelMesh.frustumCulled = false;

  group.add(plateMesh, wheelMesh);

  const pool: DebrisChunk[] = Array.from({ length: TOTAL }, () => ({
    active: false,
    isWheel: false,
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
        nextIdx = (nextIdx + 1) % TOTAL;
        const angle = (i / 16) * Math.PI * 2 + (Math.random() - 0.5) * 0.4;
        const speed = 5 + Math.random() * 11;
        const isWheel = i < 4;
        d.active = true;
        d.isWheel = isWheel;
        d.pos.set(origin.x + (Math.random() - 0.5) * 1.1, origin.y + Math.random() * 0.6, origin.z + (Math.random() - 0.5) * 1.1);
        d.vel.set(Math.cos(angle) * speed, 6 + Math.random() * 9, Math.sin(angle) * speed);
        d.rot.set(Math.random() * 6, Math.random() * 6, Math.random() * 6);
        d.angVel.set((Math.random() - 0.5) * 16, (Math.random() - 0.5) * 14, (Math.random() - 0.5) * 16);
        d.scale.set(
          isWheel ? 1.0 : 0.6 + Math.random() * 0.9,
          isWheel ? 1.0 : 0.7 + Math.random() * 0.6,
          isWheel ? 1.0 : 0.6 + Math.random() * 0.9,
        );
        d.color.setHex(palette[i % palette.length]!);
        d.maxLife = 2.4 + Math.random() * 1.4;
        d.life = d.maxLife;
        d.floorY = floorY;
      }
    },
    update(dt: number): void {
      let pCount = 0;
      let wCount = 0;
      for (let i = 0; i < TOTAL; i++) {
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
          d.vel.y = -d.vel.y * (d.isWheel ? 0.55 : 0.4);
          d.vel.x *= 0.74;
          d.vel.z *= 0.74;
          d.angVel.multiplyScalar(0.78);
        }
        d.rot.x += d.angVel.x * dt;
        d.rot.y += d.angVel.y * dt;
        d.rot.z += d.angVel.z * dt;

        const fade = d.life < 0.5 ? d.life / 0.5 : 1;
        dummy.position.copy(d.pos);
        dummy.rotation.copy(d.rot);
        dummy.scale.copy(d.scale).multiplyScalar(fade);
        dummy.updateMatrix();
        if (d.isWheel && wCount < MAX_WHEELS) {
          wheelMesh.setMatrixAt(wCount++, dummy.matrix);
        } else if (!d.isWheel && pCount < MAX_PLATES) {
          plateMesh.setMatrixAt(pCount, dummy.matrix);
          plateMesh.setColorAt(pCount, d.color);
          pCount++;
        }
      }
      plateMesh.count = pCount;
      plateMesh.instanceMatrix.needsUpdate = true;
      if (plateMesh.instanceColor) plateMesh.instanceColor.needsUpdate = true;
      wheelMesh.count = wCount;
      wheelMesh.instanceMatrix.needsUpdate = true;
    },
  };
}

/** Applies progressive engine-fire emissive glow & heat vibration when critically damaged (preserving suspension baseY). */
export function updateCarDamageGlow(carMeshes: CarMeshHandle[], cars: CarState[], timeSec: number): void {
  for (let i = 0; i < cars.length; i++) {
    const car = cars[i]!;
    const handle = carMeshes[i];
    if (!handle || !handle.bodyGroup || car.armor <= 0) continue;
    const ratio = car.armor / Math.max(1, car.maxArmor ?? 400);
    const crit = ratio < 0.35 ? (0.35 - ratio) / 0.35 : 0;
    const pulse = crit > 0 ? 0.5 + 0.5 * Math.sin(timeSec * (10 + crit * 14)) : 0;

    if (handle.bodyGroup.userData.baseY === undefined) {
      handle.bodyGroup.userData.baseY = handle.bodyGroup.position.y;
    }
    const baseY = handle.bodyGroup.userData.baseY as number;
    if (crit > 0.2) {
      handle.bodyGroup.position.y = baseY + Math.sin(timeSec * 36 + i) * 0.03 * crit * pulse;
    } else if (handle.bodyGroup.position.y !== baseY) {
      handle.bodyGroup.position.y = baseY;
    }

    // Progressive red-orange heat emissive pulse on chassis paint when armor < 40%
    const heat = ratio < 0.4 ? ((0.4 - ratio) / 0.4) * (0.2 + 0.35 * pulse) : 0;
    if (handle.bodyGroup.userData.lastHeat !== (heat > 0 ? 1 : 0) || heat > 0) {
      handle.bodyGroup.userData.lastHeat = heat > 0 ? 1 : 0;
      handle.bodyGroup.traverse((obj) => {
        if (obj instanceof THREE.Mesh && obj.material instanceof THREE.MeshPhysicalMaterial && obj.material.clearcoat > 0.5) {
          obj.material.emissive.setRGB(heat * 0.9, heat * 0.22, 0);
        }
      });
    }
  }
}
