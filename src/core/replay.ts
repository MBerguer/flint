// src/core/replay.ts - Deterministic per-tick input recorder & slow-mo replay controller

import { NO_INPUT, type InputState } from '../sim/types';
import type { TeamMode } from '../sim/edition2027';

export interface ReplayMetadata {
  readonly seed: number;
  readonly carCount: 4 | 6;
  readonly teamMode: TeamMode;
}

export interface ReplaySnapshot extends ReplayMetadata {
  readonly frameCount: number;
  readonly active: boolean;
  readonly cursor: number;
  readonly slowMo: boolean;
}

function cloneInput(inp: InputState): InputState {
  return {
    throttle: inp.throttle,
    steer: inp.steer,
    fire: inp.fire,
    drop: inp.drop,
    boost: inp.boost,
    hardTurn: inp.hardTurn,
  };
}

/** Records deterministic 60 Hz race inputs + RNG seed/metadata so any finished race replays identically. */
export class ReplayController {
  private frames: InputState[][] = [];
  private active = false;
  private cursor = 0;
  private slowMo = false;
  private slowMoToggle = false;
  private seed = 1337;
  private carCount: 4 | 6 = 4;
  private teamMode: TeamMode = 'ffa';
  private readonly maxFrames = 60 * 180; // up to 3 minutes at 60 Hz

  public reset(seed = 1337, carCount: 4 | 6 = 4, teamMode: TeamMode = 'ffa'): void {
    this.frames = [];
    this.active = false;
    this.cursor = 0;
    this.slowMo = false;
    this.slowMoToggle = false;
    this.seed = seed >>> 0;
    this.carCount = carCount;
    this.teamMode = teamMode;
  }

  public getMetadata(): ReplayMetadata {
    return { seed: this.seed, carCount: this.carCount, teamMode: this.teamMode };
  }

  public record(inputs: InputState[]): void {
    if (this.active || this.frames.length >= this.maxFrames) return;
    this.frames.push(inputs.map(cloneInput));
  }

  public hasRecording(): boolean {
    return this.frames.length > 30;
  }

  public startPlayback(): boolean {
    if (!this.hasRecording()) return false;
    this.active = true;
    this.cursor = 0;
    this.slowMo = false;
    this.slowMoToggle = false;
    return true;
  }

  public stopPlayback(): void {
    this.active = false;
    this.cursor = 0;
    this.slowMo = false;
  }

  public isActive(): boolean {
    return this.active;
  }

  public toggleSlowMo(): boolean {
    this.slowMo = !this.slowMo;
    return this.slowMo;
  }

  public isSlowMo(): boolean {
    return this.slowMo;
  }

  /** Returns null when slow-mo skips this tick (0.5x/0.33x), or the recorded InputState[] for the current frame. */
  public nextFrame(carCount: number): InputState[] | 'skip' | 'done' {
    if (!this.active) return 'done';
    if (this.slowMo) {
      this.slowMoToggle = !this.slowMoToggle;
      if (this.slowMoToggle) return 'skip';
    }
    if (this.cursor >= this.frames.length) {
      this.active = false;
      return 'done';
    }
    const frame = this.frames[this.cursor]!;
    this.cursor++;
    if (frame.length === carCount) return frame;
    return Array.from({ length: carCount }, (_, i) => frame[i] ?? NO_INPUT);
  }

  public getSnapshot(): ReplaySnapshot {
    return {
      seed: this.seed,
      carCount: this.carCount,
      teamMode: this.teamMode,
      frameCount: this.frames.length,
      active: this.active,
      cursor: this.cursor,
      slowMo: this.slowMo,
    };
  }
}

/** Wires race-mode hotkeys ([V] camera, [H] HUD style, [S] replay slow-mo, [TAB] spectator switch, [ESC] exit replay). */
export function bindRaceHotkeys(opts: {
  isRaceActive: () => boolean;
  onCycleCamera: () => void;
  onToggleHud: () => void;
  onSpectatorNext?: () => void;
  replay: ReplayController;
  onExitReplay: () => void;
}): void {
  window.addEventListener('keydown', (e) => {
    if (!opts.isRaceActive()) return;
    if (e.code === 'KeyV') opts.onCycleCamera();
    else if (e.code === 'KeyH') opts.onToggleHud();
    else if (e.code === 'Tab' && opts.onSpectatorNext) { e.preventDefault(); opts.onSpectatorNext(); }
    else if (opts.replay.isActive() && e.code === 'KeyS') opts.replay.toggleSlowMo();
    else if (opts.replay.isActive() && e.code === 'Escape') {
      opts.replay.stopPlayback();
      opts.onExitReplay();
    }
  });
}
