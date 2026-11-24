import { describe, expect, it, beforeEach } from 'vitest';
import { loadSettings, saveSettings, loadChampionshipProgress, saveChampionshipProgress, clearChampionshipProgress } from '../src/core/storage';
import { KeyboardInput } from '../src/core/input';
import { createChampionship } from '../src/sim/championship';
import { measureFrameTimes } from '../src/debug';

describe('production readiness & persistence', () => {
  const store = new Map<string, string>();
  const mockLocalStorage = {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => store.set(k, String(v)),
    removeItem: (k: string) => store.delete(k),
    clear: () => store.clear(),
  };

  beforeEach(() => {
    store.clear();
    (globalThis as any).localStorage = mockLocalStorage;
    if (typeof requestAnimationFrame === 'undefined') {
      (globalThis as any).requestAnimationFrame = (cb: (time: number) => void) => setTimeout(() => cb(performance.now()), 16);
    }
  });

  it('persists audio and quality settings across reloads', () => {
    const initial = loadSettings();
    expect(initial.music).toBe(true);
    expect(initial.quality).toBe('high');

    saveSettings({ music: false, sfx: true, announcer: false, quality: 'low' });
    const loaded = loadSettings();
    expect(loaded.music).toBe(false);
    expect(loaded.sfx).toBe(true);
    expect(loaded.announcer).toBe(false);
    expect(loaded.quality).toBe('low');
  });

  it('saves and restores championship progression state', () => {
    const champ = createChampionship();
    champ.score = 600;
    champ.money = 24000;
    champ.division = 'A';
    champ.upgrades.armor = 2;

    saveChampionshipProgress(champ);
    const restored = loadChampionshipProgress();
    expect(restored).not.toBeNull();
    expect(restored?.score).toBe(600);
    expect(restored?.money).toBe(24000);
    expect(restored?.division).toBe('A');
    expect(restored?.upgrades?.armor).toBe(2);

    clearChampionshipProgress();
    expect(loadChampionshipProgress()).toBeNull();
  });

  it('reads standard gamepad input mappings for racing and combat', () => {
    const input = new KeyboardInput();

    // Mock navigator.getGamepads returning a connected gamepad
    const mockGamepad = {
      connected: true,
      axes: [0.8, -0.9], // right stick steer, up throttle
      buttons: [
        { pressed: true },  // 0: A / Cross (Throttle)
        { pressed: false }, // 1: B / Circle (Drop)
        { pressed: true },  // 2: X / Square (Fire)
        { pressed: false }, // 3: Y / Triangle (Boost)
        { pressed: false }, // 4: LB
        { pressed: true },  // 5: RB (Hard turn)
        ...Array.from({ length: 12 }, () => ({ pressed: false })),
      ],
    };

    if (!globalThis.navigator) {
      Object.defineProperty(globalThis, 'navigator', {
        value: { getGamepads: () => [mockGamepad, null] },
        configurable: true,
        writable: true,
      });
    } else {
      Object.defineProperty(globalThis.navigator, 'getGamepads', {
        value: () => [mockGamepad, null],
        configurable: true,
        writable: true,
      });
    }

    const state = input.read(0);
    expect(state.throttle).toBe(1);
    expect(state.steer).toBe(-0.8);
    expect(state.fire).toBe(true);
    expect(state.drop).toBe(false);
    expect(state.hardTurn).toBe(true);
  });

  it('maps ArrowLeft to positive (CCW/left) steer and ArrowRight to negative (CW/right) steer', () => {
    const listeners = new Map<string, (e: { code: string }) => void>();
    const fakeWindow = {
      addEventListener: (type: string, cb: (e: { code: string }) => void) => {
        listeners.set(type, cb);
      },
    };
    const input = new KeyboardInput(fakeWindow);
    Object.defineProperty(globalThis.navigator, 'getGamepads', {
      value: () => [],
      configurable: true,
      writable: true,
    });

    listeners.get('keydown')?.({ code: 'ArrowLeft' });
    expect(input.read(0).steer).toBe(1);
    listeners.get('keyup')?.({ code: 'ArrowLeft' });

    listeners.get('keydown')?.({ code: 'ArrowRight' });
    expect(input.read(0).steer).toBe(-1);
    listeners.get('keyup')?.({ code: 'ArrowRight' });
  });

  it('measures frame timing performance and calculates benchmark statistics', async () => {
    const result = await measureFrameTimes(0.1);
    expect(result.frameCount).toBeGreaterThan(0);
    expect(result.avgFps).toBeGreaterThan(0);
    expect(result.p95Ms).toBeGreaterThan(0);
  });
});
