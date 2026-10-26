import * as THREE from 'three';
import { carSpeed, type CarState } from '../sim/car';
import { toThree } from './coords';
import { createVehicleModel, type CarModelType } from './carModels';

export { type CarModelType } from './carModels';

export interface CarMeshHandle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
}

export const CAR_COLORS: number[] = [
  0xff3b30, // 0: Player red
  0x8f9297, // 1: Rip grey
  0x7a4a21, // 2: Shred brown
  0x6a2d8f, // 3: Local driver deep purple
];

/** Builds a 3D vehicle model for one of the 5 car types with the specified paint color. */
export function buildCar(color: number = 0xff3b30, model: CarModelType = 'dirtDevil'): CarMeshHandle {
  return createVehicleModel(model, color);
}

/** Follows the sim car: position, heading, and wheels spinning with the car speed. */
export function updateCar(handle: CarMeshHandle, car: CarState, dt: number): void {
  handle.group.position.copy(toThree(car.pos.x, car.pos.y, car.z));
  handle.group.rotation.y = car.heading;
  const spin = (carSpeed(car) * dt) / 0.35;
  for (const wheel of handle.wheels) wheel.rotation.x += spin;
}
