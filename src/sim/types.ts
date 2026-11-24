/** Shared simulation types. The sim layer never imports three.js or touches the DOM. */

export interface Vec2 {
  x: number;
  y: number;
}

/** One player's controls for one simulation step. Values are already clamped. */
export interface InputState {
  /** -1 (brake/reverse) .. 1 (full throttle) */
  throttle: number;
  /** -1 (left) .. 1 (right) */
  steer: number;
  fire: boolean;
  drop: boolean;
  boost: boolean;
  /** SNES L/R hard turn: doubles the turn rate and costs speed against a normal turn. */
  hardTurn: boolean;
}

/**
 * Per-car lap bookkeeping: completed laps, distance along the centerline since the last lap checkpoint and the
 * wrong-way flag (DESIGN.md D6).
 */
export interface LapData {
  /** Completed laps. */
  lap: number;
  /** Distance along the centerline since the last lap checkpoint, in world units. */
  progress: number;
  /** Seconds spent moving backwards along the centerline. */
  wrongWayTime: number;
  /** True once the car moved backwards along the centerline for more than the wrong-way threshold. */
  wrongWay: boolean;
  /** Last projected arc-length s along the track, used to compute exact signed progress deltas. */
  lastS?: number;
}

export const createLapData = (): LapData => ({ lap: 0, progress: 0, wrongWayTime: 0, wrongWay: false });

export const NO_INPUT: Readonly<InputState> = { throttle: 0, steer: 0, fire: false, drop: false, boost: false, hardTurn: false };
