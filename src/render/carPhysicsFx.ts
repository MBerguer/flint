import type { CarState } from '../sim/car';

/**
 * Presentation-only spring-damper visual physics state per car.
 * Purely derived from sim deltas — never mutates `src/sim/` state.
 */
export interface CarVisualPhysicsState {
  prevSpeed: number;
  prevHeading: number;
  prevGrounded: boolean;
  prevArmor: number;
  prevVz: number;
  /** Suspension pitch in radians (+ = nose up on accel/boost, - = nose dive on brake). */
  pitch: number;
  pitchVel: number;
  /** Side-to-side body roll in radians during cornering/drifting. */
  roll: number;
  rollVel: number;
  /** Whole-vehicle pitch (chassis + wheels) following ramps and airborne ballistic trajectory. */
  vehiclePitch: number;
  vehiclePitchVel: number;
  /** Whole-vehicle roll following angled ramp traversal & spin-out wobble. */
  vehicleRoll: number;
  vehicleRollVel: number;
  /** Vertical suspension compression offset in world units (negative = squashed down). */
  bounceY: number;
  bounceVel: number;
  /** Additive high-frequency engine-damage vibration Y offset (set by carDamageFx without overwriting bounceY). */
  damageShakeY: number;
  /** Signed forward speed (world units/s), used for accurate forward/reverse wheel spin. */
  forwardSpeed: number;
  /** Current lateral slip speed (world units/s), used for skid marks & front wheel angle. */
  lateralSpeed: number;
  /** Smoothed front-wheel steering yaw angle (radians). */
  steerAngle: number;
  /** Base Y position of `bodyGroup` before visual bounce is applied. */
  baseBodyY: number;
  initialized: boolean;
}

export function createCarVisualPhysics(baseBodyY = 0): CarVisualPhysicsState {
  return {
    prevSpeed: 0,
    prevHeading: 0,
    prevGrounded: true,
    prevArmor: 300,
    prevVz: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    vehiclePitch: 0,
    vehiclePitchVel: 0,
    vehicleRoll: 0,
    vehicleRollVel: 0,
    bounceY: 0,
    bounceVel: 0,
    damageShakeY: 0,
    forwardSpeed: 0,
    lateralSpeed: 0,
    steerAngle: 0,
    baseBodyY,
    initialized: false,
  };
}

function shortestAngleDelta(from: number, to: number): number {
  let diff = ((to - from + Math.PI) % (Math.PI * 2)) - Math.PI;
  if (diff < -Math.PI) diff += Math.PI * 2;
  return diff;
}

/**
 * Advances the spring-damper chassis roll, pitch, ramp/air tilt, steering angle and vertical suspension bounce
 * purely from the car's read-only sim state.
 */
