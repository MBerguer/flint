import { COLLIDE, DRIVE, JUMP, PLATEAU_BASE, WEAPON } from '../data/tuning';
import { projectOnTrack, type TrackGeometry } from './track';
import { findSafeRespawnSample } from './trackStateMachine';
import { createLapData, type LapData, type InputState, type Vec2 } from './types';
import type { CarPhysicsStats } from './stats';
import type { CarModelType } from '../render/carMesh';

export interface CarState {
  pos: Vec2;
  vel: Vec2;
  vz: number;
  z: number;
  heading: number;
  grounded: boolean;
  armor: number;
  maxArmor?: number;
  charges: number;
  forwardCharges: number;
  dropCharges: number;
  boostCharges: number;
  maxForwardCharges?: number;
  maxDropCharges?: number;
  maxBoostCharges?: number;
  boostTimer: number;
  fireCooldown: number;
  dropCooldown: number;
  respawnTimer: number;
  /** Post-respawn brief invulnerability blink timer (seconds). */
  invulnTimer?: number;
  /** Spin-out timer when hit by mines or oil slicks (seconds). */
  spinTimer?: number;
  kills: number;
  money: number;
  model?: CarModelType;
  stats?: CarPhysicsStats;
  /** Cached nearest track sample index so projections stay locked to the current branch on overpasses/hairpins. */
  trackIndex?: number;
  /** True while airborne after leaving a gap lip so falling short below the deck plummets into the void. */
  wasOverGap?: boolean;
  /** Ground elevation under the car (world units), updated every sim tick for accurate shadow & jump height. */
  groundZ?: number;
  /** Signed road pitch along the car's heading (radians, + = climbing ramp, - = descending). */
  roadSlope?: number;
  /** Signed road roll across the car's body when crossing a ramp at an angle (radians). */
  roadRoll?: number;
  /** Lap bookkeeping: completed laps, progress along the centerline, wrong-way flag (DESIGN.md D6). */
  lap: LapData;
}

export interface CarSpawn {
  pos: Vec2;
  z: number;
  heading: number;
}

