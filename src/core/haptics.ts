// src/core/haptics.ts - DualSense / Gamepad dual-rumble tactile feedback

export type HapticProfile = 'fire' | 'hit' | 'explosion' | 'boost' | 'land' | 'ram';

interface RumbleSpec {
  duration: number;
  strong: number;
  weak: number;
}

const PROFILES: Record<HapticProfile, RumbleSpec> = {
  fire: { duration: 70, strong: 0.18, weak: 0.45 },
  hit: { duration: 150, strong: 0.55, weak: 0.7 },
  explosion: { duration: 360, strong: 1.0, weak: 0.85 },
  boost: { duration: 140, strong: 0.25, weak: 0.6 },
  land: { duration: 95, strong: 0.4, weak: 0.25 },
  ram: { duration: 110, strong: 0.5, weak: 0.4 },
};

/** Triggers gamepad haptic rumble if a DualSense / XInput controller is connected. Safe no-op otherwise. */
export function triggerHaptic(profile: HapticProfile, padIndex = 0): void {
  if (typeof navigator === 'undefined' || navigator.webdriver) return;
  if (typeof navigator.getGamepads !== 'function') return;
  try {
    const pads = navigator.getGamepads();
    const pad = pads?.[padIndex];
    if (!pad || !pad.connected || !pad.vibrationActuator?.playEffect) return;
    const spec = PROFILES[profile];
    void pad.vibrationActuator.playEffect('dual-rumble', {
      startDelay: 0,
      duration: spec.duration,
      strongMagnitude: spec.strong,
      weakMagnitude: spec.weak,
    }).catch(() => {});
  } catch {
    // Ignore unsupported browser haptic errors
  }
}