export function stepCarVisualPhysics(
  state: CarVisualPhysicsState,
  car: CarState,
  dt: number,
): void {
  const safeDt = Math.min(Math.max(dt, 1 / 240), 0.05);
  const cosH = Math.cos(car.heading);
  const sinH = Math.sin(car.heading);
  const forwardSpeed = car.vel.x * cosH + car.vel.y * sinH;
  const lateralSpeed = -car.vel.x * sinH + car.vel.y * cosH;
  state.forwardSpeed = forwardSpeed;
  state.lateralSpeed = lateralSpeed;

  if (!state.initialized) {
    state.prevSpeed = forwardSpeed;
    state.prevHeading = car.heading;
    state.prevGrounded = car.grounded;
    state.prevArmor = car.armor;
    state.prevVz = car.vz;
    state.vehiclePitch = car.roadSlope ?? 0;
    state.vehicleRoll = car.roadRoll ?? 0;
    state.initialized = true;
    return;
  }

  const spinning = (car.spinTimer ?? 0) > 0;
  const yawRate = shortestAngleDelta(state.prevHeading, car.heading) / safeDt;

  // 1. Longitudinal acceleration -> body suspension pitch (nose up under throttle/boost, dip under braking)
  const longAccel = (forwardSpeed - state.prevSpeed) / safeDt;
  const boostPitch = car.boostTimer > 0 ? 0.08 : 0;
  const targetPitch = car.grounded
    ? Math.max(-0.14, Math.min(0.16, longAccel * 0.0045 + boostPitch))
    : 0;

  // 2. Whole-vehicle pitch & roll: follows ramp slope on ground, or ballistic trajectory in mid-air
  let targetVehiclePitch: number;
  let targetVehicleRoll: number;
  if (car.grounded) {
    targetVehiclePitch = Math.max(-0.46, Math.min(0.46, car.roadSlope ?? 0));
    const spinWobble = spinning ? Math.sin((car.spinTimer ?? 0) * 28) * 0.12 : 0;
    targetVehicleRoll = Math.max(-0.36, Math.min(0.36, (car.roadRoll ?? 0) + spinWobble));
  } else {
    const airHoriz = Math.max(Math.abs(forwardSpeed), 12);
    targetVehiclePitch = Math.max(-0.44, Math.min(0.48, Math.atan2(car.vz, airHoriz) * 0.9));
    targetVehicleRoll = 0;
  }

  // 3. Lateral drift velocity -> body roll target (leans outward in corners)
  const targetRoll = car.grounded
    ? Math.max(-0.18, Math.min(0.18, lateralSpeed * 0.014))
    : 0;

  // 4. Front-wheel steering angle (combines yaw rate + lateral slip for crisp low- and high-speed turns)
  const rawSteer = spinning ? 0.25 : yawRate * 0.14 - lateralSpeed * 0.018;
  const targetSteer = Math.max(-0.34, Math.min(0.34, rawSteer));
  state.steerAngle += (targetSteer - state.steerAngle) * Math.min(1, safeDt * 14);

  // 5. Suspension impulse on jump landing, takeoff droop, or combat/ram damage
  if (!state.prevGrounded && car.grounded) {
    const impact = Math.min(1.0, Math.abs(state.prevVz) / 14 + 0.35);
    state.bounceVel -= impact * 3.8;
    state.pitchVel -= impact * 0.9;
  }
  if (car.armor < state.prevArmor) {
    state.bounceVel -= 1.8;
    state.rollVel += (lateralSpeed >= 0 ? 1 : -1) * 1.4;
  }

  // Spring-damper integration (stiff arcade suspension feel)
  const kAng = 65;
  const dAng = 10;
  state.pitchVel += ((targetPitch - state.pitch) * kAng - state.pitchVel * dAng) * safeDt;
  state.pitch = Math.max(-0.22, Math.min(0.22, state.pitch + state.pitchVel * safeDt));

  state.rollVel += ((targetRoll - state.roll) * kAng - state.rollVel * dAng) * safeDt;
  state.roll = Math.max(-0.24, Math.min(0.24, state.roll + state.rollVel * safeDt));

  const kVeh = car.grounded ? 95 : 42;
  const dVeh = car.grounded ? 14 : 8.5;
  state.vehiclePitchVel += ((targetVehiclePitch - state.vehiclePitch) * kVeh - state.vehiclePitchVel * dVeh) * safeDt;
  state.vehiclePitch = Math.max(-0.52, Math.min(0.54, state.vehiclePitch + state.vehiclePitchVel * safeDt));

  state.vehicleRollVel += ((targetVehicleRoll - state.vehicleRoll) * kVeh - state.vehicleRollVel * dVeh) * safeDt;
  state.vehicleRoll = Math.max(-0.42, Math.min(0.42, state.vehicleRoll + state.vehicleRollVel * safeDt));

  // Airborne suspension droop (+0.07), grounded target = 0
  const targetBounce = car.grounded ? 0 : 0.07;
  const kBounce = 110;
  const dBounce = 13;
  state.bounceVel += ((targetBounce - state.bounceY) * kBounce - state.bounceVel * dBounce) * safeDt;
  state.bounceY = Math.max(-0.32, Math.min(0.22, state.bounceY + state.bounceVel * safeDt));

  state.prevSpeed = forwardSpeed;
  state.prevHeading = car.heading;
  state.prevGrounded = car.grounded;
  state.prevArmor = car.armor;
  state.prevVz = car.vz;
}
