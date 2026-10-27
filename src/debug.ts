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
  /** toggle or set audio options */
  setAudioOptions?(opts: { music?: boolean; sfx?: boolean; announcer?: boolean }): void;
  /** toggle options overlay */
  toggleOptions?(): void;
  /** toggle photo mode with real path tracing */
  togglePhotoMode?(focusPos?: { x: number; y: number }, focusZ?: number): boolean;
  /** set car armor for testing damage smoke */
  setCarArmor?(carIndex: number, armor: number): void;
  /** trigger explosion at pos for visual testing */
  triggerExplosion?(pos: { x: number; y: number }, z?: number): void;
  /** spawn mine at pos for visual testing */
  spawnMine?(pos: { x: number; y: number }, z?: number): void;
  /** fire forward weapon from car index */
  fireWeapon?(carIndex: number): void;
  /** toggle bloom postprocessing pass */
  setBloom?(enabled: boolean): void;
  /** photo mode status query */
  photoMode?: { isActive: () => boolean; getSamples: () => number };
  /** set screen name for championship flow */
  setScreen?(name: string): void;
  /** measure performance and frame times for durationSec */
  measurePerformance?(durationSec?: number): Promise<{ avgFps: number; minFps: number; p95Ms: number; p99Ms: number; frameCount: number }>;
  /**
   * Reads the rendered colour at sim-world points (x, y, z). This is how you "look" at the screen: probe a car's
   * position to see its paint, the road centerline to check the road shading, a point beside the plateau to check
   * the cliff. Points off screen come back with `onScreen: false`.
   */
  probe(points: ProbePoint[]): ProbeResult[];
}

export interface ProbePoint {
  x: number;
  y: number;
  z: number;
}

export interface ProbeResult {
  onScreen: boolean;
  /** pixel position in CSS pixels */
  px: number;
  py: number;
  r: number;
  g: number;
  b: number;
  /** 0..255 */
  luminance: number;
}

/** Reads one pixel per projected point. `project` maps a sim point to normalised device coords (-1..1). */
export function probePixels(
  canvas: HTMLCanvasElement,
  points: ProbePoint[],
  project: (p: ProbePoint) => { x: number; y: number; z: number },
): ProbeResult[] {
  const c = document.createElement('canvas');
  c.width = canvas.width;
  c.height = canvas.height;
  const ctx = c.getContext('2d', { willReadFrequently: true })!;
  ctx.drawImage(canvas, 0, 0);
  const scale = canvas.width / canvas.clientWidth;
  return points.map((p) => {
    const ndc = project(p);
    const px = ((ndc.x + 1) / 2) * canvas.clientWidth;
    const py = ((1 - ndc.y) / 2) * canvas.clientHeight;
    const onScreen = ndc.x >= -1 && ndc.x <= 1 && ndc.y >= -1 && ndc.y <= 1 && ndc.z >= -1 && ndc.z <= 1;
    if (!onScreen) return { onScreen, px, py, r: 0, g: 0, b: 0, luminance: 0 };
    const d = ctx.getImageData(Math.floor(px * scale), Math.floor(py * scale), 1, 1).data;
    const r = d[0]!;
    const g = d[1]!;
    const b = d[2]!;
    return { onScreen, px, py, r, g, b, luminance: 0.2126 * r + 0.7152 * g + 0.0722 * b };
  });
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

export function measureFrameTimes(durationSec = 10): Promise<{ avgFps: number; minFps: number; p95Ms: number; p99Ms: number; frameCount: number }> {
  return new Promise((resolve) => {
    const times: number[] = [];
    let last = performance.now();
    const end = last + durationSec * 1000;
    function frame() {
      const now = performance.now();
      times.push(now - last);
      last = now;
      if (now < end) {
        requestAnimationFrame(frame);
      } else {
        times.sort((a, b) => a - b);
        const sum = times.reduce((a, b) => a + b, 0);
        const avgMs = sum / times.length;
        const p95Ms = times[Math.floor(times.length * 0.95)] ?? avgMs;
        const p99Ms = times[Math.floor(times.length * 0.99)] ?? avgMs;
        const maxMs = times[times.length - 1] ?? avgMs;
        resolve({
          avgFps: Math.round(1000 / avgMs),
          minFps: Math.round(1000 / maxMs),
          p95Ms: Math.round(p95Ms * 100) / 100,
          p99Ms: Math.round(p99Ms * 100) / 100,
          frameCount: times.length,
        });
      }
    }
    requestAnimationFrame(frame);
  });
}
