import * as THREE from 'three';
import type { CarMeshHandle } from './carMesh';

/**
 * Chunky monster-truck cars like the original's starter cars (docs/ART-TARGET.md "Cars"): a bevelled body from an
 * extruded side profile, clear-coated paint, chrome bumpers, and oversized treaded wheels. Forward is +x, the
 * axles run along z. `variant` picks the Dirt Devil (open cockpit with roll cage) or the Marauder (closed cab).
 */
const TIRE = new THREE.MeshStandardMaterial({ color: 0x111215, roughness: 0.9 });
const TREAD = new THREE.MeshStandardMaterial({ color: 0x1d1f24, roughness: 0.8 });
const CHROME = new THREE.MeshStandardMaterial({ color: 0xe8e8ee, roughness: 0.12, metalness: 1 });
const GLASS = new THREE.MeshPhysicalMaterial({ color: 0x0c1220, roughness: 0.05, metalness: 0.2, clearcoat: 1 });
const DARK = new THREE.MeshStandardMaterial({ color: 0x1a1b1f, roughness: 0.6, metalness: 0.4 });
const LAMP = new THREE.MeshStandardMaterial({ color: 0xfff6d8, emissive: 0xfff0c0, emissiveIntensity: 1.2 });
const TAIL = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: 0xff1a1a, emissiveIntensity: 1.2 });

const WHEEL_R = 0.62;
const WHEEL_W = 0.62;
const TRACK_HALF = 1.05;
const AXLE_X = [1.05, -1.0];
const RIDE = 0.95;

function paint(color: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({ color, roughness: 0.35, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.08 });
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

/** One wheel: a group whose local x axis is the axle, so `rotation.x` spins it (see updateCar). */
function wheel(): THREE.Group {
  const spin = new THREE.Group();
  const tire = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, WHEEL_W, 24), TIRE);
  tire.rotation.z = Math.PI / 2;
  tire.castShadow = true;
  spin.add(tire);
  // chunky tread blocks around the tyre
  const lug = new THREE.BoxGeometry(WHEEL_W * 0.95, 0.12, 0.2);
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    const b = new THREE.Mesh(lug, TREAD);
    b.position.set(0, Math.cos(a) * WHEEL_R, Math.sin(a) * WHEEL_R);
    b.rotation.x = -a;
    spin.add(b);
  }
  const hub = new THREE.Mesh(new THREE.CylinderGeometry(WHEEL_R * 0.5, WHEEL_R * 0.5, WHEEL_W + 0.04, 16), CHROME);
  hub.rotation.z = Math.PI / 2;
  spin.add(hub);
  const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, WHEEL_W + 0.1, 8), DARK);
  cap.rotation.z = Math.PI / 2;
  spin.add(cap);
  // turn the axle from x to z; YXZ order keeps rotation.x as the spin around the axle
  spin.rotation.order = 'YXZ';
  spin.rotation.y = Math.PI / 2;
  return spin;
}

export function buildMonsterTruck(color: number, variant: 'dirtDevil' | 'marauder'): CarMeshHandle {
  const group = new THREE.Group();
  group.name = `car-${variant}`;
  const body = paint(color);
  const lift = new THREE.Group();
  lift.position.y = RIDE;
  group.add(lift);

  // lower tub: long, low, rounded nose and tail
  lift.add(profileBody([[-1.75, 0], [1.6, 0], [1.85, 0.25], [1.75, 0.55], [-1.7, 0.6], [-1.85, 0.3]], 1.9, body));

  if (variant === 'marauder') {
    // muscle-pickup cab with sloped windscreen
    lift.add(profileBody([[-0.9, 0.55], [0.75, 0.55], [0.3, 1.15], [-0.7, 1.15], [-0.95, 0.85]], 1.6, body));
    const wind = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.5, 1.45), GLASS);
    wind.position.set(0.5, 0.86, 0);
    wind.rotation.z = 0.93;
    lift.add(wind);
    const side = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.38, 1.62), GLASS);
    side.position.set(-0.25, 0.88, 0);
    lift.add(side);
    // hood scoop
    const scoop = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.18, 0.5), CHROME);
    scoop.position.set(1.1, 0.72, 0);
    lift.add(scoop);
  } else {
    // open cockpit with a seat and a chrome roll cage
    const seat = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.45, 1.1), DARK);
    seat.position.set(-0.35, 0.8, 0);
    lift.add(seat);
    const bar = new THREE.CylinderGeometry(0.07, 0.07, 1, 8);
    for (const z of [-0.65, 0.65]) {
      for (const [x, tilt] of [[0.35, -0.35], [-0.85, 0.3]] as const) {
        const post = new THREE.Mesh(bar, CHROME);
        post.position.set(x, 1.05, z);
        post.rotation.z = tilt;
        lift.add(post);
      }
    }
    for (const x of [0.2, -0.7]) {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1.35, 8), CHROME);
      top.rotation.x = Math.PI / 2;
      top.position.set(x, 1.5, 0);
      lift.add(top);
    }
  }

  // chrome bumpers and grille, lamps
  for (const x of [1.95, -1.95]) {
    const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.26, 1.95), CHROME);
    bumper.position.set(x, 0.2, 0);
    lift.add(bumper);
  }
  for (const z of [-0.6, 0.6]) {
    const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), LAMP);
    lamp.position.set(1.86, 0.42, z);
    lift.add(lamp);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 0.32), TAIL);
    tail.position.set(-1.92, 0.42, z);
    lift.add(tail);
    // exhaust stacks behind the cab
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 10), CHROME);
    pipe.position.set(-1.25, 1.0, z * 1.25);
    lift.add(pipe);
  }

  // suspension arms from body to wheels, then the wheels themselves
  const wheels: THREE.Object3D[] = [];
  const arm = new THREE.BoxGeometry(0.16, 0.16, TRACK_HALF);
  for (const x of AXLE_X) {
    for (const side of [-1, 1]) {
      const a = new THREE.Mesh(arm, DARK);
      a.position.set(x, WHEEL_R + 0.05, side * TRACK_HALF * 0.55);
      group.add(a);
      const w = wheel();
      w.position.set(x, WHEEL_R, side * TRACK_HALF);
      wheels.push(w);
      group.add(w);
    }
  }
  return { group, wheels };
}
