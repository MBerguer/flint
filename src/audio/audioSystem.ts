import type { SimEvent, AudioOptions } from './types';
import { mapEventToSfx, mapEventToLarryPhrase } from './soundMap';
import { SynthMusic } from './synthMusic';
import { SfxEngine } from './sfx';
import { Announcer } from './announcer';

export class AudioSystem {
  public readonly options: AudioOptions;
  public readonly music: SynthMusic;
  public readonly sfx: SfxEngine;
  public readonly announcer: Announcer;

  constructor(options?: Partial<AudioOptions>) {
    this.options = {
      music: options?.music ?? true,
      sfx: options?.sfx ?? true,
      announcer: options?.announcer ?? true,
      volume: options?.volume ?? 0.8,
    };

    this.music = new SynthMusic(!this.options.music);
    this.sfx = new SfxEngine(!this.options.sfx);
    this.announcer = new Announcer(!this.options.announcer);
  }

  public setMusic(enabled: boolean): void {
    this.options.music = enabled;
    this.music.setMuted(!enabled);
    if (enabled) {
      this.music.start();
    } else {
      this.music.stop();
    }
  }

  public setSfx(enabled: boolean): void {
    this.options.sfx = enabled;
    this.sfx.setMuted(!enabled);
  }

  public setAnnouncer(enabled: boolean): void {
    this.options.announcer = enabled;
    this.announcer.setMuted(!enabled);
  }

  public startMusic(): void {
    if (this.options.music) {
      this.music.start();
    }
  }

  public stopMusic(): void {
    this.music.stop();
  }

  public updateEngine(speed: number, maxSpeed: number, grounded: boolean): void {
    this.sfx.updateEngine(speed, maxSpeed, grounded);
  }

  public handleEvents(events: SimEvent[]): void {
    for (const ev of events) {
      // 1. Play SFX
      const sfxId = mapEventToSfx(ev);
      if (sfxId) {
        this.sfx.play(sfxId);
      }

      // 2. Announcer commentary
      const phrase = mapEventToLarryPhrase(ev);
      if (phrase) {
        const isPriority =
          ev.type === 'finished' ||
          ev.type === 'player_destroyed' ||
          ev.type === 'last_lap';
        this.announcer.speak(phrase, isPriority);
      }
    }
  }
}
