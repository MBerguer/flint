// src/audio/spatialMix.ts - 3D stereo spatialization & dynamic music ducking

import type { Vec2 } from '../sim/types';

export interface SpatialParams {
  pan: number;
  attenuation: number;
}

/** Computes stereo pan (-1..1) and distance attenuation (0.18..1.0) relative to the player car. */
export function computeSpatialParams(listenerPos: Vec2, sourcePos: Vec2): SpatialParams {
  const dx = sourcePos.x - listenerPos.x;
  const dy = sourcePos.y - listenerPos.y;
  const dist = Math.hypot(dx, dy);
  if (dist < 1.5) return { pan: 0, attenuation: 1 };
  // Isometric camera looks along (-1, -1), so screen-right aligns roughly with (+x - y)
  const screenX = (dx - dy) * 0.7071;
  const pan = Math.max(-1, Math.min(1, screenX / 36));
  const attenuation = Math.max(0.18, Math.min(1, 1 - dist / 110));
  return { pan, attenuation };
}

/** Wraps a destination AudioNode with StereoPannerNode + GainNode when supported. */
export function createSpatialTarget(
  ctx: AudioContext,
  dest: AudioNode,
  spatial?: SpatialParams,
): AudioNode {
  if (!spatial || (Math.abs(spatial.pan) < 0.02 && spatial.attenuation >= 0.99)) {
    return dest;
  }
  const gain = ctx.createGain();
  gain.gain.setValueAtTime(spatial.attenuation, ctx.currentTime);
  if (typeof ctx.createStereoPanner === 'function') {
    const panner = ctx.createStereoPanner();
    panner.pan.setValueAtTime(spatial.pan, ctx.currentTime);
    panner.connect(gain);
    gain.connect(dest);
    return panner;
  }
  gain.connect(dest);
  return gain;
}

/** Smoothly ducks music volume during announcer commentary & heavy explosions. */
export class MusicDucker {
  private duckTimer: number | null = null;
  private ducked = false;

  public trigger(durationMs: number, applyFactor: (factor: number) => void): void {
    if (typeof window === 'undefined') return;
    if (!this.ducked) {
      this.ducked = true;
      applyFactor(0.42);
    }
    if (this.duckTimer !== null) {
      window.clearTimeout(this.duckTimer);
    }
    this.duckTimer = window.setTimeout(() => {
      this.ducked = false;
      this.duckTimer = null;
      applyFactor(1.0);
    }, durationMs);
  }
}
