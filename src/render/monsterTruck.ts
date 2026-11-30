import * as THREE from 'three';
import type { CarMeshHandle } from './carMesh';
import { attachDirtDevilGlb } from './glbCarLoader';

/**
 * High-detail monster-truck racers (Dirt Devil & Marauder) faithful to docs/ART-TARGET.md:
 * bevelled extruded body, clear-coated metallic paint, flared fenders, coil-over shock struts,
 * V8 blower / driver cockpit, mounted VK Plasma Rifle barrels, and oversized treaded tires.
 */
const TIRE = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.92 });
const TREAD = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.82 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xebebf2, roughness: 0.12, metalness: 1.0 });
const GUNMETAL = new THREE.MeshStandardMaterial({ color: 0x2c303a, roughness: 0.35, metalness: 0.85 });
const GLASS = new THREE.MeshPhysicalMaterial({ color: 0x0a1324, roughness: 0.06, metalness: 0.25, clearcoat: 1 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x181a1f, roughness: 0.65, metalness: 0.35 });
const SPRING_RED = new THREE.MeshStandardMaterial({ color: 0xe11d48, roughness: 0.35, metalness: 0.5 });
const LAMP = new THREE.MeshStandardMaterial({ color: 0xfff8dc, emissive: 0xfff0b8, emissiveIntensity: 1.4 });
const TAIL = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1e1e, emissiveIntensity: 1.3 });
const PLASMA_TIP = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0ea5e9, emissiveIntensity: 1.5 });
const HELMET = new THREE.MeshPhysicalMaterial({ color: 0xf8fafc, roughness: 0.15, clearcoat: 1 });

const WHEEL_R = 0.66;
const WHEEL_W = 0.68;
const TRACK_HALF = 1.12;
const AXLE_X = [1.02, -0.98];
const RIDE = 0.80;

function paint(color: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.28,
    metalness: 0.32,
    clearcoat: 1.0,
    clearcoatRoughness: 0.07,
  });
}

/** Side profile (x forward, y up) extruded across the body width with a bevel. */
function profileBody(points: [number, number][], width: number, mat: THREE.Material): THREE.Mesh {
  const shape = new THREE.Shape();
  points.forEach(([x, y], i) => (i === 0 ? shape.moveTo(x, y) : shape.lineTo(x, y)));
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: width - 0.24,
    bevelEnabled: true,
    bevelThickness: 0.12,
    bevelSize: 0.1,
    bevelSegments: 3,
  });
  geo.translate(0, 0, -(width - 0.24) / 2);
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

/** One wheel: deep-dish chrome rim + 5 lug bolts + chunky tread blocks; local x is the axle. */
function wheel(): THREE.Group {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_W, 24), TIRE);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  spin.add(tire);

  // Chunky tread lugs around tire circumference
  const lug = new THREE.BoxGeometry(WHEEL_W * 0.94, 0.12, 0.19);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const b = new THREE.Mesh(lug, TREAD);
    b.position.set(0, Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R);
    b.rotation.x = -a;
    spin.add(b);
  }

  // Deep-dish machined 6-spoke beadlock chrome rim + vented brake disc + red caliper
  const rimOuter = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R * 0.56, WHEEL_R * 0.56, WHEEL_W + 0.03, 20), CHROME);
  rimOuter.rotation.z = Math.PI / 2;
  spin.add(rimOuter);
  const rimDish = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R * 0.44, WHEEL_R * 0.44, WHEEL_W + 0.05, 18), GUNMETAL);
  rimDish.rotation.z = Math.PI / 2;
  spin.add(rimDish);
  const spokeGeo = new THREE.BoxGeometry(WHEEL_W + 0.07, WHEEL_R * 0.82, 0.07);
  for (let s = 0; s < 3; s++) {
    const sp = new THREE.Mesh(spokeGeo, CHROME);
    sp.rotation.x = (s / 3) * Math.PI;
    spin.add(sp);
  }
  const brakeDisc = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R * 0.36, WHEEL_R * 0.36, WHEEL_W + 0.01, 14), DARK);
  brakeDisc.rotation.z = Math.PI / 2;
  spin.add(brakeDisc);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, WHEEL_W + 0.11, 12), SPRING_RED);
  cap.rotation.z = Math.PI / 2;
  spin.add(cap);

  spin.rotation.order = 'YXZ';
  spin.rotation.y = Math.PI / 2;
  return spin;
}

