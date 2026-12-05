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

  // Raised fighter-buggy cockpit canopy
  const canopy = new THREE.Mesh(new THREE.SphereGeometry(0.68, 16, 12), CABIN_MAT);
  canopy.scale.set(1.55, 0.56, 0.78);
  canopy.position.set(0.05, 1.02, 0);
  body.add(canopy);

  // Iconic SNES Air Blade tall swept shark-fin dorsal blade at the rear!
  const dorsalFin = extrudeProfile(
    [[-1.72, 0.78], [-0.15, 0.78], [-1.35, 1.92], [-1.85, 1.65]],
    0.16,
    paintMat,
  );
  body.add(dorsalFin);

  // Swept horizontal tail stabilizers + side missile pods + twin Nitro thrusters
  const tailWing = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.1, 1.85), paintMat);
  tailWing.position.set(-1.38, 0.96, 0);
  body.add(tailWing);

  for (const z of [-0.74, 0.74]) {
    const pod = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.78, 10), CHROME_MAT);
    pod.rotation.z = Math.PI / 2;
    pod.position.set(1.38, 0.76, z * 0.86);
    body.add(pod);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.2, 8), GLOW_RED);
    tip.rotation.z = -Math.PI / 2;
    tip.position.set(1.86, 0.76, z * 0.86);
    body.add(tip);

    const thruster = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 12), CHROME_MAT);
    thruster.rotation.z = Math.PI / 2;
    thruster.position.set(-1.86, 0.82, z * 0.45);
    body.add(thruster);
    const flame = new THREE.Mesh(new THREE.CircleGeometry(0.14, 12), GLOW_CYAN);
    flame.rotation.y = -Math.PI / 2;
    flame.position.set(-2.06, 0.82, z * 0.45);
    body.add(flame);
  }

  // Lift body slightly onto tall off-road dragster buggy suspension (matching drakonis_2 / bogmire_2!)
  body.position.y = 0.24;

  // Big chunky SNES Air Blade wheels with bright metallic rims
  const wheels: THREE.Object3D[] = [];
  const wheelGeo = new THREE.CylinderGeometry(0.54, 0.54, 0.42, 18);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.3, 0.3, 0.44, 12);
  rimGeo.rotateZ(Math.PI / 2);
  for (const x of [-1.05, 1.05]) {
    for (const z of [-0.98, 0.98]) {
      const wGroup = new THREE.Group();
      wGroup.position.set(x, 0.54, z);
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

/** 5. Havac: SNES-faithful compact hovercraft with black inflatable skirt, twin rear fans, white racing stripes & Sundog Beams. */
export function buildHavac(color: number): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car-havac';
  const body = new THREE.Group();
  group.add(body);
  const hullMat = clearcoatPaint(color, 0.56, 0.22);
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.25, metalness: 0.2 });

  // Chunky black rubber hovercraft skirt floating above the track (matching nho_2 / inferno_2!)
  const skirt = extrudeProfile(
    [[-1.65, 0.28], [1.65, 0.28], [1.82, 0.58], [1.55, 0.72], [-1.58, 0.72], [-1.8, 0.54]],
    2.18,
    TIRE_MAT,
  );
  body.add(skirt);

  // Sloped armored rectangular hovercraft deck in player color
  const deck = extrudeProfile(
    [[-1.35, 0.7], [1.45, 0.7], [1.1, 1.18], [-0.95, 1.24], [-1.42, 0.92]],
    1.76,
    hullMat,
  );
  body.add(deck);

  // Signature SNES 3 white racing stripes cleanly on top of the sloped deck
  for (const zOff of [-0.36, 0.0, 0.36]) {
    const stripe = new THREE.Mesh(new THREE.BoxGeometry(1.55, 0.06, 0.16), stripeMat);
    stripe.position.set(-0.08, 1.26, zOff);
    body.add(stripe);
  }

  // Forward tinted cockpit windshield
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.32, 1.28), CABIN_MAT);
  visor.position.set(0.88, 1.0, 0);
  visor.rotation.z = -0.35;
  body.add(visor);

  // Twin nose-mounted Sundog Beam emitter cannons
  for (const z of [-0.56, 0.56]) {
    const emitter = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 0.58, 10), CHROME_MAT);
    emitter.rotation.z = Math.PI / 2;
    emitter.position.set(1.66, 0.76, z);
    body.add(emitter);
    const orb = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), GLOW_RED);
    orb.position.set(1.98, 0.76, z);
    body.add(orb);
  }

  // Signature twin large circular rear propulsion fan shrouds (matching nho_2 / inferno_2!)
  const shroudGeo = new THREE.TorusGeometry(0.38, 0.09, 10, 18);
  shroudGeo.rotateY(Math.PI / 2);
  const fanGlowGeo = new THREE.CircleGeometry(0.34, 14);
  fanGlowGeo.rotateY(-Math.PI / 2);
  for (const z of [-0.58, 0.58]) {
    const shroud = new THREE.Mesh(shroudGeo, DARK_ARMOR);
    shroud.position.set(-1.46, 1.12, z);
    body.add(shroud);
    const fanGlow = new THREE.Mesh(fanGlowGeo, GLOW_CYAN);
    fanGlow.position.set(-1.52, 1.12, z);
    body.add(fanGlow);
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
