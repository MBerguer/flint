import * as THREE from 'three';
import { PLATEAU_BASE } from '../data/tuning';
import { carSpeed, type CarState } from '../sim/car';
import { toThree } from './coords';
import { createVehicleModel, type CarModelType } from './carModels';
import { getContactShadowTexture } from './textures';
import {
  createCarVisualPhysics,
  stepCarVisualPhysics,
  type CarVisualPhysicsState,
} from './carPhysicsFx';

export { type CarModelType } from './carModels';

export interface CarMeshHandle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  bodyGroup?: THREE.Group;
  shadow?: THREE.Mesh;
  visualPhysics?: CarVisualPhysicsState;
}

export const CAR_COLORS: number[] = [
  0xff3b30, // 0: Player red
  0x8f9297, // 1: Rip grey
  0x7a4a21, // 2: Shred brown
  0x6a2d8f, // 3: Local driver deep purple
];

/** Builds a 3D vehicle model for one of the 5 car types with the specified paint color. */
export function buildCar(color: number = 0xff3b30, model: CarModelType = 'dirtDevil'): CarMeshHandle {
  const handle = createVehicleModel(model, color);
  const shadowMat = new THREE.MeshBasicMaterial({
    map: getContactShadowTexture(),
    transparent: true,
    opacity: 0.72,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(4.0, 2.8), shadowMat);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(0, 0.06, 0);
  shadow.renderOrder = 1;
  handle.group.add(shadow);
  handle.shadow = shadow;
  handle.visualPhysics = createCarVisualPhysics(handle.bodyGroup?.position.y ?? 0);
  return handle;
}

/** Follows the sim car: position, heading, spring-damper roll/pitch/suspension bounce, shadow, and spinning wheels. */
export function updateCar(handle: CarMeshHandle, car: CarState, dt: number): void {
  handle.group.position.copy(toThree(car.pos.x, car.pos.y, car.z));
  handle.group.rotation.y = car.heading;
  const spin = (carSpeed(car) * dt) / 0.35;
  for (const wheel of handle.wheels) wheel.rotation.x += spin;

  if (handle.visualPhysics && handle.bodyGroup) {
    stepCarVisualPhysics(handle.visualPhysics, car, dt);
    handle.bodyGroup.position.y = handle.visualPhysics.baseBodyY + handle.visualPhysics.bounceY;
    handle.bodyGroup.rotation.z = handle.visualPhysics.pitch;
    handle.bodyGroup.rotation.x = handle.visualPhysics.roll;

    // Subtle visual front-wheel steering yaw for 4-wheeled vehicles (first 2 wheels are front axle)
    if (handle.wheels.length === 4) {
      const steerYaw = Math.max(-0.28, Math.min(0.28, -handle.visualPhysics.lateralSpeed * 0.025));
      handle.wheels[0]!.rotation.y = Math.PI / 2 + steerYaw;
      handle.wheels[1]!.rotation.y = Math.PI / 2 + steerYaw;
    }
  }

  if (handle.shadow) {
    const airHeight = car.grounded ? 0 : Math.max(0, car.z - PLATEAU_BASE);
    handle.shadow.position.y = 0.06 - airHeight;
    const scale = Math.max(0.55, 1 - airHeight * 0.06);
    handle.shadow.scale.set(scale, scale, 1);
    const mat = handle.shadow.material as THREE.MeshBasicMaterial;
    mat.opacity = Math.max(0.2, 0.72 - airHeight * 0.08);
  }
}
