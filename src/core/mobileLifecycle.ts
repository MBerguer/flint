// src/core/mobileLifecycle.ts - Mobile touch controls, iOS audio unlock & background auto-pause lifecycle

import { createTouchControls } from '../ui/touchControls';
import type { KeyboardInput } from './input';
import type { AudioSystem } from '../audio/audioSystem';

export interface MobileLifecycleHandle {
  setRacing(racing: boolean): void;
}

/** Wires arcade touch controls, iOS Safari touchstart audio unlock, and background tab/app audio suspension. */
export function mountMobileLifecycle(
  uiRoot: HTMLElement,
  input: KeyboardInput,
  audio: AudioSystem,
): MobileLifecycleHandle {
  const touch = createTouchControls(uiRoot, (state) => input.setTouchInput(state));

  // iOS Safari & WKWebView require a user touch gesture to unlock Web Audio & HTMLAudioElement
  window.addEventListener('touchstart', () => audio.startMusic(), { once: true, passive: true });

  // Pause engine & mute music when app/tab goes to background on iOS/Android, restore on return
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      audio.stopEngine();
      audio.setSilent(true);
    } else {
      audio.setSilent(false);
    }
  });

  let lastRacing = false;
  return {
    setRacing(racing: boolean) {
      if (racing === lastRacing) return;
      lastRacing = racing;
      touch.setVisible(racing);
    },
  };
}
