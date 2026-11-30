// src/net/lockstep.ts - Deterministic tick-indexed lockstep input-delay buffer & state checksum for Online Arena

import { NO_INPUT, type InputState } from '../sim/types';
import type { CarState } from '../sim/car';

export interface ScheduledInput {
  targetTick: number;
  playerIndex: number;
  input: InputState;
}

/**
 * Tick-indexed deterministic lockstep buffer with configurable input delay (default 3 ticks = 50 ms at 60 Hz).
 * Simulation only advances tick T when every active peer's input for T has arrived (out-of-order packets safe).
 */
export class LockstepBuffer {
  private readonly buffers = new Map<number, Map<number, InputState>>();
  private readonly activeSlots = new Set<number>();
  private readonly lastKnown = new Map<number, InputState>();
  private inputDelayTicks: number;

  constructor(inputDelayTicks = 3) {
    this.inputDelayTicks = Math.max(1, Math.min(12, Math.round(inputDelayTicks)));
  }

  getInputDelay(): number {
    return this.inputDelayTicks;
  }

  /** Adapts input delay cleanly from measured RTT in milliseconds (clamped 2..8 ticks). */
  setDelayFromRtt(rttMs: number): void {
    const ticks = Math.ceil((rttMs / 2) / (1000 / 60)) + 1;
    this.inputDelayTicks = Math.max(2, Math.min(8, ticks));
  }

  registerPeer(playerIndex: number): void {
    this.activeSlots.add(playerIndex);
    if (!this.buffers.has(playerIndex)) {
      this.buffers.set(playerIndex, new Map());
    }
  }

  unregisterPeer(playerIndex: number): void {
    this.activeSlots.delete(playerIndex);
    this.buffers.delete(playerIndex);
    this.lastKnown.delete(playerIndex);
  }

  reset(): void {
    for (const buf of this.buffers.values()) buf.clear();
    this.lastKnown.clear();
  }

  /** Records local input for `currentTick + inputDelayTicks` and returns packet payload to broadcast. */
  scheduleLocalInput(currentTick: number, playerIndex: number, input: InputState): ScheduledInput {
    this.registerPeer(playerIndex);
    const targetTick = currentTick + this.inputDelayTicks;
    const copy: InputState = { ...input };
    this.buffers.get(playerIndex)!.set(targetTick, copy);
    this.lastKnown.set(playerIndex, copy);
    return { targetTick, playerIndex, input: copy };
  }

  /** Stores an incoming peer input indexed by its exact simulation tick (handles out-of-order delivery). */
  receiveInput(tick: number, playerIndex: number, input: InputState): void {
    this.registerPeer(playerIndex);
    const copy: InputState = { ...input };
    this.buffers.get(playerIndex)!.set(tick, copy);
    this.lastKnown.set(playerIndex, copy);
  }

  /** True when every registered active peer has confirmed input for `tick` (ticks < inputDelay use NO_INPUT). */
  isTickReady(tick: number): boolean {
    if (tick < this.inputDelayTicks) return true;
    for (const slot of this.activeSlots) {
      if (!this.buffers.get(slot)?.has(tick)) return false;
    }
    return true;
  }

  /** Returns deterministic InputState[] for `tick` across all cars, pruning expired history. */
  consumeTickInputs(
    tick: number,
    carCount: number,
    fallbackForSlot: (slot: number) => InputState,
  ): InputState[] {
    const out: InputState[] = [];
    for (let i = 0; i < carCount; i++) {
      if (this.activeSlots.has(i)) {
        if (tick < this.inputDelayTicks) {
          out.push(NO_INPUT);
        } else {
          const buf = this.buffers.get(i)!;
          const exact = buf.get(tick);
          out.push(exact ?? this.lastKnown.get(i) ?? NO_INPUT);
          buf.delete(tick - 16);
        }
      } else {
        out.push(fallbackForSlot(i));
      }
    }
    return out;
  }
}

/** Deterministic FNV-1a 32-bit state checksum across all cars (pos, vel, heading, armor) to detect desyncs. */
export function computeStateChecksum(cars: readonly CarState[]): number {
  let hash = 0x811c9dc5;
  const mix = (n: number) => {
    const q = Math.round(n * 1000) | 0;
    hash ^= q & 0xff;
    hash = Math.imul(hash, 0x01000193);
    hash ^= (q >>> 8) & 0xff;
    hash = Math.imul(hash, 0x01000193);
    hash ^= (q >>> 16) & 0xff;
    hash = Math.imul(hash, 0x01000193);
  };
  for (const c of cars) {
    mix(c.pos.x);
    mix(c.pos.y);
    mix(c.vel.x);
    mix(c.vel.y);
    mix(c.heading);
    mix(c.armor);
  }
  return hash >>> 0;
}
