/**
 * Larry "Supermouth" Huffman Announcer
 * Synthesizes voice lines using the browser's SpeechSynthesis API with Larry's signature
 * high-energy, fast-talking monster-truck commentator style.
 */

export class Announcer {
  private isMuted = false;
  private lastSpokenTime = 0;
  private minInterval = 2.2; // seconds between commentary lines to prevent voice spam

  constructor(muted = false) {
    this.isMuted = muted;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.isMuted && typeof window !== 'undefined' && 'speechSynthesis' in window) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // Ignore synthesis abort errors
      }
    }
  }

  public speak(phrase: string, highPriority = false): void {
    if (this.isMuted) return;
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const now = performance.now() / 1000;
    if (!highPriority && now - this.lastSpokenTime < this.minInterval) {
      return;
    }

    try {
      if (highPriority) {
        window.speechSynthesis.cancel();
      }

      const utterance = new SpeechSynthesisUtterance(phrase);
      // Larry "Supermouth" delivery: slightly higher pitch, accelerated cadence
      utterance.rate = 1.25;
      utterance.pitch = 1.15;
      utterance.volume = 1.0;

      // Select an English voice if available
      const voices = window.speechSynthesis.getVoices();
      const engVoice = voices.find((v) => v.lang.startsWith('en') && v.name.includes('Male')) ||
                       voices.find((v) => v.lang.startsWith('en'));
      if (engVoice) utterance.voice = engVoice;

      window.speechSynthesis.speak(utterance);
      this.lastSpokenTime = now;
    } catch {
      // Browser speech synthesis restrictions or blocked permission
    }
  }
}
