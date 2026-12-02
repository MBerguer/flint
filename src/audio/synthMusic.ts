/** Procedural Heavy-Rock & 16-Bit Chiptune Music Synthesizer (Web Audio API). */

import { ROCK_SONGS } from './rockSongs';
import { getCustomTrackCount, getPlaylistTrackTitle, initCustomAudioPack, playCustomMusic, setOnTrackEnded, stopCustomMusic, updateCustomMusicState } from './customPack';

export type MusicTrack = 'race' | 'menu';

export class SynthMusic {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.5;
  private duckFactor = 1.0;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private currentTrack: MusicTrack = 'race';
  private songIndex = 0;
  private stepIndex = 0;
  private cachedDistCurve: Float32Array<ArrayBuffer> | null = null;

  constructor(muted = false) {
    this.isMuted = muted;
    initCustomAudioPack();
    setOnTrackEnded(() => { if (this.isPlaying && this.currentTrack === 'race') this.nextSong(); });
  }

  public getTrack(): MusicTrack {
    return this.currentTrack;
  }

  public getTrackCount(): number {
    return Math.max(ROCK_SONGS.length, getCustomTrackCount());
  }

  public setSongIndex(index: number): void {
    const count = Math.max(ROCK_SONGS.length, getCustomTrackCount());
    this.songIndex = ((index % count) + count) % count;
    if (this.isPlaying && this.currentTrack === 'race') {
      this.stop();
      this.start();
    }
  }

  public getSongTitle(): string {
    const isRealBrowser = typeof navigator === 'undefined' || !navigator.webdriver;
    if (isRealBrowser) {
      const title = getPlaylistTrackTitle(this.songIndex);
      if (title) return title;
    }
    return ROCK_SONGS[this.songIndex]?.title ?? `CUSTOM TRACK ${this.songIndex + 1}`;
  }

  public nextSong(): string {
    this.setSongIndex(this.songIndex + 1);
    return this.getSongTitle();
  }

