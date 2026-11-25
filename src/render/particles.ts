// src/render/particles.ts - Camera-facing textured FBM fire/smoke/spark billboard particle system (WebGPU & WebGL2)

import * as THREE from 'three';
import { toThree } from './coords';
import { createSkidMarks } from './skidMarks';
import { createShockwavePool } from './shockwaves';
import { getFireSpriteTexture, getSmokeSpriteTexture } from './fxTextures';
import { PLATEAU_BASE } from '../data/tuning';
import type { Vec2 } from '../sim/types';

export interface ParticlesHandle {
  group: THREE.Group;
  emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean): void;
  emitDamageSmoke(pos: Vec2, z: number, heading: number, severity: number): void;
  emitExplosion(pos: Vec2, z: number): void;
  emitMuzzleFlash(pos: Vec2, z: number, heading: number): void;
  emitSparks(pos: Vec2, z: number): void;
  emitSurfaceSpray(pos: Vec2, z: number, heading: number, hexColor: number): void;
  emitSkidMark(pos: Vec2, z: number, heading: number): void;
  update(dt: number, camera?: THREE.Camera): void;
}

interface PooledParticle {
  active: boolean;
  additive: boolean;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  spin: number;
  angle: number;
  color: THREE.Color;
  gravity: number;
  growth: number;
  bounce: number;
  floorY: number;
}

