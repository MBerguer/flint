import { TILE, projectOnTrack, type TrackGeometry, type TrackSample } from './track';
import type { CarState } from './car';
import type { InputState, Vec2 } from './types';

/**
 * Task T009: point on the centerline that far ahead of arc length `s`.
 */
function pointAhead(track: TrackGeometry, s: number, ahead: number): Vec2 {
  const samples = track.samples;
  let j = 0;
  while (j < samples.length && samples[j]!.s < s + ahead - 1e-9) j += 1;
  if (j >= samples.length) j = 0;
  const smp: TrackSample = samples[j]!;
  return { x: smp.pos.x, y: smp.pos.y };
}

/**
 * Task T009: the scripted autopilot of the lap tests and of the results e2e: steer toward a point two tiles ahead on
 * the centerline and drive forward.
 */
export function autopilotInput(car: CarState, track: TrackGeometry): InputState {
  const proj = projectOnTrack(track, car.pos);
  const ahead = pointAhead(track, proj.s, 1.5 * TILE);
  const desired = Math.atan2(ahead.y - car.pos.y, ahead.x - car.pos.x);
  const error = ((desired - car.heading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
  const steer = Math.max(-1, Math.min(1, error * 1.6));
  const throttle = Math.max(0.4, 1 - Math.abs(error) * 0.8);
  const hardTurn = Math.abs(error) > 0.6;
  return { throttle, steer, fire: false, drop: false, boost: false, hardTurn };
}
