import { TILE, projectOnTrack, type TrackGeometry, type TrackSample } from './track';
import type { CarState } from './car';
import type { InputState, Vec2 } from './types';

function sampleAhead(track: TrackGeometry, s: number, ahead: number): TrackSample {
  const samples = track.samples;
  const targetS = (((s + ahead) % track.length) + track.length) % track.length;
  let j = 0;
  while (j < samples.length && samples[j]!.s < targetS - 1e-9) j += 1;
  if (j >= samples.length) j = 0;
  return samples[j]!;
}

/**
 * Competitive AI with per-rival racing lines, deterministic section weaving, active overtaking around
 * cars ahead, side-by-side pack spacing, and tactical weapon/mine/boost usage (100% pure & deterministic).
 */
export function autopilotInput(
  car: CarState,
  track: TrackGeometry,
  cars?: CarState[],
  carIndex?: number,
): InputState {
  if (car.armor <= 0) {
    return { throttle: 0, steer: 0, fire: false, drop: false, boost: false, hardTurn: false };
  }

  const idx = carIndex ?? (cars ? Math.max(0, cars.indexOf(car)) : 0);
  const proj = projectOnTrack(track, car.pos, car.trackIndex);
  const aheadSmp = sampleAhead(track, proj.s, 0.9 * TILE);
  const maxSafeLat = Math.max(1.2, aheadSmp.width / 2 - 2.4);

  // Per-rival racing line & deterministic weaving so rivals never drive in a robotic conga line
  let targetLat = 0;
  if (idx === 1) {
    // Rip: aggressive inside-left lane with rhythmic section shifts
    targetLat = 2.0 + Math.sin(proj.s * 0.017 + car.lap.lap * 1.9 + 1.1) * 1.6;
  } else if (idx === 2) {
    // Shred: wide outside-right drifter
    targetLat = -2.0 + Math.sin(proj.s * 0.015 + car.lap.lap * 2.3 + 3.4) * 1.8;
  } else if (idx >= 3) {
    // Planet Boss: dynamic sweeping line hunting apexes
    targetLat = Math.sin(proj.s * 0.021 + car.lap.lap * 1.4 + 5.0) * 2.6;
  }

  // Active overtaking & wheel-to-wheel spacing around live rivals
  const fwdX = Math.cos(car.heading);
  const fwdY = Math.sin(car.heading);
  const leftX = -fwdY;
  const leftY = fwdX;

  let fire = false;
  let drop = false;
  let boost = false;

  if (cars && cars.length > 1) {
    const inStartStretch = car.lap.lap === 0 && proj.s < 90;
    for (const other of cars) {
      if (other === car || other.armor <= 0) continue;
      const dx = other.pos.x - car.pos.x;
      const dy = other.pos.y - car.pos.y;
      const dist = Math.hypot(dx, dy);
      if (dist > 34) continue;

      const relFwd = dx * fwdX + dy * fwdY;
      const relLeft = dx * leftX + dy * leftY;

      // Overtake car blocking directly ahead by swinging to the side with more track clearance
      if (relFwd > 2.5 && relFwd < 24 && Math.abs(relLeft) < 3.6) {
        const roomLeft = maxSafeLat - proj.lateral;
        const roomRight = maxSafeLat + proj.lateral;
        const passDir = relLeft >= 0
          ? (roomRight > 2.2 ? -1 : 1)
          : (roomLeft > 2.2 ? 1 : -1);
        targetLat = proj.lateral + passDir * 3.4;
      } else if (Math.abs(relFwd) <= 5 && Math.abs(relLeft) < 4.2) {
        // Wheel-to-wheel spacing
        targetLat += relLeft >= 0 ? -1.4 : 1.4;
      }

      const angle = Math.atan2(dy, dx);
      const angleDiff = Math.abs(((angle - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

      // Fire forward weapons when a live rival is in gun sights
      if (!inStartStretch && dist < 32 && angleDiff < 0.3) {
        fire = true;
      }

      // Drop mines/oil when pursued closely from behind
      if (!inStartStretch && dist < 16 && Math.abs(angleDiff - Math.PI) < 0.42) {
        drop = true;
      }
    }
  }

  targetLat = Math.max(-maxSafeLat, Math.min(maxSafeLat, targetLat));
  const nx = -Math.sin(aheadSmp.heading);
  const ny = Math.cos(aheadSmp.heading);
  const target: Vec2 = {
    x: aheadSmp.pos.x + nx * targetLat,
    y: aheadSmp.pos.y + ny * targetLat,
  };

  const desired = Math.atan2(target.y - car.pos.y, target.x - car.pos.x);
  const error = ((desired - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const steer = Math.max(-1, Math.min(1, error * 2.2));
  // Slight deterministic speed variation per rival so packs separate & battle organically
  const paceFactor = idx === 0 ? 1.0 : idx === 3 ? 1.0 : idx === 1 ? 0.97 : 0.95;
  const throttle = Math.max(0.45, (1 - Math.abs(error) * 0.65) * paceFactor);
  const hardTurn = Math.abs(error) > 0.5;

  if (cars && cars.length > 1 && Math.abs(error) < 0.14 && car.boostCharges > 0 && Math.hypot(car.vel.x, car.vel.y) > 25) {
    boost = true;
  }

  return { throttle, steer, fire, drop, boost, hardTurn };
}
