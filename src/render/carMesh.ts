import * as THREE from 'three';
import { PLATEAU_BASE } from '../data/tuning';
import { carSpeed, type CarState } from '../sim/car';
import { toThree } from './coords';
import { createVehicleModel, type CarModelType } from './carModels';
import { getContactShadowTexture } from './textures';
import { createRespawnClaw } from './respawnClaw';
import {
  createCarVisualPhysics,
  stepCarVisualPhysics,
  type CarVisualPhysicsState,
} from './carPhysicsFx';

export { type CarModelType } from './carModels';

export interface CarPose {
  x: number;
  y: number;
  z: number;
  heading: number;
  ready: boolean;
}

export interface CarMeshHandle {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  bodyGroup?: THREE.Group;
  shadow?: THREE.Mesh;
  claw?: THREE.Group;
  visualPhysics?: CarVisualPhysicsState;
  prevPose?: CarPose;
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
  const claw = createRespawnClaw();
  handle.group.add(claw);
  handle.claw = claw;
  handle.visualPhysics = createCarVisualPhysics(handle.bodyGroup?.position.y ?? 0);
  handle.prevPose = { x: 0, y: 0, z: 0, heading: 0, ready: false };
  return handle;
}

/** Captures the current sim pose of every car before a fixed 60 Hz step for smooth render interpolation. */
export function captureCarPoses(handles: CarMeshHandle[], cars: CarState[]): void {
  for (let i = 0; i < cars.length; i++) {
    const h = handles[i];
    const c = cars[i];
    if (!h || !c) continue;
    if (!h.prevPose) h.prevPose = { x: c.pos.x, y: c.pos.y, z: c.z, heading: c.heading, ready: true };
    else {
      h.prevPose.x = c.pos.x;
      h.prevPose.y = c.pos.y;
      h.prevPose.z = c.z;
      h.prevPose.heading = c.heading;
      h.prevPose.ready = true;
    }
  }
}

/** Advances visual spring-damper suspension physics at the fixed 60 Hz sim rate (prevents acceleration flicker). */
export function stepAllCarVisuals(handles: CarMeshHandle[], cars: CarState[], dt: number): void {
  for (let i = 0; i < cars.length; i++) {
    const h = handles[i];
    const c = cars[i];
    if (h?.visualPhysics && c) stepCarVisualPhysics(h.visualPhysics, c, dt);
  }
}

