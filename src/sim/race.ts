import { RACE } from '../data/tuning';
import { projectOnTrack, type TrackGeometry } from './track';
import { createCar, type CarState } from './car';
import { type LapData } from './types';

/** Velocities below this magnitude are treated as stopped when latching the wrong-way flag. */
const STOP_EPSILON = 1e-6;

/** DESIGN.md D4.4: plateau top under the start tile, in world units, the height cars spawn on. */
const START_Z = 6;

/**
 * Start grid of task T011: the 2 x 2 cars behind the start line of DESIGN.md D6. The front row sits one car length
 * behind the line, the back row a full grid further back, two columns wide.
 */
const FRONT_ROW_GAP = 4;
const BACK_ROW_GAP = 10;
const COLUMN_LATERAL = 4;

/** Half-lap checkpoint distance along the centerline, in world units (DESIGN.md D6). */
export function halfLapDistance(track: TrackGeometry): number {
  return track.length / 2;
}

/**
 * Creates the start grid: four cars in a 2 x 2 formation behind the start line, all at the plateau height and on
 * the road of the first tile of the centerline (DESIGN.md D6, task T011).
 */
export function createStartGrid(track: TrackGeometry): CarState[] {
  const start = track.samples[0]!;
  const forward = { x: Math.cos(start.heading), y: Math.sin(start.heading) };
  const right = { x: -forward.y, y: forward.x };
  const rows = [
    { gap: FRONT_ROW_GAP, laterals: [-COLUMN_LATERAL, COLUMN_LATERAL] },
    { gap: BACK_ROW_GAP, laterals: [-COLUMN_LATERAL, COLUMN_LATERAL] },
  ];
  const cars: CarState[] = [];
  for (const row of rows) {
    for (const lateral of row.laterals) {
      cars.push(
        createCar({
          pos: {
            x: start.pos.x - forward.x * row.gap - right.x * lateral,
            y: start.pos.y - forward.y * row.gap - right.y * lateral,
          },
          z: START_Z,
          heading: start.heading,
        }),
      );
    }
  }
  return cars;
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
