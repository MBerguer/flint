// src/core/raceBlackBox.ts - Zero-overhead 3s ring-buffer flight recorder & automatic physics anomaly detector

import type { CarState } from '../sim/car';
import type { RacePhase } from '../sim/race';
import type { TrackGeometry } from '../sim/track';
import type { CarMeshHandle } from '../render/carMesh';

export interface BlackBoxCarFrame {
  i: number;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  h: number;
  g: boolean;
  idx: number | undefined;
  slope: number;
  vPitch: number;
  wrongWay: boolean;
  spin: number;
}

export interface BlackBoxFrame {
  tick: number;
  phase: RacePhase;
  trackId: string;
  raceNumber: number;
  cars: BlackBoxCarFrame[];
}

export interface BlackBoxReport {
  reason: string;
  capturedAt: string;
  trackId: string;
  raceNumber: number;
  frames: BlackBoxFrame[];
}

export class RaceBlackBox {
  private ring: BlackBoxFrame[] = [];
  private readonly maxFrames = 180; // 3 seconds @ 60 Hz
  private prevIndices: Array<number | undefined> = [];
  private lastAlertTick = -999;
  private lastAnomaly: BlackBoxReport | null = null;
  private raceGoTick = -1;

  reset(): void {
    this.ring = [];
    this.prevIndices = [];
    this.lastAlertTick = -999;
    this.raceGoTick = -1;
  }

  record(
    tick: number,
    phase: RacePhase,
    track: TrackGeometry,
    raceNumber: number,
    cars: CarState[],
    meshes: CarMeshHandle[],
  ): void {
    if (phase === 'race' && this.raceGoTick < 0) this.raceGoTick = tick;
    const frame: BlackBoxFrame = {
      tick,
      phase,
      trackId: track.def.id,
      raceNumber,
      cars: cars.map((c, i) => ({
        i,
        x: Math.round(c.pos.x * 100) / 100,
        y: Math.round(c.pos.y * 100) / 100,
        z: Math.round(c.z * 100) / 100,
        vx: Math.round(c.vel.x * 10) / 10,
        vy: Math.round(c.vel.y * 10) / 10,
        vz: Math.round(c.vz * 10) / 10,
        h: Math.round(c.heading * 1000) / 1000,
        g: c.grounded,
        idx: c.trackIndex,
        slope: Math.round((c.roadSlope ?? 0) * 1000) / 1000,
        vPitch: Math.round((meshes[i]?.visualPhysics?.vehiclePitch ?? 0) * 1000) / 1000,
        wrongWay: Boolean(c.lap.wrongWay),
        spin: Math.round((c.spinTimer ?? 0) * 100) / 100,
      })),
    };
    if (this.ring.length >= this.maxFrames) this.ring.shift();
    this.ring.push(frame);

    // Automatic anomaly checks (throttled to avoid console spam)
    if (tick - this.lastAlertTick >= 120) {
      let reason = '';
      for (const cf of frame.cars) {
        if (!Number.isFinite(cf.x) || !Number.isFinite(cf.y) || !Number.isFinite(cf.h)) {
          reason = `NaN/Inf state on car #${cf.i}`;
          break;
        }
        if (phase === 'countdown' && (Math.abs(cf.vPitch) > 0.22 || Math.abs(cf.slope) > 0.22)) {
          reason = `Countdown tilt detected on car #${cf.i} (vPitch=${cf.vPitch}, slope=${cf.slope})`;
          break;
        }
        const prevIdx = this.prevIndices[cf.i];
        if (prevIdx !== undefined && cf.idx !== undefined) {
          const n = track.samples.length;
          const raw = Math.abs(cf.idx - prevIdx);
          const wrapDist = Math.min(raw, n - raw);
          if (wrapDist > 90 && cf.g) {
            reason = `trackIndex jump on car #${cf.i} (${prevIdx} -> ${cf.idx}, dist=${wrapDist})`;
            break;
          }
        }
      }
      if (!reason && phase === 'race' && this.raceGoTick >= 0 && tick - this.raceGoTick < 240) {
        const wrongCount = frame.cars.filter((cf) => cf.wrongWay).length;
        if (wrongCount >= 2) {
          reason = `Early multi-car wrongWay chaos (${wrongCount} cars) at +${tick - this.raceGoTick} ticks`;
        }
      }
      if (reason) {
        this.lastAlertTick = tick;
        this.lastAnomaly = {
          reason,
          capturedAt: new Date().toISOString(),
          trackId: track.def.id,
          raceNumber,
          frames: this.ring.slice(-60),
        };
        console.warn(`[BLACKBOX ANOMALY] ${reason} — press F9 or call window.__game.dumpBlackBox() to copy report.`, this.lastAnomaly);
      }
    }
    this.prevIndices = cars.map((c) => c.trackIndex);
  }

  dump(reason = 'manual_F9_dump'): BlackBoxReport {
    if (this.lastAnomaly && reason === 'manual_F9_dump') return this.lastAnomaly;
    const latest = this.ring[this.ring.length - 1];
    return {
      reason,
      capturedAt: new Date().toISOString(),
      trackId: latest?.trackId ?? 'unknown',
      raceNumber: latest?.raceNumber ?? 0,
      frames: this.ring.slice(-60),
    };
  }
}

/** Binds F9 to copy the latest black-box anomaly / 1s flight trace to clipboard for instant bug reporting. */
export function attachBlackBoxHotkey(box: RaceBlackBox): void {
  if (typeof window === 'undefined') return;
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'F9') return;
    const report = box.dump();
    const json = JSON.stringify(report, null, 2);
    console.warn('[BLACKBOX F9 DUMP]', report);
    navigator.clipboard?.writeText(json).catch(() => { /* ignore clipboard permission */ });
  });
}
