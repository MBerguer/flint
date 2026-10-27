import * as THREE from 'three';
import { toThree } from './coords';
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
  update(dt: number): void;
}

export function createParticlesSystem(): ParticlesHandle {
  const group = new THREE.Group();
  group.name = 'particles-system';

  const MAX_PARTICLES = 600;
  const particles: Particle[] = [];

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
  ): void {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(vx, vy, vz),
      life,
      maxLife: life,
      size,
      color: new THREE.Color(hexColor),
      gravity,
      growth,
    });
  }

  return {
    group,
    emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean) {
      const tPos = toThree(pos.x, pos.y, z + 0.3);
      const backX = -Math.cos(heading) * 1.4;
      const backY = -Math.sin(heading) * 1.4;
      const tBack = toThree(backX, backY, 0);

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
      const tPos = toThree(pos.x, pos.y, z + 0.6);
      const backX = -Math.cos(heading) * 1.5;
      const backY = -Math.sin(heading) * 1.5;
      const tBack = toThree(backX, backY, 0);

      // Billow heavily when near death (severity > 0.65, armor <= 100)
      const count = severity > 0.65 ? 6 : severity > 0.35 ? 3 : 1;
      for (let i = 0; i < count; i++) {
        const spreadX = (Math.random() - 0.5) * (severity > 0.65 ? 1.2 : 0.8);
        const spreadZ = (Math.random() - 0.5) * (severity > 0.65 ? 1.2 : 0.8);
        const baseShade = severity > 0.65
          ? Math.floor(40 + Math.random() * 80)
          : Math.floor(140 + Math.random() * 90);
        const greyHex = (baseShade << 16) | (baseShade << 8) | baseShade;
        spawn(
          tPos.x + tBack.x + spreadX,
          tPos.y + 0.5 + Math.random() * 0.4,
          tPos.z + tBack.z + spreadZ,
          tBack.x * 0.4 + (Math.random() - 0.5) * 0.5,
          1.8 + Math.random() * 1.8,
          tBack.z * 0.4 + (Math.random() - 0.5) * 0.5,
          0.85 + Math.random() * 0.5,
          severity > 0.65 ? 2.5 + Math.random() * 1.2 : 1.3 + severity * 0.9,
          greyHex,
          -1.0, // slight upward float
          severity > 0.65 ? 1.6 : 0.8, // smoke expands as it billows
        );
      }
    },

    emitExplosion(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.6);

      // 1. Fireball core: incandescent white-hot plasma expanding fast
      const coreColors = [0xffffff, 0xffea00, 0xff7700, 0xff2200];
      for (let i = 0; i < 28; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 8;
        const color = coreColors[Math.floor(Math.random() * coreColors.length)]!;
        spawn(
          tPos.x + (Math.random() - 0.5) * 0.5,
          tPos.y + Math.random() * 0.6,
          tPos.z + (Math.random() - 0.5) * 0.5,
          Math.cos(angle) * speed,
          3 + Math.random() * 7,
          Math.sin(angle) * speed,
          0.35 + Math.random() * 0.25,
          1.8 + Math.random() * 0.8,
          color,
          3.0,
          0.8,
        );
      }

      // 2. Expanding smoke ring: dark shockwave soot radiating horizontally
      for (let i = 0; i < 24; i++) {
        const angle = (i / 24) * Math.PI * 2 + (Math.random() - 0.5) * 0.2;
        const speed = 7 + Math.random() * 5;
        const shade = Math.floor(25 + Math.random() * 40);
        const smokeHex = (shade << 16) | (shade << 8) | shade;
        spawn(
          tPos.x,
          tPos.y + 0.2 + Math.random() * 0.4,
          tPos.z,
          Math.cos(angle) * speed,
          0.4 + Math.random() * 1.0,
          Math.sin(angle) * speed,
          0.9 + Math.random() * 0.4,
          2.6 + Math.random() * 1.2,
          smokeHex,
          0.0,
          2.0, // smoke ring expands substantially
        );
      }

      // 3. High-velocity tumbling debris chunks (metallic shrapnel tumbling away)
      const debrisColors = [0x111111, 0x3a3a3a, 0x6e4720, 0xd49b28];
      for (let i = 0; i < 18; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 6 + Math.random() * 9;
        const color = debrisColors[Math.floor(Math.random() * debrisColors.length)]!;
        spawn(
          tPos.x,
          tPos.y + 0.4,
          tPos.z,
          Math.cos(angle) * speed,
          8 + Math.random() * 9,
          Math.sin(angle) * speed,
          0.7 + Math.random() * 0.35,
          0.7 + Math.random() * 0.4,
          color,
          22.0, // heavy gravity causes tumble arc
          -0.2,
        );
      }

      // 4. Bright sparks shower
      for (let i = 0; i < 24; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 9 + Math.random() * 9;
        spawn(
          tPos.x,
          tPos.y + 0.3,
          tPos.z,
          Math.cos(angle) * speed,
          4 + Math.random() * 8,
          Math.sin(angle) * speed,
          0.25 + Math.random() * 0.2,
          0.4,
          0xffe544,
          15.0,
          -0.5,
        );
      }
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
      const tPos = toThree(pos.x, pos.y, z + 0.4);
      for (let i = 0; i < 12; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 6;
        spawn(
          tPos.x,
          tPos.y + 0.2,
          tPos.z,
          Math.cos(angle) * speed,
          3 + Math.random() * 5,
          Math.sin(angle) * speed,
          0.22 + Math.random() * 0.18,
          0.35,
          0xffdd44,
          14.0,
          -0.4,
        );
      }
    },

    update(dt: number) {
      for (let i = particles.length - 1; i >= 0; i--) {
        const p = particles[i]!;
        p.life -= dt;
        if (p.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        p.pos.addScaledVector(p.vel, dt);
        p.vel.y -= p.gravity * dt;
      }

      instMesh.count = particles.length;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        const progress = 1 - p.life / p.maxLife;
        const scaleMod = p.growth >= 0 ? 1 + progress * p.growth : Math.max(0.1, 1 + progress * p.growth);
        const scale = p.size * scaleMod * (1 - progress * 0.35);

        dummy.position.copy(p.pos);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();

        instMesh.setMatrixAt(i, dummy.matrix);
        colorHolder.copy(p.color).multiplyScalar(Math.max(0, 1 - progress * 0.3));
        instMesh.setColorAt(i, colorHolder);
      }

      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    },
  };
}