function lerpAngle(a: number, b: number, t: number): number {
  let diff = ((b - a + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return a + diff * t;
}

const lerpPosScratch = new THREE.Vector3();
const updatePosScratch = new THREE.Vector3();

/** Returns the interpolated Three.js world position of a car between the previous and current sim tick (zero alloc). */
export function interpolatedCarPos(handle: CarMeshHandle, car: CarState, alpha: number, out = lerpPosScratch): THREE.Vector3 {
  const prev = handle.prevPose;
  if (!prev || !prev.ready || alpha >= 1 || Math.hypot(car.pos.x - prev.x, car.pos.y - prev.y) > 8) {
    return toThree(car.pos.x, car.pos.y, car.z, out);
  }
  const a = Math.max(0, Math.min(1, alpha));
  return toThree(
    prev.x + (car.pos.x - prev.x) * a,
    prev.y + (car.pos.y - prev.y) * a,
    prev.z + (car.z - prev.z) * a,
    out,
  );
}

/** Follows the sim car: interpolated position & heading, suspension roll/pitch/bounce, death hide & respawn blink. */
export function updateCar(handle: CarMeshHandle, car: CarState, dt: number, alpha = 1): void {
  if (car.armor <= 0) {
    handle.group.visible = false;
    return;
  }
  if ((car.invulnTimer ?? 0) > 0) {
    handle.group.visible = Math.floor(car.invulnTimer! * 14) % 2 === 0;
  } else {
    handle.group.visible = true;
  }

  const prev = handle.prevPose;
  const canLerp = Boolean(prev && prev.ready && alpha < 1 && Math.hypot(car.pos.x - prev.x, car.pos.y - prev.y) <= 8);
  const a = canLerp ? Math.max(0, Math.min(1, alpha)) : 1;
  const x = canLerp ? prev!.x + (car.pos.x - prev!.x) * a : car.pos.x;
  const y = canLerp ? prev!.y + (car.pos.y - prev!.y) * a : car.pos.y;
  const z = canLerp ? prev!.z + (car.z - prev!.z) * a : car.z;
  const heading = canLerp ? lerpAngle(prev!.heading, car.heading, a) : car.heading;

  const pitchRad = handle.visualPhysics?.vehiclePitch ?? 0;
  const rollRad = handle.visualPhysics?.vehicleRoll ?? 0;
  // Lift chassis by half-wheelbase*sin(|pitch|) + half-track*sin(|roll|) so nose/tail/wheels NEVER clip into ascending ramps
  const slopeClearance = car.grounded
    ? 0.09 + Math.abs(Math.sin(pitchRad)) * 1.15 + Math.abs(Math.sin(rollRad)) * 0.55
    : 0;
  handle.group.position.copy(toThree(x, y, z + slopeClearance, updatePosScratch));
  if (handle.group.rotation.order !== 'YZX') handle.group.rotation.order = 'YZX';
  handle.group.rotation.y = heading;
  handle.group.rotation.z = pitchRad;
  handle.group.rotation.x = rollRad;

  const signedSpeed = handle.visualPhysics?.forwardSpeed ?? carSpeed(car);
  const wheelSpin = ((car.grounded ? signedSpeed : signedSpeed * 0.45) * dt) / 0.35;
  for (const wheel of handle.wheels) {
    if (wheel.rotation.order !== 'YXZ') wheel.rotation.order = 'YXZ';
    wheel.rotation.x += wheelSpin;
  }

  if (handle.visualPhysics && handle.bodyGroup) {
    handle.bodyGroup.position.y =
      handle.visualPhysics.baseBodyY + handle.visualPhysics.bounceY + handle.visualPhysics.damageShakeY;
    handle.bodyGroup.rotation.z = handle.visualPhysics.pitch;
    handle.bodyGroup.rotation.x = handle.visualPhysics.roll;

    // Visual front-wheel steering yaw for 4-wheeled vehicles (first 2 wheels are front axle)
    if (handle.wheels.length === 4) {
      const steerYaw = handle.visualPhysics.steerAngle;
      handle.wheels[0]!.rotation.y = Math.PI / 2 + steerYaw;
      handle.wheels[1]!.rotation.y = Math.PI / 2 + steerYaw;
    }
  }

  if (handle.shadow) {
    const groundZ = car.groundZ ?? PLATEAU_BASE;
    const airHeight = car.grounded ? 0 : Math.max(0, z - groundZ);
    // Drop shadow straight down in world vertical even while the car pitches up/down in mid-air
    const cosP = Math.cos(pitchRad);
    const sinP = Math.sin(pitchRad);
    handle.shadow.position.set(-airHeight * sinP, 0.06 - airHeight * cosP, 0);
    // Counter-rotate shadow on pitch so it lies flat on the road below
    handle.shadow.rotation.set(-Math.PI / 2, 0, 0);
    const scale = Math.max(0.62, 1 - airHeight * 0.045);
    handle.shadow.scale.set(scale, scale, 1);
    const mat = handle.shadow.material as THREE.MeshBasicMaterial;
    // Keep SNES-clear dark shadow on the road so players can accurately judge jump height & landing spot
    mat.opacity = car.grounded ? 0.72 : Math.max(0.45, 0.8 - airHeight * 0.035);
    if (handle.claw) {
      handle.claw.visible = !car.grounded && (car.invulnTimer ?? 0) > 1.0 && airHeight > 0.45;
    }
  }
}
