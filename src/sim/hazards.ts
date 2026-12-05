import type { Vec2 } from './types';
import type { CarState } from './car';
import type { SimEvent } from './events';

export interface SurfaceHazard {
  id: number;
  kind: 'slime' | 'turbo' | 'water' | 'oil' | 'snow' | 'lava' | 'reverse_turbo' | 'warp';
  pos: Vec2;
  z: number;
  heading?: number;
  radius: number;
  /** Destination for 'warp' entry teleporters (undefined on exit-only markers). */
  targetPos?: Vec2;
  targetZ?: number;
  targetHeading?: number;
}

export interface HazardCooldown {
  carIndex: number;
  hazardId: number;
  timer: number;
}

export function createSlimePuddle(id: number, pos: Vec2, z: number): SurfaceHazard {
  return { id, kind: 'slime', pos, z, radius: 2.2 };
}

export function createWaterPuddle(id: number, pos: Vec2, z: number): SurfaceHazard {
  return { id, kind: 'water', pos, z, radius: 2.3 };
}

export function createOilPuddle(id: number, pos: Vec2, z: number): SurfaceHazard {
  return { id, kind: 'oil', pos, z, radius: 2.3 };
}

export function createSnowBank(id: number, pos: Vec2, z: number): SurfaceHazard {
  return { id, kind: 'snow', pos, z, radius: 2.4 };
}

export function createLavaPool(id: number, pos: Vec2, z: number): SurfaceHazard {
  return { id, kind: 'lava', pos, z, radius: 2.3 };
}

export function createReverseTurboArrow(id: number, pos: Vec2, z: number, heading: number): SurfaceHazard {
  return { id, kind: 'reverse_turbo', pos, z, heading, radius: 2.4 };
}

export function createTurboArrow(id: number, pos: Vec2, z: number, heading: number): SurfaceHazard {
  return { id, kind: 'turbo', pos, z, heading, radius: 2.4 };
}

export function createWarpPad(
  id: number,
  pos: Vec2,
  z: number,
  targetPos?: Vec2,
  targetZ?: number,
  targetHeading?: number,
): SurfaceHazard {
  return { id, kind: 'warp', pos, z, radius: 2.3, targetPos, targetZ, targetHeading };
}

export function stepHazards(
  hazards: SurfaceHazard[],
  cars: CarState[],
  cooldowns: Map<string, number>,
  dt: number,
  events: SimEvent[],
): void {
  // Decrement cooldowns
  for (const [key, time] of cooldowns.entries()) {
    if (time <= dt) cooldowns.delete(key);
    else cooldowns.set(key, time - dt);
  }

  for (let cIdx = 0; cIdx < cars.length; cIdx++) {
    const car = cars[cIdx]!;
    if (!car.grounded) continue;

    for (const h of hazards) {
      const d = Math.hypot(car.pos.x - h.pos.x, car.pos.y - h.pos.y);
      if (d > h.radius) continue;

      if (h.kind === 'slime') {
        // Slime slows standard cars to a crawl; Battle Trak treads & Havac hover resist it
        const drag = car.model === 'havac' ? 0.96 : car.model === 'battleTrak' ? 0.93 : 0.85;
        car.vel.x *= Math.pow(drag, dt * 60);
        car.vel.y *= Math.pow(drag, dt * 60);
      } else if (h.kind === 'snow') {
        // Snow banks heavily decelerate all vehicles, including Havac
        car.vel.x *= Math.pow(0.82, dt * 60);
        car.vel.y *= Math.pow(0.82, dt * 60);
      } else if (h.kind === 'water') {
        // Havac hovers cleanly over water puddles; other cars hydroplane & spin slightly
        if (car.model !== 'havac') {
          const cdKey = `${cIdx}-${h.id}`;
          if (!cooldowns.has(cdKey)) {
            cooldowns.set(cdKey, 1.2);
            car.vel.x *= 0.6;
            car.vel.y *= 0.6;
            car.heading += 0.8;
            car.spinTimer = Math.max(car.spinTimer ?? 0, 0.35);
            events.push({ type: 'spin_out', carIndex: cIdx });
          }
        }
      } else if (h.kind === 'oil') {
        // Battle Trak and Havac are immune to oil slicks
        const isImmune = car.model === 'battleTrak' || car.model === 'havac';
        if (!isImmune) {
          const cdKey = `${cIdx}-${h.id}`;
          if (!cooldowns.has(cdKey)) {
            cooldowns.set(cdKey, 1.2);
            car.vel.x *= 0.5;
            car.vel.y *= 0.5;
            car.heading += 1.4;
            car.spinTimer = Math.max(car.spinTimer ?? 0, 0.7);
            events.push({ type: 'spin_out', carIndex: cIdx });
          }
        }
      } else if (h.kind === 'lava') {
        // Molten lava damages armor and decelerates the vehicle
        car.vel.x *= Math.pow(0.85, dt * 60);
        car.vel.y *= Math.pow(0.85, dt * 60);
        const cdKey = `${cIdx}-${h.id}`;
        if (!cooldowns.has(cdKey)) {
          cooldowns.set(cdKey, 0.5);
          car.armor = Math.max(0, car.armor - 40);
          events.push({ type: 'hit', carIndex: cIdx });
        }
      } else if (h.kind === 'reverse_turbo') {
        const cdKey = `${cIdx}-${h.id}`;
        if (!cooldowns.has(cdKey)) {
          cooldowns.set(cdKey, 1.5);
          const boostHeading = (h.heading ?? car.heading) + Math.PI; // Launch backwards
          const boostMag = 35;
          car.vel.x += Math.cos(boostHeading) * boostMag;
          car.vel.y += Math.sin(boostHeading) * boostMag;
          events.push({ type: 'nitro_boost', carIndex: cIdx });
        }
      } else if (h.kind === 'turbo') {
        const cdKey = `${cIdx}-${h.id}`;
        if (!cooldowns.has(cdKey)) {
          cooldowns.set(cdKey, 1.5); // 1.5s cooldown
          const boostHeading = h.heading ?? car.heading;
          const boostMag = 35;
          car.vel.x += Math.cos(boostHeading) * boostMag;
          car.vel.y += Math.sin(boostHeading) * boostMag;
          car.boostTimer = Math.max(car.boostTimer, 0.45);
          events.push({ type: 'nitro_boost', carIndex: cIdx });
        }
      } else if (h.kind === 'warp' && h.targetPos) {
        const cdKey = `warp-${cIdx}`;
        if (!cooldowns.has(cdKey)) {
          cooldowns.set(cdKey, 2.2);
          const speed = Math.max(22, Math.hypot(car.vel.x, car.vel.y));
          const outHeading = h.targetHeading ?? car.heading;
          car.pos.x = h.targetPos.x;
          car.pos.y = h.targetPos.y;
          car.z = h.targetZ ?? car.z;
          car.heading = outHeading;
          car.vel.x = Math.cos(outHeading) * speed;
          car.vel.y = Math.sin(outHeading) * speed;
          car.trackIndex = undefined;
          car.boostTimer = Math.max(car.boostTimer, 0.35);
          events.push({ type: 'nitro_boost', carIndex: cIdx });
        }
      }
    }
  }
}