  private initContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return null;
    try {
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
      this.masterGain.connect(this.ctx.destination);
    } catch {
      return null;
    }
    return this.ctx;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    updateCustomMusicState(this.volume, muted);
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    this.applyEffectiveVolume();
  }

  public setDuckFactor(factor: number): void {
    this.duckFactor = Math.max(0.2, Math.min(1, factor));
    this.applyEffectiveVolume();
  }

  private applyEffectiveVolume(): void {
    const eff = this.volume * this.duckFactor;
    updateCustomMusicState(eff, this.isMuted);
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setTargetAtTime(eff, this.ctx.currentTime, 0.05);
    }
  }

  public setTrack(track: MusicTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;
    if (this.isPlaying) {
      this.stop();
      this.start();
    }
  }

  public start(): void {
    if (this.isPlaying) return;
    this.isPlaying = true;
    const slot = this.currentTrack === 'menu' ? 'menu' : `track-${this.songIndex + 1}`;
    if (playCustomMusic(slot, this.volume, this.isMuted)) {
      return;
    }
    const ctx = this.initContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.scheduleLoop();
  }

  public stop(): void {
    this.isPlaying = false;
    stopCustomMusic();
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private makeDistortionCurve(amount = 28): Float32Array<ArrayBuffer> {
    const k = amount;
    const n = 256;
    const buffer = new ArrayBuffer(n * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < n; ++i) {
      const x = (i * 2) / n - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private playPowerChord(ctx: AudioContext, dest: AudioNode, time: number, rootFreq: number, dur: number): void {
    const freqs = [rootFreq, rootFreq * 1.498, rootFreq * 2.0];
    if (!this.cachedDistCurve) this.cachedDistCurve = this.makeDistortionCurve(36);
    const waveShaper = ctx.createWaveShaper();
    waveShaper.curve = this.cachedDistCurve;
    waveShaper.oversample = '2x';

    // Guitar amp cabinet EQ: crunchy midrange presence + tight cabinet lowpass
    const presence = ctx.createBiquadFilter();
    presence.type = 'peaking';
    presence.frequency.setValueAtTime(2400, time);
    presence.Q.setValueAtTime(1.6, time);
    presence.gain.setValueAtTime(6, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(3200, time);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.24, time);
    chordGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    waveShaper.connect(presence);
    presence.connect(filter);
    filter.connect(chordGain);
    chordGain.connect(dest);

    for (const f of freqs) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(f, time);
      osc.connect(waveShaper);
      osc.start(time);
      osc.stop(time + dur);
    }
  }

  private playBassNote(ctx: AudioContext, dest: AudioNode, time: number, freq: number, dur: number): void {
    // Punchy dual-oscillator slap bass: triangle sub + saw bite with lowpass envelope
    const subOsc = ctx.createOscillator();
    subOsc.type = 'triangle';
    subOsc.frequency.setValueAtTime(freq * 0.5, time);

    const biteOsc = ctx.createOscillator();
    biteOsc.type = 'sawtooth';
    biteOsc.frequency.setValueAtTime(freq, time);

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1600, time);
    filter.frequency.exponentialRampToValueAtTime(280, time + dur * 0.7);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    subOsc.connect(filter);
    biteOsc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    subOsc.start(time);
    biteOsc.start(time);
    subOsc.stop(time + dur);
    biteOsc.stop(time + dur);
  }

  private playDrum(ctx: AudioContext, dest: AudioNode, time: number, type: 'kick' | 'snare' | 'hihat' | 'crash'): void {
    if (type === 'kick') {
      // Punchy kick: transient click + deep sub drop
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(260, time);
      osc.frequency.exponentialRampToValueAtTime(36, time + 0.12);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.65, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.15);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + 0.15);
    } else if (type === 'snare') {
      // Crack snare: body tone + high sizzle burst
      const tone = ctx.createOscillator();
      tone.type = 'triangle';
      tone.frequency.setValueAtTime(240, time);
      tone.frequency.exponentialRampToValueAtTime(110, time + 0.08);

      const toneGain = ctx.createGain();
      toneGain.gain.setValueAtTime(0.3, time);
      toneGain.gain.exponentialRampToValueAtTime(0.001, time + 0.08);
      tone.connect(toneGain);
      toneGain.connect(dest);
      tone.start(time);
      tone.stop(time + 0.08);

      const bufferSize = ctx.sampleRate * 0.12;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const hp = ctx.createBiquadFilter();
      hp.type = 'highpass';
      hp.frequency.setValueAtTime(950, time);

      const noiseGain = ctx.createGain();
      noiseGain.gain.setValueAtTime(0.4, time);
      noiseGain.gain.exponentialRampToValueAtTime(0.001, time + 0.12);

      noise.connect(hp);
      hp.connect(noiseGain);
      noiseGain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.12);
    } else if (type === 'crash') {
      const bufferSize = ctx.sampleRate * 0.45;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.setValueAtTime(5500, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.45);

      noise.connect(bp);
      bp.connect(gain);
      gain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.45);
    } else {
      // Hi-hat
      const bufferSize = ctx.sampleRate * 0.04;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;
      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(7500, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.15, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.04);
    }
  }

  private playLeadNote(ctx: AudioContext, dest: AudioNode, time: number, freq: number, dur: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(freq, time);
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2600, time);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.11, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    osc.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur + 0.02);
  }

  private scheduleLoop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const dest = this.masterGain;

    if (this.currentTrack === 'race') {
      const song = ROCK_SONGS[this.songIndex % ROCK_SONGS.length]!;
      const beat = 60 / song.bpm;
      const step = beat / 2;
      const now = ctx.currentTime + 0.05;

      this.playDrum(ctx, dest, now, 'crash');
      for (let s = 0; s < 16; s++) {
        const t = now + s * step;
        const chord = song.chords[s] ?? 0;
        const bass = song.bass[s] ?? 0;
        const lead = song.lead[s] ?? 0;
        if (chord > 0) this.playPowerChord(ctx, dest, t, chord, step * 1.45);
        if (bass > 0) this.playBassNote(ctx, dest, t, bass, step * 0.9);
        if (lead > 0) this.playLeadNote(ctx, dest, t, lead, step * 0.85);
        if (song.hat[s]) this.playDrum(ctx, dest, t, 'hihat');
        if (song.kick[s]) this.playDrum(ctx, dest, t, 'kick');
        if (song.snare[s]) this.playDrum(ctx, dest, t, 'snare');
      }

      const totalDuration = 16 * step;
      this.loopTimer = window.setTimeout(() => {
        this.scheduleLoop();
      }, (totalDuration - 0.08) * 1000);
    } else {
      // Menu funk-rock groove: 122 BPM
      const tempo = 122;
      const beat = 60 / tempo;
      const step = beat / 2;
      const now = ctx.currentTime + 0.05;

      // A minor groove (A2=110, C3=130.8, D3=146.8, E3=164.8)
      const groove = [
        { step: 0, freq: 110.0, len: 1.2 },
        { step: 2, freq: 110.0, len: 0.8 },
        { step: 3, freq: 130.8, len: 0.8 },
        { step: 4, freq: 146.8, len: 1.2 },
        { step: 6, freq: 164.8, len: 0.8 },
        { step: 8, freq: 110.0, len: 1.2 },
        { step: 10, freq: 130.8, len: 0.8 },
        { step: 12, freq: 98.0, len: 1.2 },
        { step: 14, freq: 110.0, len: 1.5 },
      ];

      for (const note of groove) {
        const t = now + note.step * step;
        this.playBassNote(ctx, dest, t, note.freq, note.len * step * 0.85);
      }

      for (let s = 0; s < 16; s++) {
        const t = now + s * step;
        this.playDrum(ctx, dest, t, 'hihat');
        if (s === 0 || s === 6 || s === 8 || s === 14) {
          this.playDrum(ctx, dest, t, 'kick');
        }
        if (s === 4 || s === 12) {
          this.playDrum(ctx, dest, t, 'snare');
        }
      }

      const totalDuration = 16 * step;
      this.loopTimer = window.setTimeout(() => {
        this.scheduleLoop();
      }, (totalDuration - 0.08) * 1000);
    }
  }
}
