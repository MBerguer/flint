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

  // Explosions: fireball core + expanding shockwave ring
  const explosionCoreGeo = new THREE.SphereGeometry(2.4, 16, 16);
  const explosionRingGeo = new THREE.RingGeometry(1.0, 1.8, 24);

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
    const coreMat = new THREE.MeshBasicMaterial({
      color: 0xffea00,
      transparent: true,
      opacity: 0.45,
      blending: THREE.AdditiveBlending,
    });
    const core = new THREE.Mesh(explosionCoreGeo, coreMat);
    core.name = 'core';
    g.add(core);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0xff8800,
      transparent: true,
      opacity: 0.75,
      side: THREE.DoubleSide,
    });
    const ring = new THREE.Mesh(explosionRingGeo, ringMat);
    ring.name = 'ring';
    ring.rotation.x = -Math.PI / 2;
    g.add(ring);

    return g;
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
        const p = combat.pickups[i]!;
        m.visible = p.active;
        if (p.active) {
          m.position.copy(toThree(p.pos.x, p.pos.y, p.z + Math.sin(animTime * 3 + i) * 0.2));
          m.rotation.y += 2.0 * dt;
        }
      }

      // 4. Explosions (multi-part fireball core + horizontal expanding shockwave ring)
      while (explosionGroups.length < combat.explosions.length) {
        const g = createExplosionMesh();
        group.add(g);
        explosionGroups.push(g);
      }
      for (let i = 0; i < explosionGroups.length; i++) {
        const g = explosionGroups[i]!;
        if (i < combat.explosions.length) {
          const exp = combat.explosions[i]!;
          g.visible = true;
          const tPos = toThree(exp.pos.x, exp.pos.y, exp.z);
          g.position.set(tPos.x, tPos.y + 0.8, tPos.z);

          const core = g.getObjectByName('core') as THREE.Mesh;
          const ring = g.getObjectByName('ring') as THREE.Mesh;

          const progress = 1.0 - exp.time; // 0 (start) to 1 (end)
          if (core) {
            const coreScale = 0.8 + progress * 2.5;
            core.scale.setScalar(coreScale);
            (core.material as THREE.MeshBasicMaterial).opacity = Math.max(0, exp.time * 0.5);
          }
          if (ring) {
            const ringScale = 0.6 + progress * 4.8;
            ring.scale.setScalar(ringScale);
            (ring.material as THREE.MeshBasicMaterial).opacity = Math.max(0, exp.time * 0.7);
          }
        } else {
          g.visible = false;
        }
      }
    },
  };
}
