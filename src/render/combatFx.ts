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

  const projectileGeo = new THREE.SphereGeometry(0.35, 8, 8);
  const projectileMat = new THREE.MeshBasicMaterial({ color: 0xffaa00 });

  const mineGeo = new THREE.CylinderGeometry(0.6, 0.7, 0.25, 12);
  const mineMat = new THREE.MeshStandardMaterial({ color: 0x333333, roughness: 0.6, metalness: 0.8 });
  const mineLightMat = new THREE.MeshBasicMaterial({ color: 0xff0000 });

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

  const explosionGeo = new THREE.SphereGeometry(2.5, 12, 12);
  const explosionMat = new THREE.MeshBasicMaterial({
    color: 0xff4500,
    transparent: true,
    opacity: 0.85,
  });

  // Dynamic mesh pools
  const projMeshes: THREE.Mesh[] = [];
  const mineMeshes: THREE.Group[] = [];
  const pickupMeshes: THREE.Mesh[] = [];
  const explosionMeshes: THREE.Mesh[] = [];

  let animTime = 0;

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

      // 2. Mines
      while (mineMeshes.length < combat.mines.length) {
        const g = new THREE.Group();
        const base = new THREE.Mesh(mineGeo, mineMat);
        base.position.y = 0.12;
        g.add(base);

        const core = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), mineLightMat);
        core.position.y = 0.3;
        g.add(core);

        group.add(g);
        mineMeshes.push(g);
      }
      for (let i = 0; i < mineMeshes.length; i++) {
        const m = mineMeshes[i]!;
        if (i < combat.mines.length) {
          const mine = combat.mines[i]!;
          m.visible = true;
          m.position.copy(toThree(mine.pos.x, mine.pos.y, mine.z));
        } else {
          m.visible = false;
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

      // 4. Explosions
      while (explosionMeshes.length < combat.explosions.length) {
        const m = new THREE.Mesh(explosionGeo, explosionMat.clone());
        group.add(m);
        explosionMeshes.push(m);
      }
      for (let i = 0; i < explosionMeshes.length; i++) {
        const m = explosionMeshes[i]!;
        if (i < combat.explosions.length) {
          const exp = combat.explosions[i]!;
          m.visible = true;
          m.position.copy(toThree(exp.pos.x, exp.pos.y, exp.z + 1.0));
          const scale = 1.0 + (1.0 - exp.time) * 1.5;
          m.scale.setScalar(scale);
          (m.material as THREE.MeshBasicMaterial).opacity = exp.time;
        } else {
          m.visible = false;
        }
      }
    },
  };
}