export function createCar(spawn: CarSpawn, model?: CarModelType, stats?: CarPhysicsStats): CarState {
  return {
    pos: { x: spawn.pos.x, y: spawn.pos.y },
    vel: { x: 0, y: 0 },
    vz: 0,
    z: spawn.z,
    heading: spawn.heading,
    grounded: true,
    armor: 300,
    maxArmor: 300,
    charges: 7,
    forwardCharges: 7,
    dropCharges: 7,
    boostCharges: 7,
    maxForwardCharges: 7,
    maxDropCharges: 7,
    maxBoostCharges: 7,
    boostTimer: 0,
    fireCooldown: 0,
    dropCooldown: 0,
    respawnTimer: 0,
    kills: 0,
    money: 0,
    model,
    stats,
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
  if (car.armor <= 0) {
    car.vel.x = 0;
    car.vel.y = 0;
    car.vz = 0;
    return;
  }
  if ((car.invulnTimer ?? 0) > 0) {
    car.invulnTimer = Math.max(0, car.invulnTimer! - dt);
  }
  const spinning = (car.spinTimer ?? 0) > 0;
  if (spinning) {
    car.spinTimer = Math.max(0, car.spinTimer! - dt);
    car.heading = wrapHeading(car.heading + 11 * dt);
    car.vel.x *= Math.exp(-2.2 * dt);
    car.vel.y *= Math.exp(-2.2 * dt);
    car.pos.x += car.vel.x * dt;
    car.pos.y += car.vel.y * dt;
  } else {
    const speed = carSpeed(car);
    const airFactor = car.grounded ? 1.0 : 0.2;
    const vmax = car.stats?.vmax ?? DRIVE.VMAX;
    const baseTurn = car.stats?.turnRate ?? DRIVE.TURN_RATE;
    const highTurn = car.stats?.turnRateHigh ?? DRIVE.TURN_RATE_HIGH_SPEED;
    const highTurnRate = speed > vmax * 0.7 ? highTurn : baseTurn;
    const hard = input.hardTurn ? DRIVE.HARD_TURN_MULT : 1;
    const rate = highTurnRate * input.steer * hard * airFactor;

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
    const maxAccel = car.stats?.accel ?? DRIVE.ACCEL;
    if (car.grounded && input.throttle > 0) {
      thrust = maxAccel * input.throttle * (input.hardTurn ? 1 - DRIVE.HARD_TURN_COST : 1);
    }
    const dragFactor = car.grounded ? DRIVE.DRAG : DRIVE.DRAG * 0.12;
    let accel = -dragFactor * speed;
    if (car.grounded && input.throttle > 0) accel += thrust;
    else if (car.grounded && input.throttle < 0) accel = -DRIVE.BRAKE;

    car.vel.x += forward.x * accel * dt;
    car.vel.y += forward.y * accel * dt;
    car.pos.x += car.vel.x * dt;
    car.pos.y += car.vel.y * dt;

    const v = Math.hypot(car.vel.x, car.vel.y);
    const effectiveVmax = car.boostTimer > 0 ? vmax * JUMP.NITRO_VMAX_MULT : vmax;
    if (v > effectiveVmax) {
      const scale = effectiveVmax / v;
      car.vel.x *= scale;
      car.vel.y *= scale;
    }

    const forwardComp = car.vel.x * forward.x + car.vel.y * forward.y;
    const lateralComp = car.vel.x * right.x + car.vel.y * right.y;
    // Planet surface grip (Nho ice, Bogmire mud, Drakonis/Inferno stone) + vehicle chassis advantages
    const tid = track.def.id;
    let surfaceGrip = DRIVE.GRIP_ASPHALT;
    if (tid.startsWith('nho')) {
      surfaceGrip = car.model === 'havac' ? 0.88 : 0.45;
    } else if (tid.startsWith('bogmire')) {
      surfaceGrip = car.model === 'battleTrak' ? 1.0 : car.model === 'havac' ? 0.95 : 0.72;
    } else if (tid.startsWith('drakonis') || tid.startsWith('inferno')) {
      surfaceGrip = DRIVE.GRIP_STONE;
    }
    const modelGrip = car.stats?.gripMult ?? 1.0;
    // Crisp arcade turn-in on normal steer; controlled slide on hardTurn/drift
    const driftFactor = input.hardTurn ? 0.55 : (Math.abs(input.steer) > 0.15 ? 0.88 : 1.0);
    const gripRate = car.grounded ? DRIVE.GRIP * surfaceGrip * modelGrip * driftFactor : 0.5;
    const lateral = lateralComp * Math.exp(-gripRate * dt);
    car.vel.x = forwardComp * forward.x + lateral * right.x;
    car.vel.y = forwardComp * forward.y + lateral * right.y;
  }

  // Track height, slope and jump physics per DESIGN.md 5.3 — use trackIndex hint so crossings never snap branches
  const proj = projectOnTrack(track, car.pos, car.trackIndex);
  car.trackIndex = proj.index;
  const rail = track.samples[proj.index]!;
  const sampleCount = track.samples.length;
  const prevSmp = track.samples[(proj.index - 3 + sampleCount) % sampleCount]!;
  const nextSmp = track.samples[(proj.index + 3) % sampleCount]!;
  const backSmp = track.samples[(proj.index - 6 + sampleCount) % sampleCount]!;
  // Prevent front/rear axle from sinking into concave ramp bases (skip across sheer cliffDrops!)
  const crossesCliff = Boolean(
    rail.cliffDrop ||
      track.samples[(proj.index - 1 + sampleCount) % sampleCount]?.cliffDrop ||
      track.samples[(proj.index - 2 + sampleCount) % sampleCount]?.cliffDrop ||
      track.samples[(proj.index + 1) % sampleCount]?.cliffDrop ||
      track.samples[(proj.index + 2) % sampleCount]?.cliffDrop,
  );
  const chordZ = !proj.gap && !prevSmp.gap && !nextSmp.gap && !crossesCliff ? (prevSmp.z + nextSmp.z) * 0.5 : proj.z;
  const maxAxleZ = !proj.gap && !prevSmp.gap && !nextSmp.gap ? Math.max(proj.z, chordZ) : proj.z;
  const roadZ = PLATEAU_BASE + maxAxleZ;
  car.groundZ = roadZ;

  // Compute smoothed track slope along & across the car's heading for realistic ramp pitch/roll & crest launch
  const ds = Math.hypot(nextSmp.pos.x - prevSmp.pos.x, nextSmp.pos.y - prevSmp.pos.y);
  const trackSlope =
    !proj.gap && !prevSmp.gap && !nextSmp.gap && !crossesCliff && ds > 0.5
      ? Math.atan2(nextSmp.z - prevSmp.z, ds)
      : 0;
  const backDs = Math.hypot(prevSmp.pos.x - backSmp.pos.x, prevSmp.pos.y - backSmp.pos.y);
  const prevTrackSlope = !backSmp.gap && !prevSmp.gap && backDs > 0.5 ? Math.atan2(prevSmp.z - backSmp.z, backDs) : 0;
  const relAngle = car.heading - rail.heading;
  car.roadSlope = trackSlope * Math.cos(relAngle);
  car.roadRoll = trackSlope * Math.sin(relAngle);

  // Check if car just crossed a micro-rampita / one-way cliff launch lip
  const hitRampLip = Boolean(
    rail.rampLip ||
      track.samples[(proj.index - 1 + sampleCount) % sampleCount]?.rampLip,
  );
  const hitCliffDrop = Boolean(
    rail.cliffDrop ||
      track.samples[(proj.index - 1 + sampleCount) % sampleCount]?.cliffDrop,
  );
  const gapAhead = Boolean(
    track.samples[(proj.index + 1) % sampleCount]?.gap ||
      track.samples[(proj.index + 2) % sampleCount]?.gap,
  );

  if (car.grounded) {
    const signedFwdSpeed = car.vel.x * Math.cos(rail.heading) + car.vel.y * Math.sin(rail.heading);
    const fwdSpeed = Math.max(0, signedFwdSpeed);
    const nitroVzBonus = car.boostTimer > 0 ? 3.6 : 0;
    // One-way cliff wall enforcement: driving in reverse against a sheer cliff step blocks the car!
    if (hitCliffDrop && signedFwdSpeed < -1.0 && car.z < roadZ - 0.9) {
      const tx = Math.cos(rail.heading);
      const ty = Math.sin(rail.heading);
      car.pos.x += tx * 1.2;
      car.pos.y += ty * 1.2;
      car.vel.x = tx * Math.abs(signedFwdSpeed) * 0.25;
      car.vel.y = ty * Math.abs(signedFwdSpeed) * 0.25;
      car.vz = 0;
    } else if (car.vz > 0) {
      car.grounded = false;
    } else if (proj.gap || (hitRampLip && gapAhead)) {
      // Launch off gap micro-rampita: pitch + calibrated arcade arc + nitro flight boost!
      car.grounded = false;
      car.wasOverGap = true;
      const rampVz = prevTrackSlope > 0.04 ? fwdSpeed * Math.sin(prevTrackSlope) * 1.2 : 0;
      const speedArcVz = fwdSpeed >= 18 ? Math.min(17.2, 14.2 + (fwdSpeed - 18) * 0.22) + nitroVzBonus : 0;
      car.vz = Math.max(car.vz, rampVz, speedArcVz);
    } else if (hitCliffDrop && fwdSpeed >= 12) {
      // Launch cleanly off a one-way SNES cliff drop over the perpendicular lower road!
      car.grounded = false;
      const cliffVz = Math.min(11.5, 5.2 + fwdSpeed * 0.12);
      car.vz = Math.max(car.vz, cliffVz + nitroVzBonus);
    } else if (hitRampLip && fwdSpeed >= 20) {
      // Launch off SNES micro-rampita right before an X-intersection: real airtime over the crossing!
      car.grounded = false;
      const baseRampVz = Math.min(13.8, 9.6 + (fwdSpeed - 20) * 0.14);
      car.vz = Math.max(car.vz, baseRampVz + nitroVzBonus);
    } else if (
      prevTrackSlope > 0.11 &&
      (trackSlope < -0.04 || (prevTrackSlope > 0.2 && trackSlope < prevTrackSlope - 0.14)) &&
      fwdSpeed >= JUMP.CREST_LAUNCH
    ) {
      // Authentic SNES arcade airtime when cresting a hill/bump!
      car.grounded = false;
      car.vz = Math.min(7.8, fwdSpeed * Math.sin(prevTrackSlope) * 0.65) + nitroVzBonus * 0.5;
    } else {
      car.z = roadZ;
      car.vz = 0;
      car.wasOverGap = false;
    }
  } else {
    const overDeck = !proj.gap && Math.abs(proj.lateral) <= rail.width / 2;
    if (!overDeck) car.wasOverGap = true;
    car.vz -= JUMP.GRAVITY * dt;
    car.z += car.vz * dt;
    if (car.z <= 0) {
      const fallDamage = 100; // tuned: RESEARCH line 497, no number given
      car.armor = Math.max(0, car.armor - fallDamage);
      // Respawn safely on a verified non-gap centerline sample with full runway (zero edge death-loops!)
      const safe = findSafeRespawnSample(track, proj.index);
      const safeRail = safe.sample;
      car.trackIndex = safe.index;
      car.pos.x = safeRail.pos.x;
      car.pos.y = safeRail.pos.y;
      car.z = PLATEAU_BASE + safeRail.z;
      car.heading = safeRail.heading;
      car.vz = 0;
      car.grounded = true;
      car.wasOverGap = false;
      car.spinTimer = 0;
      car.vel.x = 0;
      car.vel.y = 0;
    } else if (overDeck && car.z <= roadZ) {
      if (!car.wasOverGap || car.z >= roadZ - 2.2) {
        // Clean landing on top of the plateau deck!
        car.z = roadZ;
        car.grounded = true;
        car.wasOverGap = false;
        car.vz = 0;
        const retention = car.stats?.landingSpeedRetention ?? 0.92;
        car.vel.x *= retention;
        car.vel.y *= retention;
      } else {
        // Fell short below the deck lip after crossing a gap — hit the cliff wall and plummet into the void!
        car.vel.x *= 0.15;
        car.vel.y *= 0.15;
      }
    }
  }

  // D5.4: road edge rails — inset by planet curb thickness so cars never clip into wide borders (e.g. Drakonis claws).
  // Airborne cars that jump over the curb lip (>= roadZ + 0.45) or are already off-deck fly off the track into the void!
  const tidRail = track.def.id;
  const curbInset = tidRail.startsWith('drakonis')
    ? 1.55
    : /^(chem6|bogmire|newMojave|nho|inferno)/.test(tidRail)
      ? 1.15
      : 0;
  const railLimit = Math.max(2.0, rail.width / 2 - curbInset);
  const clearsCurbWall = !car.grounded && (car.wasOverGap || car.z >= roadZ + 0.45);
  if (!proj.gap && !clearsCurbWall && Math.abs(proj.lateral) > railLimit) {
    const railTx = Math.cos(rail.heading);
    const railTy = Math.sin(rail.heading);
    const railNx = -railTy;
    const railNy = railTx;

    const clampedLateral = Math.max(-railLimit, Math.min(railLimit, proj.lateral));
    const delta = proj.lateral - clampedLateral;
    car.pos.x -= delta * railNx;
    car.pos.y -= delta * railNy;

    const vTan = car.vel.x * railTx + car.vel.y * railTy;
    let vNorm = car.vel.x * railNx + car.vel.y * railNy;
    const pushingOutward = (proj.lateral > 0 && vNorm > 0) || (proj.lateral < 0 && vNorm < 0);
    if (pushingOutward) {
      vNorm = -vNorm * COLLIDE.RAIL_RESTITUTION;
    }
    const loss = 1 - COLLIDE.RAIL_SPEED_LOSS;
    car.vel.x = (vTan * railTx + vNorm * railNx) * loss;
    car.vel.y = (vTan * railTy + vNorm * railNy) * loss;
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
      if (a.armor <= 0 || b.armor <= 0) continue;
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

      const hitSpeed = -vn;
      if (hitSpeed > 1) {
        const ramDamage = Math.round(hitSpeed * 1.5); // tuned: RESEARCH line 496, no number given
        if ((a.invulnTimer ?? 0) <= 0) a.armor = Math.max(0, a.armor - ramDamage);
        if ((b.invulnTimer ?? 0) <= 0) b.armor = Math.max(0, b.armor - ramDamage);
      }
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
