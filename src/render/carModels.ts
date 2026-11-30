import * as THREE from 'three';
import type { CarMeshHandle } from './carMesh';
import { buildMonsterTruck } from './monsterTruck';
import { attachCarGlb } from './glbCarLoader';

export type CarModelType = 'dirtDevil' | 'marauder' | 'airBlade' | 'battleTrak' | 'havac';

export const CAR_MODEL_NAMES: CarModelType[] = ['dirtDevil', 'marauder', 'airBlade', 'battleTrak', 'havac'];

const TIRE_MAT = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.92 });
const DARK_ARMOR = new THREE.MeshStandardMaterial({ color: 0x1e222b, roughness: 0.55, metalness: 0.65 });
const CABIN_MAT = new THREE.MeshPhysicalMaterial({
  color: 0x0b1526,
  roughness: 0.08,
  metalness: 0.35,
  clearcoat: 1.0,
});
const CHROME_MAT = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.16, metalness: 0.95 });
const GLOW_CYAN = new THREE.MeshStandardMaterial({
  color: 0x38bdf8,
  emissive: 0x00d4ff,
  emissiveIntensity: 1.6,
  roughness: 0.2,
});
const GLOW_AMBER = new THREE.MeshStandardMaterial({
  color: 0xfef08a,
  emissive: 0xf97316,
  emissiveIntensity: 1.5,
  roughness: 0.25,
});
const GLOW_RED = new THREE.MeshStandardMaterial({
  color: 0x7f1d1d,
  emissive: 0xef4444,
  emissiveIntensity: 1.4,
  roughness: 0.25,
});

function clearcoatPaint(color: number, metalness = 0.45, roughness = 0.24): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness,
    metalness,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
  });
}

function extrudeProfile(points: [number, number][], width: number, mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.18,
    bevelEnabled: true,
    bevelThickness: 0.09,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -(width - 0.18) / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** 1. Dirt Devil: monster-truck buggy with an open cockpit, driver, and chrome roll cage. */
export function buildDirtDevil(color: number): CarMeshHandle {
  return buildMonsterTruck(color, 'dirtDevil');
}

/** 2. Marauder: monster-truck muscle pickup with closed cab and V8 supercharger blower. */
export function buildMarauder(color: number): CarMeshHandle {
  return buildMonsterTruck(color, 'marauder');
}

/** 3. Air Blade: sculpted aerodynamic wedge supercar with missile pods, wing, and afterburners. */
export function buildAirBlade(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-air-blade';
  const body = new THREE.Group();
  group.add(body);
  const paintMat = clearcoatPaint(color, 0.5, 0.22);

  // Sculpted bevelled supercar wedge profile
  const chassis = extrudeProfile(
    [[-1.8, 0.18], [1.75, 0.14], [1.95, 0.3], [1.1, 0.56], [-0.95, 0.66], [-1.85, 0.52]],
    1.86,
    paintMat,
  );
  body.add(chassis);

  // Side intake scoops & lower carbon splitter
  const splitter = new THREE.Mesh(new THREE.BoxGeometry(3.75, 0.08, 1.92), DARK_ARMOR);
  splitter.position.set(0.05, 0.16, 0);
  body.add(splitter);

  // Jet-fighter bubble canopy + roll frame
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 12), CABIN_MAT);
  canopy.scale.set(1.75, 0.58, 0.84);
  canopy.position.set(-0.08, 0.68, 0);
  body.add(canopy);

  // Twin rear fins bridged by a high-downforce rear spoiler wing
  const finGeo = new THREE.BoxGeometry(0.95, 0.52, 0.1);
  for (const z of [-0.78, 0.78]) {
    const fin = new THREE.Mesh(finGeo, paintMat);
    fin.position.set(-1.18, 0.84, z);
    fin.rotation.z = 0.22;
    body.add(fin);

    // Side air intake ducts
    const duct = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.28, 0.26), DARK_ARMOR);
    duct.position.set(-0.25, 0.44, z * 1.18);
    body.add(duct);

    // Nose-mounted Rogue Missile pods
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 0.72, 10), CHROME_MAT);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(1.42, 0.44, z * 0.92);
    body.add(pod);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.18, 8), GLOW_RED);
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(1.86, 0.44, z * 0.92);
    body.add(tip);

    // Twin Lightning Nitro rear afterburners
    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 0.3, 12), DARK_ARMOR);
    thruster.rotation.z = Math.PI / 2;
    thruster.position.set(-1.92, 0.38, z * 0.52);
    body.add(thruster);
    const flame = new THREE.Mesh(new THREE.CircleGeometry(0.13, 12), GLOW_CYAN);
    flame.rotation.y = -Math.PI / 2;
    flame.position.set(-2.08, 0.38, z * 0.52);
    body.add(flame);
  }
  const wing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.07, 1.72), DARK_ARMOR);
  wing.position.set(-1.42, 1.08, 0);
  wing.rotation.z = -0.14;
  body.add(wing);

  // Sleek front LED light bar
  const lightBar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 1.3), GLOW_AMBER);
  lightBar.position.set(1.94, 0.3, 0);
  body.add(lightBar);

  // Low-profile race wheels with metallic rims
  const wheels: THREE.Object3D[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.34, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.22, 0.22, 0.36, 12);
  rimGeo.rotateZ(Math.PI / 2);
  for (const x of [-1.02, 1.02]) {
    for (const z of [-0.94, 0.94]) {
      const wGroup = new THREE.Group();
      wGroup.position.set(x, 0.36, z);
      const tire = new THREE.Mesh(wheelGeo, TIRE_MAT);
      tire.castShadow = true;
      wGroup.add(tire, new THREE.Mesh(rimGeo, CHROME_MAT));
      wGroup.rotation.order = 'YXZ';
      wGroup.rotation.y = Math.PI / 2;
      wheels.push(wGroup);
      group.add(wGroup);
    }
  }
  const handle: CarMeshHandle = { group, wheels, bodyGroup: body };
  attachCarGlb('airBlade', handle, color);
  return handle;
}

