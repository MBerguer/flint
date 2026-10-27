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
}

export interface ParticlesHandle {
  group: THREE.Group;
  emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean): void;
  emitDamageSmoke(pos: Vec2, z: number, heading: number, severity: number): void;
  emitExplosion(pos: Vec2, z: number): void;
  emitSparks(pos: Vec2, z: number): void;
  update(dt: number): void;
}

export function createParticlesSystem(): ParticlesHandle {
  const group = new THREE.Group();
  group.name = 'particles-system';

  const MAX_PARTICLES = 250;
  const particles: Particle[] = [];

  // Instanced mesh for high-performance batch rendering
  const geom = new THREE.SphereGeometry(0.3, 6, 6);
  const mat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.8,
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
  ): void {
    if (particles.length >= MAX_PARTICLES) particles.shift();
    particles.push({
      pos: new THREE.Vector3(x, y, z),
      vel: new THREE.Vector3(vx, vy, vz),
      life,
      maxLife: life,
      size,
      color: new THREE.Color(hexColor),
    });
  }

  return {
    group,
    emitExhaust(pos: Vec2, z: number, heading: number, isBoost: boolean) {
      const tPos = toThree(pos.x, pos.y, z + 0.3);
      // Emit slightly behind car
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
        );
      }
    },

    emitDamageSmoke(pos: Vec2, z: number, heading: number, severity: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.6);
      const backX = -Math.cos(heading) * 1.5;
      const backY = -Math.sin(heading) * 1.5;
      const tBack = toThree(backX, backY, 0);

      const count = severity > 0.5 ? 4 : 2;
      for (let i = 0; i < count; i++) {
        const spreadX = (Math.random() - 0.5) * 0.8;
        const spreadZ = (Math.random() - 0.5) * 0.8;
        const shade = Math.floor(190 + Math.random() * 50);
        const greyHex = (shade << 16) | (shade << 8) | shade;
        spawn(
          tPos.x + tBack.x + spreadX,
          tPos.y + 0.6 + Math.random() * 0.4,
          tPos.z + tBack.z + spreadZ,
          tBack.x * 0.5 + (Math.random() - 0.5) * 0.4,
          1.8 + Math.random() * 1.2,
          tBack.z * 0.5 + (Math.random() - 0.5) * 0.4,
          0.85 + Math.random() * 0.4,
          1.6 + severity * 1.0,
          greyHex,
        );
      }
    },

    emitExplosion(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.5);
      // Fiery explosion sphere burst
      for (let i = 0; i < 35; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 4 + Math.random() * 8;
        const color = Math.random() > 0.4 ? 0xff4400 : 0xffcc00;
        spawn(
          tPos.x,
          tPos.y + Math.random() * 0.8,
          tPos.z,
          Math.cos(angle) * speed,
          3 + Math.random() * 6,
          Math.sin(angle) * speed,
          0.5 + Math.random() * 0.3,
          0.6,
          color,
        );
      }
    },

    emitSparks(pos: Vec2, z: number) {
      const tPos = toThree(pos.x, pos.y, z + 0.4);
      for (let i = 0; i < 10; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 3 + Math.random() * 5;
        spawn(
          tPos.x,
          tPos.y + 0.2,
          tPos.z,
          Math.cos(angle) * speed,
          2 + Math.random() * 4,
          Math.sin(angle) * speed,
          0.2 + Math.random() * 0.2,
          0.3,
          0xffdd44,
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
        p.vel.y -= 9.8 * dt * 0.5; // gentle gravity
      }

      instMesh.count = particles.length;
      for (let i = 0; i < particles.length; i++) {
        const p = particles[i]!;
        const progress = 1 - p.life / p.maxLife;
        const scale = p.size * (1 - progress * 0.5);

        dummy.position.copy(p.pos);
        dummy.scale.set(scale, scale, scale);
        dummy.updateMatrix();

        instMesh.setMatrixAt(i, dummy.matrix);
        colorHolder.copy(p.color).multiplyScalar(1 - progress * 0.3);
        instMesh.setColorAt(i, colorHolder);
      }

      instMesh.instanceMatrix.needsUpdate = true;
      if (instMesh.instanceColor) instMesh.instanceColor.needsUpdate = true;
    },
  };
}
