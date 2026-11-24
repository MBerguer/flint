import { TILE, projectOnTrack, type TrackGeometry, type TrackSample } from './track';
import type { CarState } from './car';
import type { InputState, Vec2 } from './types';

/**
 * Task T009: point on the centerline that far ahead of arc length `s`.
 */
function pointAhead(track: TrackGeometry, s: number, ahead: number): Vec2 {
  const samples = track.samples;
  const targetS = ((s + ahead) % track.length + track.length) % track.length;
  let j = 0;
  while (j < samples.length && samples[j]!.s < targetS - 1e-9) j += 1;
  if (j >= samples.length) j = 0;
  const smp: TrackSample = samples[j]!;
  return { x: smp.pos.x, y: smp.pos.y };
}

/**
 * Competitive AI: steers along the racing line, fires forward weapons when a rival is lined up ahead,
 * drops mines when chased from behind, and activates boost on open straights.
 */
export function autopilotInput(car: CarState, track: TrackGeometry, cars?: CarState[]): InputState {
  const proj = projectOnTrack(track, car.pos, car.trackIndex);
  const ahead = pointAhead(track, proj.s, 0.9 * TILE);
  const desired = Math.atan2(ahead.y - car.pos.y, ahead.x - car.pos.x);
  const error = ((desired - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const steer = Math.max(-1, Math.min(1, error * 2.2));
  const throttle = Math.max(0.45, 1 - Math.abs(error) * 0.65);
  const hardTurn = Math.abs(error) > 0.5;

  let fire = false;
  let drop = false;
  let boost = false;

  if (cars && cars.length > 1) {
    const inStartStretch = car.lap.lap === 0 && proj.s < 120;
    for (const other of cars) {
      if (other === car || other.armor <= 0) continue;
      const dx = other.pos.x - car.pos.x;
      const dy = other.pos.y - car.pos.y;
      const dist = Math.hypot(dx, dy);
      const angle = Math.atan2(dy, dx);
      const angleDiff = Math.abs(((angle - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI);

      // Target in front gun sight (outside initial start stretch)
      if (!inStartStretch && dist < 32 && angleDiff < 0.28) {
        fire = true;
      }

      // Rival closely pursuing behind
      if (!inStartStretch && dist < 14 && Math.abs(angleDiff - Math.PI) < 0.35) {
        drop = true;
      }
    }

    // Boost on long straightaways
    if (Math.abs(error) < 0.12 && car.boostCharges > 0 && Math.hypot(car.vel.x, car.vel.y) > 28) {
      boost = true;
    }
  }

  return { throttle, steer, fire, drop, boost, hardTurn };
}
