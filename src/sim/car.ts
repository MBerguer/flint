import { COLLIDE, DRIVE, WEAPON } from '../data/tuning';
import { projectOnTrack, type TrackGeometry } from './track';
import { createLapData, type LapData, type InputState, type Vec2 } from './types';

export interface CarState {
  pos: Vec2;
  vel: Vec2;
  vz: number;
  z: number;
  heading: number;
  grounded: boolean;
  armor: number;
  charges: number;
  /** Lap bookkeeping: completed laps, progress along the centerline, wrong-way flag (DESIGN.md D6). */
  lap: LapData;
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
    lap: createLapData(),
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

  // D5.4: road edge rails — collide when the projectOnTrack lateral offset leaves the road. Reflect the velocity
  // component into the rail with the restitution, lose the speed fraction, and keep the car from crossing.
  const proj = projectOnTrack(track, car.pos);
  const rail = track.samples[proj.index]!;
  const railLimit = rail.width / 2;
  if (!proj.gap && Math.abs(proj.lateral) > railLimit) {
    const reflected = -lateralComp * COLLIDE.RAIL_RESTITUTION;
    car.vel.x = forwardComp * forward.x + reflected * right.x;
    car.vel.y = forwardComp * forward.y + reflected * right.y;
    const loss = 1 - COLLIDE.RAIL_SPEED_LOSS;
    car.vel.x *= loss;
    car.vel.y *= loss;
    const lateral = Math.max(-railLimit, Math.min(railLimit, proj.lateral));
    const delta = proj.lateral - lateral;
    car.pos.x -= delta * right.x;
    car.pos.y -= delta * right.y;
  }
}

/**
 * Car-to-car collisions of task T011: circle colliders of radius COLLIDE.CAR_RADIUS, impulse exchange with
 * restitution COLLIDE.CAR_RESTITUTION and positional separation. Equal masses, so a car hit from behind gains speed
 * (the original's bump boost) while the impact loses speed on both cars.
 */
export function resolveCarCollisions(cars: CarState[]): void {
  const minDist = COLLIDE.CAR_RADIUS * 2;
  for (let i = 0; i < cars.length; i += 1) {
    for (let j = i + 1; j < cars.length; j += 1) {
      const a = cars[i]!;
      const b = cars[j]!;
      const dx = b.pos.x - a.pos.x;
      const dy = b.pos.y - a.pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist >= minDist || dist <= 0) continue;
      const n = { x: dx / dist, y: dy / dist };
      const va = a.vel.x * n.x + a.vel.y * n.y;
      const vb = b.vel.x * n.x + b.vel.y * n.y;
      const vn = vb - va;
      if (vn > 0) continue;
      const impulse = (-(1 + COLLIDE.CAR_RESTITUTION) * vn) / 2;
      a.vel.x -= impulse * n.x;
      a.vel.y -= impulse * n.y;
      b.vel.x += impulse * n.x;
      b.vel.y += impulse * n.y;
      const push = (minDist - dist) / 2;
      a.pos.x -= n.x * push;
      a.pos.y -= n.y * push;
      b.pos.x += n.x * push;
      b.pos.y += n.y * push;
    }
  }
}

/** One fixed simulation step of the race: the forces of every car, then the car-to-car collisions. */
export function stepCars(cars: CarState[], inputs: InputState[], track: TrackGeometry, dt: number): void {
  for (let i = 0; i < cars.length; i += 1) {
    stepCar(cars[i]!, inputs[i]!, track, dt);
  }
  resolveCarCollisions(cars);
}