export function createParticlesSystem(): ParticlesHandle {
  const group = new THREE.Group();
  group.name = 'particles-system';
  const skidMarks = createSkidMarks();
  group.add(skidMarks.mesh);
  const shockwaves = createShockwavePool(6);
  group.add(shockwaves.group);

  const MAX_PARTICLES = 600;
  const pool: PooledParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    additive: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 1,
    size: 1,
    spin: 0,
    angle: 0,
    color: new THREE.Color(),
    gravity: 0,
    growth: 0,
    bounce: 0,
    floorY: PLATEAU_BASE,
  }));
  let nextIdx = 0;

  const quadGeo = new THREE.PlaneGeometry(1, 1);

  // Layer 1: Alpha-blended turbulent FBM smoke & spray billboards
  const smokeMat = new THREE.MeshBasicMaterial({
    map: getSmokeSpriteTexture(),
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const smokeMesh = new THREE.InstancedMesh(quadGeo, smokeMat, MAX_PARTICLES);
  smokeMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  smokeMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
  smokeMesh.count = 0;
  smokeMesh.frustumCulled = false;

  // Layer 2: Additive incandescent FBM fire, nitro flame & bouncing sparks billboards
  const fireMat = new THREE.MeshBasicMaterial({
    map: getFireSpriteTexture(),
    color: 0xffffff,
    transparent: true,
    opacity: 0.95,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const fireMesh = new THREE.InstancedMesh(quadGeo, fireMat, MAX_PARTICLES);
  fireMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  fireMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
  fireMesh.count = 0;
  fireMesh.frustumCulled = false;
  group.add(smokeMesh, fireMesh);

  const dummy = new THREE.Object3D();
  const colorHolder = new THREE.Color();
  const zAxis = new THREE.Vector3(0, 0, 1);
  const spinQuat = new THREE.Quaternion();
  const pPosScratch = new THREE.Vector3();
  const pBackScratch = new THREE.Vector3();
  const pSideScratch = new THREE.Vector3();

  function spawn(
    x: number, y: number, z: number,
    vx: number, vy: number, vz: number,
    life: number, size: number, hexColor: number,
    additive = false, gravity = 4.0, growth = 0.0, bounce = 0, floorY = PLATEAU_BASE,
  ): void {
    const p = pool[nextIdx]!;
    nextIdx = (nextIdx + 1) % MAX_PARTICLES;
    p.active = true;
    p.additive = additive;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.life = life;
    p.maxLife = life;
    p.size = size;
    p.angle = Math.random() * Math.PI * 2;
    p.spin = (Math.random() - 0.5) * 3.2;
    p.color.setHex(hexColor);
    p.gravity = gravity;
    p.growth = growth;
    p.bounce = bounce;
    p.floorY = floorY;
  }

  return {
    group,
    emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean) {
      const tPos = toThree(pos.x, pos.y, z + 0.35, pPosScratch);
      const tBack = toThree(-Math.cos(heading) * 1.45, -Math.sin(heading) * 1.45, 0, pBackScratch);
      const count = isBoost ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const sp = (Math.random() - 0.5) * 0.45;
        spawn(
          tPos.x + tBack.x + sp, tPos.y + 0.2, tPos.z + tBack.z + sp,
          tBack.x * 2.2 + sp, 0.7 + Math.random() * 0.5, tBack.z * 2.2 + sp,
          isBoost ? 0.28 : 0.26, isBoost ? 1.05 : 0.75,
          isBoost ? 0x38bdf8 : 0x888890, isBoost, 1.2, 0.85,
        );
      }
    },

    emitDamageSmoke(pos: Vec2, z: number, heading: number, severity: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.7, pPosScratch);
      const tBack = toThree(-Math.cos(heading) * 2.3, -Math.sin(heading) * 2.3, 0, pBackScratch);
      const count = severity > 0.65 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const side = (Math.random() - 0.5) * 0.4;
        const tSide = toThree(-Math.sin(heading) * side, Math.cos(heading) * side, 0, pSideScratch);
        const shade = severity > 0.65 ? Math.floor(32 + Math.random() * 35) : Math.floor(110 + Math.random() * 45);
        spawn(
          tPos.x + tBack.x + tSide.x, tPos.y + 0.85, tPos.z + tBack.z + tSide.z,
          tBack.x * 0.7, 2.3 + Math.random() * 1.1, tBack.z * 0.7,
          0.75 + Math.random() * 0.3, 1.25 + severity * 0.7,
          (shade << 16) | (shade << 8) | shade, false, -1.6, 1.15,
        );
      }
    },

    emitExplosion(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.7, pPosScratch);
      const floorY = tPos.y - 0.55;
      // 1. Incandescent fire core clouds (additive FBM fire sprites)
      for (let i = 0; i < 12; i++) {
        const a = Math.random() * Math.PI * 2, s = 2.5 + Math.random() * 6;
        const col = i < 5 ? 0xfff3b0 : 0xff6a1a;
        spawn(
          tPos.x + (Math.random() - 0.5) * 0.5, tPos.y + 0.2 + Math.random() * 0.5, tPos.z + (Math.random() - 0.5) * 0.5,
          Math.cos(a) * s, 2.5 + Math.random() * 5.5, Math.sin(a) * s,
          0.35 + Math.random() * 0.2, 1.9 + Math.random() * 0.9, col, true, 1.5, 0.9,
        );
      }
      // 2. Billowing dark-charcoal FBM smoke plumes
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.3, s = 3.5 + Math.random() * 4.5;
        const sh = Math.floor(24 + Math.random() * 32);
        spawn(
          tPos.x, tPos.y + 0.3 + Math.random() * 0.4, tPos.z,
          Math.cos(a) * s, 1.5 + Math.random() * 2.5, Math.sin(a) * s,
          0.85 + Math.random() * 0.35, 2.0 + Math.random() * 1.0, (sh << 16) | (sh << 8) | sh, false, -1.2, 1.1,
        );
      }
      // 3. Physical bouncing hot spark embers
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2, s = 8 + Math.random() * 10;
        spawn(
          tPos.x, tPos.y + 0.3, tPos.z,
          Math.cos(a) * s, 5 + Math.random() * 8, Math.sin(a) * s,
          0.45 + Math.random() * 0.3, 0.65, 0xffe066, true, 20.0, -0.4, 0.52, floorY,
        );
      }
      shockwaves.emit(tPos.x, floorY, tPos.z);
    },

    emitMuzzleFlash(pos: Vec2, z: number, heading: number) {
      const tPos = toThree(pos.x + Math.cos(heading) * 2.3, pos.y + Math.sin(heading) * 2.3, z + 0.45, pPosScratch);
      const fwd = toThree(Math.cos(heading), Math.sin(heading), 0, pBackScratch);
      spawn(tPos.x, tPos.y, tPos.z, 0, 0, 0, 0.09, 2.4, 0xfff8cc, true, 0, 0.6);
      for (let i = 0; i < 6; i++) {
        const sp = (Math.random() - 0.5) * 0.5, s = 14 + Math.random() * 8;
        spawn(tPos.x, tPos.y, tPos.z, fwd.x * s + sp * 4, 0.4 + sp, fwd.z * s + sp * 4, 0.14, 0.55, 0xffd24d, true, 6.0, -0.3);
      }
    },

    emitSparks(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.4, pPosScratch);
      const floorY = tPos.y - 0.35;
      for (let i = 0; i < 14; i++) {
        const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 7;
        spawn(tPos.x, tPos.y + 0.2, tPos.z, Math.cos(a) * s, 3 + Math.random() * 5, Math.sin(a) * s, 0.3 + Math.random() * 0.2, 0.55, 0xffe066, true, 18.0, -0.35, 0.48, floorY);
      }
    },

    emitSurfaceSpray(pos: Vec2, z: number, heading: number, hexColor: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.18, pPosScratch);
      const tBack = toThree(-Math.cos(heading), -Math.sin(heading), 0, pBackScratch);
      for (let i = 0; i < 2; i++) {
        const sp = (Math.random() - 0.5) * 1.4;
        spawn(tPos.x + tBack.x * 1.2 + sp * 0.4, tPos.y, tPos.z + tBack.z * 1.2 + sp * 0.4, tBack.x * 4 + sp, 1.5 + Math.random() * 1.4, tBack.z * 4 + sp, 0.28, 0.8, hexColor, false, 8.5, 0.55);
      }
    },

    emitSkidMark(pos: Vec2, z: number, heading: number) {
      skidMarks.emit(pos.x, pos.y, z, heading);
    },

    update(dt: number, camera?: THREE.Camera) {
      let sCount = 0;
      let fCount = 0;
      for (let i = 0; i < MAX_PARTICLES; i++) {
        const p = pool[i]!;
        if (!p.active) continue;
        p.life -= dt;
        if (p.life <= 0) {
          p.active = false;
          continue;
        }
        p.pos.addScaledVector(p.vel, dt);
        p.vel.y -= p.gravity * dt;
        if (p.bounce > 0 && p.pos.y < p.floorY && p.vel.y < 0) {
          p.pos.y = p.floorY;
          p.vel.y = -p.vel.y * p.bounce;
          p.vel.x *= 0.8;
          p.vel.z *= 0.8;
        }
        p.angle += p.spin * dt;
        const prog = 1 - p.life / p.maxLife;
        const scale = Math.max(0.08, p.size * (1 + prog * p.growth) * (1 - prog * 0.35));

        dummy.position.copy(p.pos);
        if (camera) dummy.quaternion.copy(camera.quaternion);
        else dummy.quaternion.identity();
        spinQuat.setFromAxisAngle(zAxis, p.angle);
        dummy.quaternion.multiply(spinQuat);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();

        const fade = Math.max(0, 1 - prog * (p.additive ? 0.85 : 0.55));
        colorHolder.copy(p.color).multiplyScalar(fade);

        if (p.additive) {
          fireMesh.setMatrixAt(fCount, dummy.matrix);
          fireMesh.setColorAt(fCount, colorHolder);
          fCount++;
        } else {
          smokeMesh.setMatrixAt(sCount, dummy.matrix);
          smokeMesh.setColorAt(sCount, colorHolder);
          sCount++;
        }
      }
      smokeMesh.count = sCount;
      smokeMesh.instanceMatrix.needsUpdate = true;
      if (smokeMesh.instanceColor) smokeMesh.instanceColor.needsUpdate = true;
      fireMesh.count = fCount;
      fireMesh.instanceMatrix.needsUpdate = true;
      if (fireMesh.instanceColor) fireMesh.instanceColor.needsUpdate = true;
      shockwaves.update(dt);
    },
  };
}
