import type { InputState } from './sim/types';
import type { CarState } from './sim/car';
import type { CombatState } from './sim/combat';
import type { ParticlesHandle } from './render/particles';
import type { PositionNumberHandle } from './render/positionNumbers';
import { placeOf } from './sim/race';
import type { Renderer } from './render/renderer';
import type * as THREE from 'three';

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
  /** toggle wide-angle isometric full-track overview camera */
  setOverviewCamera?(enabled: boolean, padding?: number): void;
  /** photo mode status query */
  photoMode?: { isActive: () => boolean; getSamples: () => number };
  /** screen bounding boxes of the 4 position badges for checking overlap */
  getPositionLabelBoxes?(): { carIndex: number; place: number; box: { x: number; y: number; width: number; height: number } }[];
  /** set screen name for championship flow */
  setScreen?(name: string): void;
  /** compiled WebGL shader programs count */
  getProgramCount?(): number;
  /** measure performance and frame times for durationSec after warmupSec */
  measurePerformance?(durationSec?: number, warmupSec?: number): Promise<PerfMetrics>;
  /** dump the last 60 ticks of flight-recorder telemetry or latest physics anomaly */
  dumpBlackBox?(): unknown;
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

export interface SlowFrameRecord {
  timeMs: number;
  durationMs: number;
  event: string;
}

export interface PerfMetrics {
  avgFps: number;
  minFps: number;
  warmupMaxMs: number;
  maxFrameMs: number;
  p95Ms: number;
  p99Ms: number;
  frameCount: number;
  slowFrames: SlowFrameRecord[];
}

export function measureFrameTimes(
  durationSec = 10,
  warmupSec = 2,
  getRecentEvents?: () => string[],
): Promise<PerfMetrics> {
  return new Promise((resolve) => {
    const warmupTimes: number[] = [];
    const measuredTimes: number[] = [];
    const slowFrames: SlowFrameRecord[] = [];
    let last = 0;
    let start = 0;
    let warmupEnd = 0;
    let measureEnd = 0;
    function frame(now: number) {
      if (last === 0) {
        last = now;
        start = now;
        warmupEnd = now + warmupSec * 1000;
        measureEnd = warmupEnd + durationSec * 1000;
        requestAnimationFrame(frame);
        return;
      }
      const dt = now - last;
      last = now;

      const evs = getRecentEvents ? getRecentEvents() : [];
      const evDesc = evs.length > 0 ? evs.join(', ') : 'race step';

      if (now < warmupEnd) {
        warmupTimes.push(dt);
        if (dt > 50) {
          console.warn(`[WARMUP SLOW FRAME] ${dt.toFixed(1)} ms at ${(now - start).toFixed(0)} ms: ${evDesc}`);
        }
      } else {
        measuredTimes.push(dt);
        if (dt > 50) {
          console.warn(`[SLOW FRAME] ${dt.toFixed(1)} ms at ${(now - start).toFixed(0)} ms: ${evDesc}`);
          slowFrames.push({
            timeMs: Math.round(now - start),
            durationMs: Math.round(dt * 10) / 10,
            event: evDesc,
          });
        }
      }
      if (now < measureEnd) {
        requestAnimationFrame(frame);
      } else {
        measuredTimes.sort((a, b) => a - b);
        warmupTimes.sort((a, b) => a - b);
        const sum = measuredTimes.reduce((a, b) => a + b, 0);
        const n = measuredTimes.length;
        const avgMs = n > 0 ? sum / n : 16.6;
        const p95Ms = n > 0 ? measuredTimes[Math.floor(n * 0.95)] ?? avgMs : avgMs;
        const p99Ms = n > 0 ? measuredTimes[Math.floor(n * 0.99)] ?? avgMs : avgMs;
        const maxMs = n > 0 ? measuredTimes[n - 1] ?? avgMs : avgMs;
        const warmupMax = warmupTimes.length > 0 ? warmupTimes[warmupTimes.length - 1] ?? 0 : 0;
        resolve({
          avgFps: Math.round(1000 / avgMs),
          minFps: Math.round(1000 / Math.max(1, maxMs)),
          warmupMaxMs: Math.round(warmupMax * 10) / 10,
          maxFrameMs: Math.round(maxMs * 10) / 10,
          p95Ms: Math.round(p95Ms * 100) / 100,
          p99Ms: Math.round(p99Ms * 100) / 100,
          frameCount: n,
          slowFrames,
        });
      }
    }
    requestAnimationFrame(frame);
  });
}

