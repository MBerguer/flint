import * as THREE from 'three';
import type { CarMeshHandle } from './carMesh';
import { buildMonsterTruck } from './monsterTruck';

export type CarModelType = 'dirtDevil' | 'marauder' | 'airBlade' | 'battleTrak' | 'havac';

export const CAR_MODEL_NAMES: CarModelType[] = ['dirtDevil', 'marauder', 'airBlade', 'battleTrak', 'havac'];

const TIRE_MAT = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.95 });
const CABIN_MAT = new THREE.MeshStandardMaterial({ color: 0x222a35, roughness: 0.3, metalness: 0.8 });
const CHROME_MAT = new THREE.MeshStandardMaterial({ color: 0xcccccc, roughness: 0.2, metalness: 0.9 });
const GLOW_MAT = new THREE.MeshStandardMaterial({
  color: 0x00f0ff,
  emissive: 0x00c4ff,
  emissiveIntensity: 1.5,
  roughness: 0.2,
});

/** 1. Dirt Devil: monster-truck buggy with an open cockpit and a chrome roll cage (see monsterTruck.ts). */
export function buildDirtDevil(color: number): CarMeshHandle {
  return buildMonsterTruck(color, 'dirtDevil');
}

/** 2. Marauder: monster-truck muscle pickup with a closed cab and hood scoop (see monsterTruck.ts). */
export function buildMarauder(color: number): CarMeshHandle {
  return buildMonsterTruck(color, 'marauder');
}

/** 3. Air Blade: low aerodynamic wedge supercar with sharp nose and twin rear fins. */
export function buildAirBlade(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-air-blade';
  const paintMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.7 });

  // Low wedge base
  const base = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.45, 1.85), paintMat);
  base.position.y = 0.38;
  base.castShadow = true;
  group.add(base);

  // Sharp front nose slope
  const nose = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.25, 1.6), paintMat);
  nose.position.set(1.4, 0.32, 0);
  nose.rotation.z = -0.15;
  group.add(nose);

  // Jet fighter style cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.75, 16, 12), CABIN_MAT);
  canopy.scale.set(1.7, 0.6, 0.85);
  canopy.position.set(-0.1, 0.68, 0);
  group.add(canopy);

  // Twin rear aerodynamic fins
  const finGeo = new THREE.BoxGeometry(0.9, 0.5, 0.08);
  for (const z of [-0.75, 0.75]) {
    const fin = new THREE.Mesh(finGeo, paintMat);
    fin.position.set(-1.1, 0.8, z);
    fin.rotation.z = 0.2;
    fin.rotation.y = (z > 0 ? 1 : -1) * 0.1;
    group.add(fin);
  }

  // Low-profile race wheels tucked inside fenders
  const wheels: THREE.Object3D[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.32, 0.32, 0.28, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  for (const x of [-0.95, 0.95]) {
    for (const z of [-0.92, 0.92]) {
      const wheel = new THREE.Mesh(wheelGeo, TIRE_MAT);
      wheel.position.set(x, 0.32, z);
      wheel.castShadow = true;
      wheels.push(wheel);
      group.add(wheel);
    }
  }
  return { group, wheels };
}

/** 4. Battle Trak: heavy armored assault vehicle with angular plating and caterpillar track pods. */
export function buildBattleTrak(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-battle-trak';
  const armorMat = new THREE.MeshStandardMaterial({ color, roughness: 0.8, metalness: 0.5 });
  const treadMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.9 });

  // Main armored hull
  const hull = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.75, 1.4), armorMat);
  hull.position.y = 0.7;
  hull.castShadow = true;
  group.add(hull);

  // Armored command turret cupola
  const turret = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.45, 1.1), armorMat);
  turret.position.set(-0.2, 1.25, 0);
  turret.castShadow = true;
  group.add(turret);

  // Vision slit
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.12, 0.9), GLOW_MAT);
  slit.position.set(0.51, 1.25, 0);
  group.add(slit);

  // Caterpillar track housings
  const wheels: THREE.Object3D[] = [];
  const trackGeo = new THREE.BoxGeometry(3.3, 0.65, 0.42);
  const rollerGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.44, 12);
  rollerGeo.rotateZ(Math.PI / 2);

  for (const z of [-0.95, 0.95]) {
    const pod = new THREE.Mesh(trackGeo, treadMat);
    pod.position.set(0, 0.45, z);
    pod.castShadow = true;
    group.add(pod);

    for (const x of [-1.1, -0.4, 0.4, 1.1]) {
      const roller = new THREE.Mesh(rollerGeo, CHROME_MAT);
      roller.position.set(x, 0.35, z);
      wheels.push(roller);
      group.add(roller);
    }
  }
  return { group, wheels };
}

/** 5. Havac: futuristic hovering saucer disc with twin propulsion pods and cyan levitation glow. */
export function buildHavac(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-havac';
  const hullMat = new THREE.MeshStandardMaterial({ color, roughness: 0.3, metalness: 0.7 });

  // Disc hull
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.8, 0.45, 24), hullMat);
  disc.position.y = 0.65;
  disc.castShadow = true;
  group.add(disc);

  // Cockpit dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.85, 16, 12), CABIN_MAT);
  dome.scale.set(1.1, 0.65, 1.0);
  dome.position.set(0.1, 0.95, 0);
  group.add(dome);

  // Twin propulsion thrusters on sides
  const podGeo = new THREE.CylinderGeometry(0.25, 0.3, 1.4, 16);
  podGeo.rotateZ(Math.PI / 2);
  for (const z of [-1.55, 1.55]) {
    const pod = new THREE.Mesh(podGeo, CHROME_MAT);
    pod.position.set(-0.2, 0.7, z);
    group.add(pod);

    const thrusterGlow = new THREE.Mesh(new THREE.CircleGeometry(0.25, 16), GLOW_MAT);
    thrusterGlow.rotation.y = -Math.PI / 2;
    thrusterGlow.position.set(-0.91, 0.7, z);
    group.add(thrusterGlow);
  }

  // Underside levitation glow ring
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(1.3, 0.08, 8, 24), GLOW_MAT);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.38;
  group.add(glowRing);

  // Havac hovers, wheels array is empty
  return { group, wheels: [] };
}

/** Factory dispatcher for any car model. */
export function createVehicleModel(model: CarModelType, color: number): CarMeshHandle {
  switch (model) {
    case 'dirtDevil':
      return buildDirtDevil(color);
    case 'marauder':
      return buildMarauder(color);
    case 'airBlade':
      return buildAirBlade(color);
    case 'battleTrak':
      return buildBattleTrak(color);
    case 'havac':
      return buildHavac(color);
  }
}