/** Adds visible front/rear weapon mounts: VK Plasma Rifle barrels + rear Slip Sauce chute & Jump Jet nozzles. */
function addWeaponPods(lift: THREE.Group): void {
  const barrelGeo = new THREE.CylinderGeometry(0.055, 0.07, 0.65, 8);
  barrelGeo.rotateZ(Math.PI / 2);
  const tipGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.1, 8);
  tipGeo.rotateZ(Math.PI / 2);

  for (const z of [-0.72, 0.72]) {
    // Nose-mounted VK Plasma Rifle twin cannons
    const housing = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.18, 0.2), GUNMETAL);
    housing.position.set(1.55, 0.48, z * 1.15);
    lift.add(housing);
    const barrel = new THREE.Mesh(barrelGeo, CHROME);
    barrel.position.set(1.92, 0.48, z * 1.15);
    lift.add(barrel);
    const tip = new THREE.Mesh(tipGeo, PLASMA_TIP);
    tip.position.set(2.24, 0.48, z * 1.15);
    lift.add(tip);

    // Underside Locust Jump Jet thruster nozzles
    const jet = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 0.22, 10), GUNMETAL);
    jet.position.set(-1.35, -0.05, z * 0.75);
    lift.add(jet);
  }

  // Rear Slip Sauce oil dispenser chute
  const chute = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.2, 0.56), GUNMETAL);
  chute.position.set(-1.88, 0.08, 0);
  lift.add(chute);
}