export interface DebugApiContext {
  errors: string[];
  loop: { manual: boolean; stepN(n: number): void };
  audio: {
    setSilent(s: boolean): void;
    setMusic(m: boolean): void;
    setSfx(s: boolean): void;
    setAnnouncer(a: boolean): void;
    options: { music: boolean; sfx: boolean; announcer: boolean };
  };
  setAutopilot(enabled: boolean): void;
  renderFrame(dt: number, draw?: boolean): void;
  setInputOverride(player: number, value: InputState | null): void;
  drawScene(): void;
  getNeedsDraw(): boolean;
  minimap: HTMLCanvasElement;
  getSnapshot(): Record<string, unknown>;
  setScreen(name: string): void;
  optionsOverlay: { isOpen(): boolean; toggle(): void };
  photoMode: { isActive(): boolean; getSamples(): number; toggle(pos?: { x: number; y: number }, z?: number): boolean };
  cars: CarState[];
  combat: CombatState;
  particles: ParticlesHandle;
  positionNumbers: PositionNumberHandle;
  renderer: Renderer;
  toThree(x: number, y: number, z: number): THREE.Vector3;
  getRecentEvents?: () => string[];
  logEvent?: (name: string) => void;
  dumpBlackBox?: () => unknown;
}

export function buildDebugApi(ctx: DebugApiContext): DebugApi {
  return {
    ready: false,
    errors: ctx.errors,
    getProgramCount: () => ctx.renderer.getProgramCount(),
    setManual(manual) {
      ctx.loop.manual = manual;
      if (manual) ctx.audio.setSilent(true);
    },
    setAutopilot(enabled) {
      ctx.setAutopilot(enabled);
    },
    step(n) {
      ctx.loop.stepN(n);
      ctx.renderFrame(n * (1 / 60), false);
    },
    setInput(player, value) {
      ctx.setInputOverride(player, value);
    },
    pixelStats() {
      if (ctx.getNeedsDraw()) ctx.drawScene();
      return pixelStats(ctx.renderer.gl.domElement);
    },
    minimap: ctx.minimap,
    minimapStats() {
      return pixelStats(ctx.minimap);
    },
    snapshot() {
      return ctx.getSnapshot();
    },
    setScreen(name) {
      ctx.setScreen(name);
    },
    getPositionLabelBoxes() {
      return ctx.positionNumbers.boxes.map((box, i) => ({
        carIndex: i,
        place: placeOf(ctx.cars, i),
        box: { ...box },
      }));
    },
    setAudioOptions(opts) {
      if (opts.music !== undefined) ctx.audio.setMusic(opts.music);
      if (opts.sfx !== undefined) ctx.audio.setSfx(opts.sfx);
      if (opts.announcer !== undefined) ctx.audio.setAnnouncer(opts.announcer);
    },
    toggleOptions() {
      ctx.optionsOverlay.toggle();
    },
    togglePhotoMode(focusPos, focusZ) {
      return ctx.photoMode.toggle(focusPos, focusZ);
    },
    setCarArmor(carIndex, armor) {
      const c = ctx.cars[carIndex];
      if (c) {
        const prev = c.armor;
        c.armor = armor;
        if (prev > 100 && armor > 0 && armor <= 100) {
          ctx.combat.events.push({ type: 'about_to_blow', carIndex });
        }
      }
    },
    triggerExplosion(pos, z = 6) {
      ctx.logEvent?.('explosion');
      ctx.combat.explosions.push({ pos: { x: pos.x, y: pos.y }, z, time: 1.0 });
      ctx.particles.emitExplosion(pos, z);
      ctx.renderer.iso.addTrauma(0.7);
    },
    spawnMine(pos, z = 6) {
      ctx.logEvent?.('mine');
      ctx.combat.mines.push({ id: ctx.combat.nextId++, ownerIndex: 0, pos: { x: pos.x, y: pos.y }, z, damage: 90, life: 20 });
    },
    fireWeapon(carIndex) {
      const c = ctx.cars[carIndex];
      if (c) {
        ctx.logEvent?.('shot');
        ctx.particles.emitMuzzleFlash(c.pos, c.z, c.heading);
        const fwd = { x: Math.cos(c.heading), y: Math.sin(c.heading) };
        ctx.combat.projectiles.push({
          id: ctx.combat.nextId++, ownerIndex: carIndex, pos: { x: c.pos.x + fwd.x * 2.5, y: c.pos.y + fwd.y * 2.5 },
          vel: { x: fwd.x * 70, y: fwd.y * 70 }, z: c.z + 0.4, damage: 40, life: 1.2,
        });
        ctx.combat.events.push({ type: 'weapon_fire', carIndex });
      }
    },
    setBloom(enabled) {
      ctx.renderer.setBloom(enabled);
    },
    setOverviewCamera(enabled, padding = 1.15) {
      const kit = enabled ? ctx.renderer.scene.getObjectByName('track-kit') ?? null : null;
      if (enabled) ctx.renderer.scene.fog = null;
      ctx.renderer.iso.setOverviewFromObject(kit, padding);
      ctx.drawScene();
    },
    photoMode: {
      isActive: () => ctx.photoMode.isActive(),
      getSamples: () => ctx.photoMode.getSamples(),
    },
    measurePerformance: (durationSec = 10, warmupSec = 2) => measureFrameTimes(durationSec, warmupSec, ctx.getRecentEvents),
    dumpBlackBox: () => ctx.dumpBlackBox?.(),
    probe(points) {
      ctx.drawScene();
      return probePixels(ctx.renderer.gl.domElement, points, (p) => ctx.toThree(p.x, p.y, p.z).project(ctx.renderer.iso.camera));
    },
  };
}
