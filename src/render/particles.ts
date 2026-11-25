import * as THREE from 'three';
import { toThree } from './coords';
import { createSkidMarks } from './skidMarks';
import { createShockwavePool } from './shockwaves';
import { PLATEAU_BASE } from '../data/tuning';
import type { Vec2 } from '../sim/types';

export interface Particle {
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  maxLife: number;
  size: number;
  color: THREE.Color;
  gravity: number;
  growth: number;
}

export interface ParticlesHandle {
  group: THREE.Group;
  emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean): void;
  emitDamageSmoke(pos: Vec2, z: number, heading: number, severity: number): void;
  emitExplosion(pos: Vec2, z: number): void;
  emitMuzzleFlash(pos: Vec2, z: number, heading: number): void;
  emitSparks(pos: Vec2, z: number): void;
  emitSurfaceSpray(pos: Vec2, z: number, heading: number, hexColor: number): void;
  emitSkidMark(pos: Vec2, z: number, heading: number): void;
  update(dt: number): void;
}

export function createParticlesSystem(): ParticlesHandle {
  const group = new THREE.Group();
  group.name = 'particles-system';
  const skidMarks = createSkidMarks();
  group.add(skidMarks.mesh);

  const MAX_PARTICLES = 1400;
  interface PooledParticle {
    active: boolean;
    pos: THREE.Vector3;
    vel: THREE.Vector3;
    life: number;
    maxLife: number;
    size: number;
    color: THREE.Color;
    gravity: number;
    growth: number;
    bounce: number;
    floorY: number;
  }
  const pool: PooledParticle[] = Array.from({ length: MAX_PARTICLES }, () => ({
    active: false,
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    life: 0,
    maxLife: 0,
    size: 0,
    color: new THREE.Color(),
    gravity: 0,
    growth: 0,
    bounce: 0,
    floorY: PLATEAU_BASE,
  }));
  let nextIdx = 0;

  const shockwaves = createShockwavePool(6);
  group.add(shockwaves.group);

  const geom = new THREE.SphereGeometry(0.3, 6, 6);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.85,
  });

  const instMesh = new THREE.InstancedMesh(geom, mat, MAX_PARTICLES);
  instMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  instMesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAX_PARTICLES * 3), 3);
  instMesh.count = 0;
  instMesh.frustumCulled = false;
  group.add(instMesh);

  const dummy = new THREE.Object3D();
  const colorHolder = new THREE.Color();
  const pPosScratch = new THREE.Vector3();
  const pBackScratch = new THREE.Vector3();
  const pSideScratch = new THREE.Vector3();

  function spawn(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number,
    hexColor: number,
    gravity = 5.0,
    growth = 0.0,
    bounce = 0,
    floorY = PLATEAU_BASE,
  ): void {
    const p = pool[nextIdx]!;
    nextIdx = (nextIdx + 1) % MAX_PARTICLES;
    p.active = true;
    p.pos.set(x, y, z);
    p.vel.set(vx, vy, vz);
    p.life = life;
    p.maxLife = life;
    p.size = size;
    p.color.set(hexColor);
    p.gravity = gravity;
    p.growth = growth;
    p.bounce = bounce;
    p.floorY = floorY;
  }

  return {
    group,
    emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean) {
      const tPos = toThree(pos.x, pos.y, z + 0.3, pPosScratch);
      const backX = -Math.cos(heading) * 1.4;
      const backY = -Math.sin(heading) * 1.4;
      const tBack = toThree(backX, backY, 0, pBackScratch);

      const color = isBoost ? 0x00e5ff : 0xaaaaaa;
      const count = isBoost ? 4 : 2;

      for (let i = 0; i < count; i++) {
        const spread = (Math.random() - 0.5) * 0.4;
        spawn(
          tPos.x + tBack.x + spread,
          tPos.y + 0.2 + (Math.random() - 0.5) * 0.2,
          tPos.z + tBack.z + spread,
          tBack.x * 2 + (Math.random() - 0.5) * 0.5,
          0.8 + Math.random() * 0.5,
          tBack.z * 2 + (Math.random() - 0.5) * 0.5,
          isBoost ? 0.35 : 0.25,
          isBoost ? 0.45 : 0.3,
          color,
          3.0,
          0.2,
        );
      }
    },

    emitDamageSmoke(pos: Vec2, z: number, heading: number, severity: number) {
      // Offset behind the car so it doesn't obscure the car body or front hood
      const backDist = 2.4;
      const backX = -Math.cos(heading) * backDist;
      const backY = -Math.sin(heading) * backDist;
      const tPos = toThree(pos.x, pos.y, z + 0.6, pPosScratch);
      const tBack = toThree(backX, backY, 0, pBackScratch);

      // Thinned out: 1-2 particles per frame, rising upward and away from the car
      const count = severity > 0.65 ? 2 : 1;
      for (let i = 0; i < count; i++) {
        const spreadSide = (Math.random() - 0.5) * 0.4;
        const sideX = -Math.sin(heading) * spreadSide;
        const sideY = Math.cos(heading) * spreadSide;
        const tSide = toThree(sideX, sideY, 0, pSideScratch);

        const baseShade = severity > 0.65
          ? Math.floor(45 + Math.random() * 45) // dark grey
          : Math.floor(120 + Math.random() * 50); // mid grey
        const greyHex = (baseShade << 16) | (baseShade << 8) | baseShade;

        spawn(
          tPos.x + tBack.x + tSide.x,
          tPos.y + 0.9 + Math.random() * 0.3, // stays above car roof
          tPos.z + tBack.z + tSide.z,
          tBack.x * 0.8 + (Math.random() - 0.5) * 0.3, // drifts further back
          2.2 + Math.random() * 1.2, // rises upward
          tBack.z * 0.8 + (Math.random() - 0.5) * 0.3,
          0.7 + Math.random() * 0.3,
          0.55 + severity * 0.35, // starts compact behind car
          greyHex,
          -1.5, // gentle buoyant rise
          0.7, // gently thins out and expands as it rises away
        );
      }
    },

    emitExplosion(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.6);
      const floorY = tPos.y - 0.55;
      const coreColors = [0xffffff, 0xfff6c0, 0xffea70];
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2, s = 4 + Math.random() * 6;
        const col = coreColors[Math.floor(Math.random() * coreColors.length)]!;
        spawn(tPos.x + (Math.random() - 0.5) * 0.3, tPos.y + Math.random() * 0.4, tPos.z + (Math.random() - 0.5) * 0.3, Math.cos(a) * s, 2 + Math.random() * 5, Math.sin(a) * s, 0.22 + Math.random() * 0.15, 1.1 + Math.random() * 0.5, col, 2.0, 0.4);
      }
      const flameColors = [0xff3b00, 0xff5500, 0xff7700];
      for (let i = 0; i < 22; i++) {
        const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * 6;
        const col = flameColors[Math.floor(Math.random() * flameColors.length)]!;
        spawn(tPos.x + (Math.random() - 0.5) * 0.4, tPos.y + 0.2 + Math.random() * 0.5, tPos.z + (Math.random() - 0.5) * 0.4, Math.cos(a) * s, 2 + Math.random() * 5, Math.sin(a) * s, 0.4 + Math.random() * 0.25, 1.6 + Math.random() * 0.7, col, 1.0, 1.1);
      }
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2 + (Math.random() - 0.5) * 0.3, s = 5 + Math.random() * 5;
        const sh = Math.floor(20 + Math.random() * 35);
        spawn(tPos.x, tPos.y + 0.2 + Math.random() * 0.4, tPos.z, Math.cos(a) * s, 0.5 + Math.random() * 1.2, Math.sin(a) * s, 0.85 + Math.random() * 0.4, 2.0 + Math.random() * 1.0, (sh << 16) | (sh << 8) | sh, -0.5, 1.8);
      }
      const debrisColors = [0x111111, 0x3a3a3a, 0x6e4720, 0xd49b28];
      for (let i = 0; i < 18; i++) {
        const a = Math.random() * Math.PI * 2, s = 6 + Math.random() * 9;
        const col = debrisColors[Math.floor(Math.random() * debrisColors.length)]!;
        spawn(tPos.x, tPos.y + 0.4, tPos.z, Math.cos(a) * s, 8 + Math.random() * 9, Math.sin(a) * s, 0.7 + Math.random() * 0.35, 0.7 + Math.random() * 0.4, col, 22.0, -0.2, 0.35, floorY);
      }
      for (let i = 0; i < 24; i++) {
        const a = Math.random() * Math.PI * 2, s = 9 + Math.random() * 9;
        spawn(tPos.x, tPos.y + 0.3, tPos.z, Math.cos(a) * s, 4 + Math.random() * 8, Math.sin(a) * s, 0.35 + Math.random() * 0.25, 0.4, 0xffe544, 18.0, -0.4, 0.48, floorY);
      }
      shockwaves.emit(tPos.x, floorY, tPos.z);
    },

    emitMuzzleFlash(pos: Vec2, z: number, heading: number) {
      const frontX = pos.x + Math.cos(heading) * 2.3;
      const frontY = pos.y + Math.sin(heading) * 2.3;
      const tPos = toThree(frontX, frontY, z + 0.45);
      const fwd = toThree(Math.cos(heading), Math.sin(heading), 0);

      // Core brilliant flash at weapon barrel
      spawn(tPos.x, tPos.y, tPos.z, 0, 0, 0, 0.08, 1.8, 0xffffff, 0, 0.5);
      spawn(tPos.x, tPos.y, tPos.z, 0, 0, 0, 0.1, 1.3, 0xffea33, 0, 0.2);

      // High-energy forward spark cone
      for (let i = 0; i < 8; i++) {
        const spread = (Math.random() - 0.5) * 0.4;
        const speed = 15 + Math.random() * 9;
        spawn(
          tPos.x + spread * 0.2,
          tPos.y + (Math.random() - 0.5) * 0.1,
          tPos.z + spread * 0.2,
          fwd.x * speed + spread * 4,
          0.5 + (Math.random() - 0.5) * 0.8,
          fwd.z * speed + spread * 4,
          0.12 + Math.random() * 0.06,
          0.35,
          0xffea44,
          5.0,
          -0.3,
        );
      }
    },

    emitSparks(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.4, pPosScratch);
      const floorY = tPos.y - 0.35;
      for (let i = 0; i < 14; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 6;
        spawn(
          tPos.x,
          tPos.y + 0.2,
          tPos.z,
          Math.cos(angle) * speed,
          3 + Math.random() * 5,
          Math.sin(angle) * speed,
          0.26 + Math.random() * 0.2,
          0.35,
          0xffdd44,
          16.0,
          -0.4,
          0.45,
          floorY,
        );
      }
    },

    emitSurfaceSpray(pos: Vec2, z: number, heading: number, hexColor: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.18, pPosScratch);
      const bx = -Math.cos(heading);
      const by = -Math.sin(heading);
      const tBack = toThree(bx, by, 0, pBackScratch);
      for (let i = 0; i < 2; i++) {
        const spread = (Math.random() - 0.5) * 1.4;
        spawn(
          tPos.x + tBack.x * 1.2 + spread * 0.4,
          tPos.y,
          tPos.z + tBack.z * 1.2 + spread * 0.4,
          tBack.x * (3 + Math.random() * 2) + spread,
          1.4 + Math.random() * 1.6,
          tBack.z * (3 + Math.random() * 2) + spread,
          0.24 + Math.random() * 0.14,
          0.32,
          hexColor,
          9.5,
          0.4,
        );
      }
    },

    emitSkidMark(pos: Vec2, z: number, heading: number) {
      skidMarks.emit(pos.x, pos.y, z, heading);
    },

    update(dt: number) {
      let count = 0;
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

        const progress = 1 - p.life / p.maxLife;
        const scaleMod = p.growth >= 0 ? 1 + progress * p.growth : Math.max(0.1, 1 + progress * p.growth);
        const scale = p.size * scaleMod * (1 - progress * 0.35);

        dummy.position.copy(p.pos);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();

        instMesh.setMatrixAt(count, dummy.matrix);
        colorHolder.copy(p.color).multiplyScalar(Math.max(0, 1 - progress * 0.3));
        instMesh.setColorAt(count, colorHolder);
        count++;
      }

      instMesh.count = count;
      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
      shockwaves.update(dt);
    },
  };
}
