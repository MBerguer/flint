import type { InputState } from './sim/types';

/**
 * Test hooks exposed as `window.__game`. The e2e tests and the agent use these to drive the game
 * deterministically and to check what is on screen without looking at it. Keep every method here working.
 */
export interface DebugApi {
  /** true once the first frame has rendered */
  ready: boolean;
  /** uncaught errors and console.error messages since boot */
  errors: string[];
  /** stop real-time stepping; the sim only advances through step() */
  setManual(manual: boolean): void;
  /** toggle the scripted player autopilot used to run a full race in the e2e (task T015) */
  setAutopilot(enabled: boolean): void;
  /** advance the sim by n fixed 1/60 s steps, then render once */
  step(n: number): void;
  /** force a player's input until cleared with null */
  setInput(player: number, input: InputState | null): void;
  /** brightness and variety of the current frame, sampled on a 64x36 grid */
  pixelStats(): { mean: number; std: number; buckets: number };
  /** the HUD minimap canvas of task T014, for pixel assertions on the drawn track grid */
  readonly minimap: HTMLCanvasElement;
  /** pixel stats of the HUD minimap canvas, sampled on a 64x36 grid */
  minimapStats(): { mean: number; std: number; buckets: number };
  /** plain-data snapshot of game state for assertions; extend it as features land */
  snapshot(): Record<string, unknown>;
}

declare global {
  interface Window {
    __game?: DebugApi;
  }
}

export function pixelStats(canvas: HTMLCanvasElement): { mean: number; std: number; buckets: number } {
  const w = 64;
  const h = 36;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(canvas, 0, 0, w, h);
  const d = ctx.getImageData(0, 0, w, h).data;
  let sum = 0;
  let sq = 0;
  const seen = new Set<number>();
  for (let i = 0; i < d.length; i += 4) {
    const l = 0.2126 * d[i]! + 0.7152 * d[i + 1]! + 0.0722 * d[i + 2]!;
    sum += l;
    sq += l * l;
    seen.add(((d[i]! >> 5) << 6) | ((d[i + 1]! >> 5) << 3) | (d[i + 2]! >> 5));
  }
  const n = w * h;
  const mean = sum / n;
  return { mean, std: Math.sqrt(Math.max(0, sq / n - mean * mean)), buckets: seen.size };
}
