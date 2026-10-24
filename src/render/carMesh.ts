import * as THREE from 'three';
import { carSpeed, type CarState } from '../sim/car';
import { toThree } from './coords';

/** Placeholder car per DESIGN.md D2: body + cabin + 4 wheels, 3.2 x 1.8. */
export interface CarMeshHandle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
}

const BODY_LENGTH = 3.2;
const BODY_WIDTH = 1.8;
const BODY_HEIGHT = 0.7;
const CABIN_LENGTH = 1.5;
const CABIN_WIDTH = 1.4;
const CABIN_HEIGHT = 0.4;
const WHEEL_RADIUS = 0.35;
const WHEEL_WIDTH = 0.25;
const WHEEL_INSET = 0.2;
const AXLE_X = 0.85;
const CAR_COLOR = 0xff3b30;
const CABIN_COLOR = 0xd8d8d8;

export const CAR_COLORS: number[] = [
  0xff3b30, // 0: Player red
  0x8f9297, // 1: Rip grey
  0x7a4a21, // 2: Shred brown
  0x6a2d8f, // 3: Local driver deep purple
];

export function buildCar(color: number = CAR_COLOR): CarMeshHandle {
  const group = new THREE.Group();
  group.name = 'car';
  const body = new THREE.Mesh(
    new THREE.BoxGeometry(BODY_LENGTH, BODY_HEIGHT, BODY_WIDTH),
    new THREE.MeshStandardMaterial({ color, roughness: 0.8 }),
  );
  body.position.y = BODY_HEIGHT / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  group.add(body);
  const cabin = new THREE.Mesh(
    new THREE.BoxGeometry(CABIN_LENGTH, CABIN_HEIGHT, CABIN_WIDTH),
    new THREE.MeshStandardMaterial({ color: CABIN_COLOR, roughness: 0.8 }),
  );
  cabin.position.set(-CABIN_LENGTH / 2 - 0.05, BODY_HEIGHT - 0.1 + CABIN_HEIGHT / 2, 0);
  cabin.castShadow = true;
  group.add(cabin);

  const tire = new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.95 });
  const wheelGeo = new THREE.CylinderGeometry(WHEEL_RADIUS, WHEEL_RADIUS, WHEEL_WIDTH, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const wheels: THREE.Object3D[] = [];
  const lateral = BODY_WIDTH / 2 - WHEEL_INSET - WHEEL_WIDTH / 2;
  for (const x of [-AXLE_X, AXLE_X]) {
    for (const z of [-lateral, lateral]) {
      const wheel: THREE.Mesh = new THREE.Mesh(wheelGeo, tire);
      wheel.position.set(x, WHEEL_RADIUS, z);
      wheel.castShadow = true;
      wheels.push(wheel);
      group.add(wheel);
    }
  }
  return { group, wheels };
}

/** Follows the sim car: position, heading, and wheels spinning with the car speed. */
export function updateCar(handle: CarMeshHandle, car: CarState, dt: number): void {
  handle.group.position.copy(toThree(car.pos.x, car.pos.y, car.z));
  handle.group.rotation.y = car.heading;
  const spin = (carSpeed(car) * dt) / WHEEL_RADIUS;
  for (const wheel of handle.wheels) wheel.rotation.x += spin;
}
