import { DRIVE, WEAPON } from '../data/tuning';
import type { TrackGeometry } from './track';
import type { InputState, Vec2 } from './types';

export interface CarState {
  pos: Vec2;
  vel: Vec2;
  vz: number;
  z: number;
  heading: number;
  grounded: boolean;
  armor: number;
  charges: number;
}

export interface CarSpawn {
  pos: Vec2;
  z: number;
  heading: number;
}

export function createCar(spawn: CarSpawn): CarState {
  return {
    pos: { x: spawn.pos.x, y: spawn.pos.y },
    vel: { x: 0, y: 0 },
    vz: 0,
    z: spawn.z,
    heading: spawn.heading,
    grounded: true,
    armor: WEAPON.ARMOR,
    charges: WEAPON.CHARGE,
  };
}

export function carSpeed(car: CarState): number {
  return Math.hypot(car.vel.x, car.vel.y);
}

const TWO_PI = Math.PI * 2;

function wrapHeading(heading: number): number {
  const wrapped = ((heading % TWO_PI) + TWO_PI) % TWO_PI;
  return wrapped;
}

export function stepCar(car: CarState, input: InputState, track: TrackGeometry, dt: number): void {
  const speed = carSpeed(car);
  const highTurnRate = speed > DRIVE.VMAX * 0.7 ? DRIVE.TURN_RATE_HIGH_SPEED : DRIVE.TURN_RATE;
  const hard = input.hardTurn ? DRIVE.HARD_TURN_MULT : 1;
  const rate = highTurnRate * input.steer * hard;

  const heading = car.heading;
  const forward = { x: Math.cos(heading), y: Math.sin(heading) };
  const right = { x: -forward.y, y: forward.x };

  const delta = rate * dt;
  const cosDelta = Math.cos(delta);
  const sinDelta = Math.sin(delta);
  const vx = car.vel.x;
  const vy = car.vel.y;
  car.vel.x = vx * cosDelta - vy * sinDelta;
  car.vel.y = vx * sinDelta + vy * cosDelta;
  car.heading = wrapHeading(heading + delta);

  let thrust = 0;
  if (input.throttle > 0) thrust = DRIVE.ACCEL * input.throttle * (input.hardTurn ? 1 - DRIVE.HARD_TURN_COST : 1);
  let accel = -DRIVE.DRAG * speed;
  if (input.throttle > 0) accel += thrust;
  else if (input.throttle < 0) accel = -DRIVE.BRAKE;

  car.vel.x += forward.x * accel * dt;
  car.vel.y += forward.y * accel * dt;
  car.pos.x += car.vel.x * dt;
  car.pos.y += car.vel.y * dt;

  const v = Math.hypot(car.vel.x, car.vel.y);
  if (v > DRIVE.VMAX) {
    const scale = DRIVE.VMAX / v;
    car.vel.x *= scale;
    car.vel.y *= scale;
  }

  const forwardComp = car.vel.x * forward.x + car.vel.y * forward.y;
  const lateralComp = car.vel.x * right.x + car.vel.y * right.y;
  const lateral = lateralComp * Math.exp(-DRIVE.GRIP * DRIVE.GRIP_ASPHALT * dt);
  car.vel.x = forwardComp * forward.x + lateral * right.x;
  car.vel.y = forwardComp * forward.y + lateral * right.y;

  car.grounded = true;
  car.vz = 0;
}
