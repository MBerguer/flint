import type { CarState } from '../sim/car';

/**
 * Presentation-only spring-damper visual physics state per car.
 * Purely derived from sim deltas — never mutates `src/sim/` state.
 */
export interface CarVisualPhysicsState {
  prevSpeed: number;
  prevGrounded: boolean;
  prevArmor: number;
  prevVz: number;
  /** Forward/back tilt in radians (+ = nose up on accel/boost, - = nose dive on brake). */
  pitch: number;
  pitchVel: number;
  /** Side-to-side body roll in radians during cornering/drifting. */
  roll: number;
  rollVel: number;
  /** Vertical suspension compression offset in world units (negative = squashed down). */
  bounceY: number;
  bounceVel: number;
  /** Current lateral slip speed (world units/s), used for skid marks & front wheel angle. */
  lateralSpeed: number;
  /** Base Y position of `bodyGroup` before visual bounce is applied. */
  baseBodyY: number;
  initialized: boolean;
}

export function createCarVisualPhysics(baseBodyY = 0): CarVisualPhysicsState {
  return {
    prevSpeed: 0,
    prevGrounded: true,
    prevArmor: 300,
    prevVz: 0,
    pitch: 0,
    pitchVel: 0,
    roll: 0,
    rollVel: 0,
    bounceY: 0,
    bounceVel: 0,
    lateralSpeed: 0,
    baseBodyY,
    initialized: false,
  };
}

/**
 * Advances the spring-damper chassis roll, pitch, and vertical suspension bounce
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
  state.lateralSpeed = lateralSpeed;

  if (!state.initialized) {
    state.prevSpeed = forwardSpeed;
    state.prevGrounded = car.grounded;
    state.prevArmor = car.armor;
    state.prevVz = car.vz;
    state.initialized = true;
    return;
  }

  // 1. Longitudinal acceleration -> pitch target (nose up under throttle/boost, dip under braking)
  const longAccel = (forwardSpeed - state.prevSpeed) / safeDt;
  const boostPitch = car.boostTimer > 0 ? 0.08 : 0;
  const targetPitch = Math.max(-0.14, Math.min(0.16, longAccel * 0.0045 + boostPitch));

  // 2. Lateral drift velocity -> body roll target (leans outward in corners)
  const targetRoll = Math.max(-0.18, Math.min(0.18, lateralSpeed * 0.014));

  // 3. Suspension impulse on jump landing or combat/ram damage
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

  const kBounce = 110;
  const dBounce = 13;
  state.bounceVel += (-state.bounceY * kBounce - state.bounceVel * dBounce) * safeDt;
  state.bounceY = Math.max(-0.32, Math.min(0.22, state.bounceY + state.bounceVel * safeDt));

  state.prevSpeed = forwardSpeed;
  state.prevGrounded = car.grounded;
  state.prevArmor = car.armor;
  state.prevVz = car.vz;
}