export function buildMonsterTruck(color: number, variant: 'dirtDevil' | 'marauder'): CarMeshHandle {
  const group = new THREE.Group();
  group.name = `car-${variant}`;
  const body = paint(color);
  const lift = new THREE.Group();
  lift.position.y = RIDE;
  group.add(lift);

  // Sculpted lower tub + dark chassis undertray (compact muscular silhouette)
  lift.add(profileBody([[-1.68, 0.04], [1.62, 0.04], [1.9, 0.28], [1.76, 0.68], [-1.68, 0.68], [-1.82, 0.32]], 1.94, body));
  const undertray = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.18, 1.45), DARK);
  undertray.position.set(-0.05, -0.08, 0);
  lift.add(undertray);

  // Flared wheel-arch fenders on both sides
  const fenderGeo = new THREE.BoxGeometry(1.18, 0.16, 0.22);
  for (const x of AXLE_X) {
    for (const side of [-1, 1]) {
      const fender = new THREE.Mesh(fenderGeo, DARK);
      fender.position.set(x, 0.46, side * 0.98);
      lift.add(fender);
    }
  }

  if (variant === 'marauder') {
    // Muscle-pickup cab with sloped windscreen & side windows
    lift.add(profileBody([[-0.92, 0.56], [0.76, 0.56], [0.32, 1.18], [-0.72, 1.18], [-0.96, 0.86]], 1.58, body));
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.42), GLASS);
    wind.position.set(0.5, 0.88, 0);
    wind.rotation.z = 0.93;
    lift.add(wind);
    const sideWin = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.36, 1.62), GLASS);
    sideWin.position.set(-0.24, 0.9, 0);
    lift.add(sideWin);

    // Chrome V8 supercharger blower with red intake butterflies
    const blower = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.24, 0.48), CHROME);
    blower.position.set(1.06, 0.72, 0);
    lift.add(blower);
    const intake = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.14, 0.42), SPRING_RED);
    intake.position.set(1.36, 0.74, 0);
    lift.add(intake);

    // Rear bed roll bar
    const rearBar = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.4, 8), CHROME);
    rearBar.rotation.x = Math.PI / 2;
    rearBar.position.set(-1.12, 1.16, 0);
    lift.add(rearBar);
  } else {
    // Open buggy cockpit with bucket seat, steering wheel, driver helmet & chrome roll cage
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.46, 1.12), DARK);
    seat.position.set(-0.34, 0.78, 0);
    lift.add(seat);
    const driverShoulders = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.32, 0.62), GUNMETAL);
    driverShoulders.position.set(-0.24, 0.96, 0);
    lift.add(driverShoulders);
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), HELMET);
    helmet.position.set(-0.2, 1.24, 0);
    lift.add(helmet);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.1, 0.34), GLASS);
    visor.position.set(-0.02, 1.24, 0);
    lift.add(visor);

    const bar = new THREE.CylinderGeometry(0.065, 0.065, 1.04, 8);
    for (const z of [-0.66, 0.66]) {
      for (const [x, tilt] of [[0.36, -0.35], [-0.86, 0.3]] as const) {
        const post = new THREE.Mesh(bar, CHROME);
        post.position.set(x, 1.06, z);
        post.rotation.z = tilt;
        lift.add(post);
      }
      const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.94, 8), CHROME);
      rail.rotation.z = Math.PI / 2;
      rail.position.set(-0.25, 1.52, z);
      lift.add(rail);
    }
    for (const x of [0.2, -0.7]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 1.36, 8), CHROME);
      top.rotation.x = Math.PI / 2;
      top.position.set(x, 1.52, 0);
      lift.add(top);
    }

    // Roof-mounted off-road LED lightbar (6 glowing cells)
    const barHousing = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 1.05), GUNMETAL);
    barHousing.position.set(0.24, 1.62, 0);
    lift.add(barHousing);
    const ledStrip = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, 0.92), LAMP);
    ledStrip.position.set(0.32, 1.62, 0);
    lift.add(ledStrip);

    // Exposed supercharged V8 intake scoop & twin chrome header pipes on rear deck
    const v8Block = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.28, 0.72), GUNMETAL);
    v8Block.position.set(-1.18, 0.72, 0);
    lift.add(v8Block);
    const blowerTop = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.18, 0.44), CHROME);
    blowerTop.position.set(-1.14, 0.92, 0);
    lift.add(blowerTop);
    // Carbon rear aero wing
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.06, 1.72), DARK);
    wing.position.set(-1.58, 1.32, 0);
    wing.rotation.z = -0.18;
    lift.add(wing);
    for (const wz of [-0.58, 0.58]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.62, 0.06), GUNMETAL);
      pylon.position.set(-1.55, 0.98, wz);
      lift.add(pylon);
    }
    // Armored front steel bash plate + red tow shackles
    const skid = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.1, 1.25), GUNMETAL);
    skid.position.set(1.88, 0.06, 0);
    skid.rotation.z = 0.45;
    lift.add(skid);
    for (const tz of [-0.46, 0.46]) {
      const hook = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.028, 6, 10), SPRING_RED);
      hook.position.set(2.1, 0.22, tz);
      lift.add(hook);
    }
  }

  // Front grille, bull-bar, bumpers, headlights, taillights & angled twin exhaust stacks
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.28, 1.05), GUNMETAL);
  grille.position.set(1.88, 0.34, 0);
  lift.add(grille);
  for (const x of [1.98, -1.96]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.24, 2.02), CHROME);
    bumper.position.set(x, 0.18, 0);
    lift.add(bumper);
  }
  for (const z of [-0.62, 0.62]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), LAMP);
    lamp.position.set(1.9, 0.42, z);
    lift.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.15, 0.34), TAIL);
    tail.position.set(-1.94, 0.42, z);
    lift.add(tail);
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 1.05, 10), CHROME);
    pipe.position.set(-1.26, 1.04, z * 1.24);
    pipe.rotation.z = 0.15;
    lift.add(pipe);
  }

  addWeaponPods(lift);

  // Heavy axles, visible red coil-over shock struts, and oversized treaded wheels
  const wheels: THREE.Object3D[] = [];
  const armGeo = new THREE.BoxGeometry(0.18, 0.16, TRACK_HALF * 1.9);
  const strutGeo = new THREE.CylinderGeometry(0.09, 0.09, 0.62, 8);
  for (const x of AXLE_X) {
    const axle = new THREE.Mesh(armGeo, DARK);
    axle.position.set(x, WHEEL_R, 0);
    group.add(axle);

    for (const side of [-1, 1]) {
      const strut = new THREE.Mesh(strutGeo, SPRING_RED);
      strut.position.set(x, WHEEL_R + 0.36, side * 0.64);
      strut.rotation.x = side * 0.22;
      group.add(strut);

      const w = wheel();
      w.position.set(x, WHEEL_R, side * TRACK_HALF);
      wheels.push(w);
      group.add(w);
    }
  }
  const handle: CarMeshHandle = { group, wheels, bodyGroup: lift };
  if (variant === 'dirtDevil') attachDirtDevilGlb(handle, color);
  return handle;
}
