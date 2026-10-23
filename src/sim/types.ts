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

export const NO_INPUT: Readonly<InputState> = { throttle: 0, steer: 0, fire: false, drop: false, boost: false, hardTurn: false };
