import { ArenaVoiceEngine } from './voiceSynth';
import { initCustomAudioPack, playCustomVoice } from './customPack';

/**
 * Larry "Supermouth" Huffman Announcer
 * Commentary engine driven by Web Audio formant speech synthesis with arena acoustic processing.
 * Dispatches monster-truck race calls according to RESEARCH.md section 7.1.
 */
export class Announcer {
  private isMuted = false;
  private lastSpokenTime = 0;
  private minInterval = 2.0; // seconds between commentary lines to prevent voice spam
  public readonly voice: ArenaVoiceEngine;

  constructor(muted = false) {
    this.isMuted = muted;
    this.voice = new ArenaVoiceEngine(muted);
    initCustomAudioPack();
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    this.voice.setMuted(muted);
  }

  public speak(phrase: string, highPriority = false): void {
    if (this.isMuted) return;

    const now = typeof performance !== 'undefined' ? performance.now() / 1000 : Date.now() / 1000;
    if (!highPriority && now - this.lastSpokenTime < this.minInterval) {
      return;
    }

    this.lastSpokenTime = now;
    if (playCustomVoice(phrase, this.isMuted)) return;
    this.voice.speakPhrase(phrase);
  }
}