/** 4. Battle Trak: sloped armored assault tank with turret, twin missile pods, and heavy treads. */
export function buildBattleTrak(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-battle-trak';
  const body = new THREE.Group();
  group.add(body);
  const armorMat = clearcoatPaint(color, 0.45, 0.52);

  // Sloped armored main hull
  const hull = extrudeProfile(
    [[-1.65, 0.32], [1.45, 0.32], [1.85, 0.58], [1.35, 1.02], [-1.55, 1.02], [-1.78, 0.65]],
    1.56,
    armorMat,
  );
  body.add(hull);

  // Front armored dozer ram plate
  const ram = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 1.82), DARK_ARMOR);
  ram.position.set(1.88, 0.46, 0);
  ram.rotation.z = 0.25;
  body.add(ram);

  // Sloped armored turret cupola + glowing tactical visor slit
  const turret = extrudeProfile(
    [[-0.95, 1.0], [0.55, 1.0], [0.32, 1.48], [-0.78, 1.48]],
    1.18,
    armorMat,
  );
  body.add(turret);
  const slit = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.13, 0.92), GLOW_CYAN);
  slit.position.set(0.46, 1.24, 0);
  body.add(slit);

  // Twin side-mounted Rogue Missile launcher pods on turret + rear KO Scatter Pack rack
  for (const z of [-0.74, 0.74]) {
    const launcher = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.3, 0.28), DARK_ARMOR);
    launcher.position.set(0.05, 1.26, z);
    body.add(launcher);
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 8), GLOW_AMBER);
    muzzle.rotation.z = Math.PI / 2;
    muzzle.position.set(0.56, 1.26, z);
    body.add(muzzle);
  }
  const mineRack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.36, 1.15), DARK_ARMOR);
  mineRack.position.set(-1.76, 0.8, 0);
  body.add(mineRack);

  // Heavy armored caterpillar track sponsons + spinning drive rollers
  const wheels: THREE.Object3D[] = [];
  const podGeo = new THREE.BoxGeometry(3.42, 0.68, 0.48);
  const skirtGeo = new THREE.BoxGeometry(3.52, 0.24, 0.54);
  const rollerGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.5, 12);
  rollerGeo.rotateZ(Math.PI / 2);

  for (const z of [-0.98, 0.98]) {
    const pod = new THREE.Mesh(podGeo, TIRE_MAT);
    pod.position.set(0, 0.42, z);
    pod.castShadow = true;
    group.add(pod);
    const skirt = new THREE.Mesh(skirtGeo, DARK_ARMOR);
    skirt.position.set(0, 0.68, z);
    group.add(skirt);

    for (const x of [-1.25, -0.45, 0.45, 1.25]) {
      const roller = new THREE.Mesh(rollerGeo, CHROME_MAT);
      roller.position.set(x, 0.3, z);
      roller.rotation.order = 'YXZ';
      roller.rotation.y = Math.PI / 2;
      wheels.push(roller);
      group.add(roller);
    }
  }
  const handle: CarMeshHandle = { group, wheels, bodyGroup: body };
  attachCarGlb('battleTrak', handle, color);
  return handle;
}

