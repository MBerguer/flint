// src/audio/spatialMix.ts - 3D HRTF spatialization & click-free ramped dynamic music ducking

import type { Vec2 } from '../sim/types';

export interface SpatialParams {
  pan: number;
  attenuation: number;
  dx: number;
  dy: number;
}

/** Computes 3D relative offset, stereo pan (-1..1), and distance attenuation (0.18..1.0) relative to the player car. */
export function computeSpatialParams(listenerPos: Vec2, sourcePos: Vec2): SpatialParams {
  const dx = sourcePos.x - listenerPos.x;
  const dy = sourcePos.y - listenerPos.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1.5) return { pan: 0, attenuation: 1, dx: 0, dy: 0 };
  const screenX = (dx - dy) * 0.7071;
  const pan = Math.max(-1, Math.min(1, screenX / 36));
  const attenuation = Math.max(0.18, Math.min(1, 1 - dist / 110));
  return { pan, attenuation, dx, dy };
}

export interface SpatialAudioContext {
  readonly currentTime: number;
  createGain(): GainNode;
  createStereoPanner?(): StereoPannerNode;
  createPanner?(): PannerNode;
}

/**
 * Routes SFX through a lightweight spatialized panner + gain node that auto-disconnects after playback
 * so long races (laps 2-4) never accumulate orphan Web Audio nodes or HRTF convolutions.
 */
export function createSpatialTarget(
  ctx: SpatialAudioContext,
  dest: AudioNode,
  spatial?: SpatialParams,
  ttlMs = 1100,
): AudioNode {
  if (!spatial || (Math.abs(spatial.pan) < 0.02 && spatial.attenuation >= 0.99)) {
    return dest;
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(spatial.attenuation, ctx.currentTime);
  const cleanup = (node?: AudioNode) => {
    if (typeof setTimeout === 'undefined') return;
    setTimeout(() => {
      try { node?.disconnect(); } catch { /* already disconnected */ }
      try { gain.disconnect(); } catch { /* already disconnected */ }
    }, ttlMs);
  };
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(spatial.pan, ctx.currentTime);
    panner.connect(gain);
    gain.connect(dest);
    cleanup(panner);
    return panner;
  }
  if (typeof ctx.createPanner === 'function') {
    const panner = ctx.createPanner();
    panner.panningModel = 'equalpower';
    panner.distanceModel = 'inverse';
    panner.refDistance = 12;
    panner.maxDistance = 140;
    const x = spatial.pan * 18;
    const z = -Math.max(4, Math.hypot(spatial.dx, spatial.dy) * 0.25);
    if (panner.positionX) {
      panner.positionX.setValueAtTime(x, ctx.currentTime);
      panner.positionY.setValueAtTime(0, ctx.currentTime);
      panner.positionZ.setValueAtTime(z, ctx.currentTime);
    } else if (typeof panner.setPosition === 'function') {
      panner.setPosition(x, 0, z);
    }
    panner.connect(gain);
    gain.connect(dest);
    cleanup(panner);
    return panner;
  }
  gain.connect(dest);
  cleanup();
  return gain;
}

/** Smoothly ramps music volume down/up (no hard step jumps or clicks) during announcer calls & heavy explosions. */
export class MusicDucker {
  private current = 1.0;
  private holdUntil = 0;
  private rafId: number | null = null;
  private lastTs = 0;

  public trigger(durationMs: number, applyFactor: (factor: number) => void): void {
    if (typeof window === 'undefined' || typeof requestAnimationFrame !== 'function') return;
    const now = performance.now();
    this.holdUntil = Math.max(this.holdUntil, now + durationMs);
    if (this.rafId !== null) return;
    this.lastTs = now;

    const step = (ts: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
      this.lastTs = ts;
      const target = ts < this.holdUntil ? 0.42 : 1.0;
      const rate = target < this.current ? 8.5 : 3.2; // fast smooth dip (120ms), gentle recovery (320ms)
      this.current += (target - this.current) * Math.min(1, dt * rate);
      applyFactor(this.current);
      if (target === 1.0 && Math.abs(1.0 - this.current) < 0.01) {
        this.current = 1.0;
        applyFactor(1.0);
        this.rafId = null;
        return;
      }
      this.rafId = requestAnimationFrame(step);
    };
    this.rafId = requestAnimationFrame(step);
  }
}
