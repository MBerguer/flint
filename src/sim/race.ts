import { RACE } from '../data/tuning';
import { projectOnTrack, type TrackGeometry } from './track';
import { type CarState } from './car';
import { type LapData } from './types';

/** Velocities below this magnitude are treated as stopped when latching the wrong-way flag. */
const STOP_EPSILON = 1e-6;

/** Half-lap checkpoint distance along the centerline, in world units (DESIGN.md D6). */
export function halfLapDistance(track: TrackGeometry): number {
  return track.length / 2;
}

/**
 * Advances the per-car lap bookkeeping of every car: progress along the centerline, half-lap checkpoint and lap
 * count (DESIGN.md D6). A lap completes when the car crosses the start line forward after passing the half-lap
 * checkpoint; crossing it backwards does not count a lap. The wrong-way flag latches once the car moves backwards
 * along the centerline for more than RACE.WRONG_WAY_TIME seconds.
 */
export function stepLaps(cars: CarState[], track: TrackGeometry, dt: number): void {
  const halfLap = halfLapDistance(track);
  for (const car of cars) {
    const data: LapData = car.lap;
    const sample = track.samples[projectOnTrack(track, car.pos).index]!;
    const forward = { x: Math.cos(sample.heading), y: Math.sin(sample.heading) };
    const forwardSpeed = car.vel.x * forward.x + car.vel.y * forward.y;
    const movingBackwards = forwardSpeed < -STOP_EPSILON;

    if (movingBackwards) {
      data.wrongWayTime += dt;
      data.wrongWay = data.wrongWayTime > RACE.WRONG_WAY_TIME;
    } else {
      data.wrongWayTime = 0;
      data.wrongWay = false;
    }

    if (movingBackwards) return;

    data.progress += forwardSpeed * dt;
    if (data.progress < track.length) return;

    const crossedLine = data.progress > halfLap;
    data.progress -= track.length;
    if (crossedLine) {
      data.lap += 1;
      data.progress = 0;
    }
  }
}