/** 5. Havac: multi-layered futuristic combat saucer with Sundog Beam cannons and twin plasma nacelles. */
export function buildHavac(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-havac';
  const body = new THREE.Group();
  group.add(body);
  const hullMat = clearcoatPaint(color, 0.58, 0.2);

  // Multi-tier chamfered saucer hull + dark armored outer bumper ring
  const lowerDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.78, 1.48, 0.24, 28), DARK_ARMOR);
  lowerDisc.position.y = 0.52;
  lowerDisc.castShadow = true;
  body.add(lowerDisc);

  const upperDisc = new THREE.Mesh(new THREE.CylinderGeometry(1.42, 1.78, 0.3, 28), hullMat);
  upperDisc.position.y = 0.78;
  upperDisc.castShadow = true;
  body.add(upperDisc);

  const collar = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.08, 10, 24), CHROME_MAT);
  collar.rotation.x = Math.PI / 2;
  collar.position.y = 0.92;
  body.add(collar);

  // Armored bubble cockpit dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(0.86, 20, 14), CABIN_MAT);
  dome.scale.set(1.12, 0.62, 0.96);
  dome.position.set(0.08, 0.98, 0);
  body.add(dome);

  // Twin nose-mounted Sundog Beam emitter cannons
  for (const z of [-0.52, 0.52]) {
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.65, 10), CHROME_MAT);
    emitter.rotation.z = Math.PI / 2;
    emitter.position.set(1.62, 0.7, z);
    body.add(emitter);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), GLOW_RED);
    orb.position.set(1.96, 0.7, z);
    body.add(orb);
  }

  // Swept twin propulsion nacelles with intake cones and glowing plasma exhaust rings
  const podGeo = new THREE.CylinderGeometry(0.24, 0.3, 1.56, 16);
  podGeo.rotateZ(Math.PI / 2);
  for (const z of [-1.52, 1.52]) {
    const strut = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.14, 0.45), DARK_ARMOR);
    strut.position.set(-0.15, 0.68, z * 0.85);
    body.add(strut);

    const pod = new THREE.Mesh(podGeo, CHROME_MAT);
    pod.position.set(-0.22, 0.72, z);
    body.add(pod);

    const intake = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 14), DARK_ARMOR);
    intake.rotation.z = -Math.PI / 2;
    intake.position.set(0.72, 0.72, z);
    body.add(intake);

    const thrusterGlow = new THREE.Mesh(new THREE.CircleGeometry(0.26, 16), GLOW_CYAN);
    thrusterGlow.rotation.y = -Math.PI / 2;
    thrusterGlow.position.set(-1.01, 0.72, z);
    body.add(thrusterGlow);
  }

  // Underside levitation glow ring
  const glowRing = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.09, 10, 28), GLOW_CYAN);
  glowRing.rotation.x = Math.PI / 2;
  glowRing.position.y = 0.36;
  body.add(glowRing);

  const handle: CarMeshHandle = { group, wheels: [], bodyGroup: body };
  attachCarGlb('havac', handle, color);
  return handle;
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
