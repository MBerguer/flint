// src/audio/podiumCeremony.ts - Sequential 1st/2nd/3rd podium announcer ceremony with smooth music fade-out

import type { RaceResultEntry } from '../sim/race';
import type { AudioSystem } from './audioSystem';
import { mapEventToLarryPhrase } from './soundMap';

let activeTimers: number[] = [];

/** Cancels any pending podium callouts (e.g. if the player clicks Continue early). */
export function cancelPodiumCeremony(): void {
  for (const id of activeTimers) {
    window.clearTimeout(id);
  }
  activeTimers = [];
}

/**
 * Fades out race music and sequentially calls out 1st, 2nd, and 3rd place on the podium
 * just like the 1993 SNES Rock n' Roll Racing trophy ceremony.
 */
export function startPodiumCeremony(
  results: readonly RaceResultEntry[],
  driverNames: readonly string[],
  audio: AudioSystem,
  onHighlightPlace?: (place: number, phrase?: string) => void,
): void {
  cancelPodiumCeremony();
  if (typeof window === 'undefined') return;
  audio.fadeOutMusic(750);

  const top3 = results.slice(0, 3);
  const delaysMs = [500, 2650, 4650];

  top3.forEach((entry, idx) => {
    const id = window.setTimeout(() => {
      const name = driverNames[entry.carIndex] ?? `Car ${entry.carIndex + 1}`;
      const phrase = mapEventToLarryPhrase({
        type: 'finished',
        carIndex: entry.carIndex,
        driverName: name,
        place: entry.place,
      });
      onHighlightPlace?.(entry.place, phrase ?? undefined);
      if (phrase) audio.announcer.speak(phrase, true);
    }, delaysMs[idx]!);
    activeTimers.push(id);
  });
}
