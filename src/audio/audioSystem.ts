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

  /**
   * Silences every channel without touching the player's options. Used when the game is driven by tests or the
   * debug API, so automated runs never play the announcer or music through the speakers.
   */
  private silent = false;

  public setSilent(silent: boolean): void {
    this.silent = silent;
    this.music.setMuted(silent || !this.options.music);
    this.sfx.setMuted(silent || !this.options.sfx);
    this.announcer.setMuted(silent || !this.options.announcer);
    if (silent) this.music.stop();
  }

  public setMusic(enabled: boolean): void {
    this.options.music = enabled;
    this.music.setMuted(this.silent || !enabled);
    if (enabled && !this.silent) {
      this.music.start();
    } else {
      this.music.stop();
    }
  }

  public setSfx(enabled: boolean): void {
    this.options.sfx = enabled;
    this.sfx.setMuted(this.silent || !enabled);
  }

  public setAnnouncer(enabled: boolean): void {
    this.options.announcer = enabled;
    this.announcer.setMuted(this.silent || !enabled);
  }

  public startMusic(): void {
    if (this.options.music && !this.silent) {
      this.music.start();
    }
  }

  public stopMusic(): void {
    this.music.stop();
  }

  public setMusicTrack(track: 'race' | 'menu'): void {
    this.music.setTrack(track);
  }

  public updateEngine(speed: number, maxSpeed: number, grounded: boolean): void {
    this.sfx.updateEngine(speed, maxSpeed, grounded);
  }

  public stopEngine(): void {
    this.sfx.stopEngine();
  }

  public setRaceSong(index: number): void {
    this.music.setSongIndex(index);
  }

  public getRaceSongTitle(): string {
    return this.music.getSongTitle();
  }

  public nextRaceSong(): string {
    return this.music.nextSong();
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
          ev.type === 'race_start' ||
          ev.type === 'player_destroyed' ||
          ev.type === 'about_to_blow' ||
          ev.type === 'last_lap';
        this.announcer.speak(phrase, isPriority);
      }
    }
  }
}
