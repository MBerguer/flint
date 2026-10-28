import * as THREE from 'three';
import type { CombatState } from '../sim/combat';
import { toThree } from './coords';

export interface CombatFxHandle {
  group: THREE.Group;
  update(combat: CombatState, dt: number): void;
}

export function buildCombatFx(): CombatFxHandle {
  const group = new THREE.Group();
  group.name = 'combat-fx';

  // Projectile meshes
  const projectileGeo = new THREE.SphereGeometry(0.38, 8, 8);
  const projectileMat = new THREE.MeshBasicMaterial({ color: 0xffea00 });

  // Spiked floating disk mine parts
  const mineBaseGeo = new THREE.CylinderGeometry(0.85, 0.95, 0.22, 16);
  const mineBaseMat = new THREE.MeshStandardMaterial({ color: 0x242428, roughness: 0.35, metalness: 0.85 });
  const mineRimGeo = new THREE.CylinderGeometry(0.65, 0.78, 0.08, 16);
  const mineRimMat = new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.5, metalness: 0.3 });
  const spikeGeo = new THREE.ConeGeometry(0.16, 0.44, 5);
  const spikeMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.3, metalness: 0.9 });
  const mineLightMat = new THREE.MeshStandardMaterial({
    color: 0xff1111,
    emissive: 0xff0000,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  // Pickups
  const moneyGeo = new THREE.BoxGeometry(0.8, 0.35, 1.4);
  const moneyMat = new THREE.MeshStandardMaterial({
    color: 0xffd700,
    emissive: 0xffa500,
    emissiveIntensity: 0.5,
    metalness: 0.9,
    roughness: 0.2,
  });

  const armorGeo = new THREE.BoxGeometry(1.0, 1.0, 1.0);
  const armorMat = new THREE.MeshStandardMaterial({
    color: 0x00e676,
    emissive: 0x00c853,
    emissiveIntensity: 0.4,
    roughness: 0.3,
  });

  // Explosions: layered fireball (core, flame, dark smoke) + shockwave ring + light flash
  const explosionCoreGeo = new THREE.SphereGeometry(0.7, 12, 12);
  const explosionFlameGeo = new THREE.SphereGeometry(1.1, 12, 12);
  const explosionSmokeGeo = new THREE.SphereGeometry(1.4, 12, 12);
  const explosionRingGeo = new THREE.RingGeometry(0.8, 1.5, 24);

  // Dynamic mesh pools
  const projMeshes: THREE.Mesh[] = [];
  const mineMeshes: THREE.Group[] = [];
  const pickupMeshes: THREE.Mesh[] = [];
  const explosionGroups: THREE.Group[] = [];

  let animTime = 0;

  function createMineMesh(): THREE.Group {
    const g = new THREE.Group();
    // Central metallic floating disk
    const base = new THREE.Mesh(mineBaseGeo, mineBaseMat);
    base.position.y = 0.11;
    g.add(base);

    // Warning hazard ring on top
    const rim = new THREE.Mesh(mineRimGeo, mineRimMat);
    rim.position.y = 0.23;
    g.add(rim);

    // 6 radial perimeter spikes pointing outward
    for (let k = 0; k < 6; k++) {
      const angle = (k / 6) * Math.PI * 2;
      const spike = new THREE.Mesh(spikeGeo, spikeMat);
      spike.position.set(Math.cos(angle) * 0.92, 0.11, Math.sin(angle) * 0.92);
      spike.rotation.z = -Math.PI / 2;
      spike.rotation.y = -angle;
      g.add(spike);
    }

    // Top flashing strobe LED beacon
    const beacon = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 8), mineLightMat);
    beacon.position.y = 0.32;
    g.add(beacon);

    return g;
  }

  function createExplosionMesh(): THREE.Group {
    const g = new THREE.Group();

    // 1. Incandescent white-hot core
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.95,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const core = new THREE.Mesh(explosionCoreGeo, coreMat);
    core.name = 'core';
    core.renderOrder = 8;
    g.add(core);

    // 2. Fiery orange/red flame layer
    const flameMat = new THREE.MeshBasicMaterial({
      color: 0xff4800,
      transparent: true,
      opacity: 0.88,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const flame = new THREE.Mesh(explosionFlameGeo, flameMat);
    flame.name = 'flame';
    flame.renderOrder = 7;
    g.add(flame);

    // 3. Dark soot / charcoal billowing smoke rim
    const smokeMat = new THREE.MeshBasicMaterial({
      color: 0x18181c,
      transparent: true,
      opacity: 0.75,
      depthWrite: false,
    });
    const smoke = new THREE.Mesh(explosionSmokeGeo, smokeMat);
    smoke.name = 'smoke';
    smoke.renderOrder = 6;
    g.add(smoke);

    // 4. Expanding ground shockwave ring
    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff9900,
      transparent: true,
      opacity: 0.7,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const ring = new THREE.Mesh(explosionRingGeo, ringMat);
    ring.name = 'ring';
    ring.rotation.x = -Math.PI / 2;
    ring.renderOrder = 5;
    g.add(ring);

    return g;
  }

  // Pre-allocate pools to prevent allocation and shader recompilation spikes mid-race
  const MAX_PROJECTILES = 16;
  const MAX_MINES = 12;
  const MAX_PICKUPS = 8;
  const MAX_EXPLOSIONS = 6;

  for (let k = 0; k < MAX_PROJECTILES; k++) {
    const m = new THREE.Mesh(projectileGeo, projectileMat);
    m.visible = false;
    group.add(m);
    projMeshes.push(m);
  }

  for (let k = 0; k < MAX_MINES; k++) {
    const g = createMineMesh();
    g.visible = false;
    group.add(g);
    mineMeshes.push(g);
  }

  for (let k = 0; k < MAX_PICKUPS; k++) {
    const isMoney = k % 2 === 0;
    const m = new THREE.Mesh(isMoney ? moneyGeo : armorGeo, isMoney ? moneyMat : armorMat);
    m.visible = false;
    group.add(m);
    pickupMeshes.push(m);
  }

  for (let k = 0; k < MAX_EXPLOSIONS; k++) {
    const g = createExplosionMesh();
    g.visible = false;
    group.add(g);
    explosionGroups.push(g);
  }

  // Explosion point lights are kept continuously visible with intensity=0 so Three.js
  // light counts stay invariant across frames and renderer.compile() prepares shaders for them.
  const explosionLights: THREE.PointLight[] = [];
  for (let k = 0; k < MAX_EXPLOSIONS; k++) {
    const light = new THREE.PointLight(0xffaa44, 0, 24, 2);
    light.visible = true;
    group.add(light);
    explosionLights.push(light);
  }

  return {
    group,
    update(combat: CombatState, dt: number) {
      animTime += dt;

      // 1. Projectiles
      while (projMeshes.length < combat.projectiles.length) {
        const m = new THREE.Mesh(projectileGeo, projectileMat);
        group.add(m);
        projMeshes.push(m);
      }
      for (let i = 0; i < projMeshes.length; i++) {
        const m = projMeshes[i]!;
        if (i < combat.projectiles.length) {
          const p = combat.projectiles[i]!;
          m.visible = true;
          m.position.copy(toThree(p.pos.x, p.pos.y, p.z));
        } else {
          m.visible = false;
        }
      }

      // 2. Mines (spiked floating disks with pulsing red LED beacon)
      const strobe = 1.0 + 1.2 * Math.sin(animTime * 14);
      mineLightMat.emissiveIntensity = Math.max(0.6, strobe);

      while (mineMeshes.length < combat.mines.length) {
        const g = createMineMesh();
        group.add(g);
        mineMeshes.push(g);
      }
      for (let i = 0; i < mineMeshes.length; i++) {
        const g = mineMeshes[i]!;
        if (i < combat.mines.length) {
          const mine = combat.mines[i]!;
          g.visible = true;
          const tPos = toThree(mine.pos.x, mine.pos.y, mine.z);
          // Floating bobbing motion & slow rotation
          g.position.set(tPos.x, tPos.y + 0.28 + Math.sin(animTime * 5 + i * 1.5) * 0.08, tPos.z);
          g.rotation.y += 1.8 * dt;
        } else {
          g.visible = false;
        }
      }

      // 3. Pickups
      while (pickupMeshes.length < combat.pickups.length) {
        const p = combat.pickups[pickupMeshes.length]!;
        const m = new THREE.Mesh(p.kind === 'money' ? moneyGeo : armorGeo, p.kind === 'money' ? moneyMat : armorMat);
        group.add(m);
        pickupMeshes.push(m);
      }
      for (let i = 0; i < pickupMeshes.length; i++) {
        const m = pickupMeshes[i]!;
        const p = combat.pickups[i];
        if (p && p.active) {
          m.visible = true;
          m.position.copy(toThree(p.pos.x, p.pos.y, p.z + Math.sin(animTime * 3 + i) * 0.2));
          m.rotation.y += 2.0 * dt;
        } else {
          m.visible = false;
        }
      }

      // 4. Explosions (multi-part fireball core + horizontal expanding shockwave ring)
      while (explosionGroups.length < combat.explosions.length) {
        const g = createExplosionMesh();
        group.add(g);
        explosionGroups.push(g);
        const l = new THREE.PointLight(0xffaa44, 0, 24, 2);
        group.add(l);
        explosionLights.push(l);
      }
      for (let i = 0; i < explosionGroups.length; i++) {
        const g = explosionGroups[i]!;
        const light = explosionLights[i]!;
        if (i < combat.explosions.length) {
          const exp = combat.explosions[i]!;
          g.visible = true;
          const tPos = toThree(exp.pos.x, exp.pos.y, exp.z);
          g.position.set(tPos.x, tPos.y + 0.8, tPos.z);
          light.position.set(tPos.x, tPos.y + 0.8, tPos.z);

          const core = g.getObjectByName('core') as THREE.Mesh;
          const flame = g.getObjectByName('flame') as THREE.Mesh;
          const smoke = g.getObjectByName('smoke') as THREE.Mesh;
          const ring = g.getObjectByName('ring') as THREE.Mesh;

          const progress = 1.0 - exp.time; // 0 (start) to 1 (end)

          if (core) {
            const coreScale = 0.7 + progress * 1.0;
            core.scale.setScalar(coreScale);
            const coreMat = core.material as THREE.MeshBasicMaterial;
            coreMat.opacity = Math.max(0, (1 - progress / 0.45) * 0.95);
          }

          if (flame) {
            const flameScale = 0.8 + progress * 1.2;
            flame.scale.setScalar(flameScale);
            flame.position.y = progress * 0.8;
            const flameMat = flame.material as THREE.MeshBasicMaterial;
            flameMat.opacity = Math.max(0, (1 - progress / 0.7) * 0.9);
          }

          if (smoke) {
            const smokeScale = 0.9 + progress * 1.4;
            smoke.scale.setScalar(smokeScale);
            smoke.position.y = progress * 1.8;
            const smokeMat = smoke.material as THREE.MeshBasicMaterial;
            const fadeIn = Math.min(1.0, progress * 4.0);
            smokeMat.opacity = fadeIn * Math.max(0, exp.time * 0.7);
          }

          if (ring) {
            const ringScale = 0.6 + progress * 2.2;
            ring.scale.setScalar(ringScale);
            const ringMat = ring.material as THREE.MeshBasicMaterial;
            ringMat.opacity = Math.max(0, exp.time * 0.65);
          }

          light.intensity = progress < 0.22 ? 8.0 * (1 - progress / 0.22) : 0;
        } else {
          g.visible = false;
          light.intensity = 0;
        }
      }
    },
  };
}
