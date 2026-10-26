/**
 * Procedural Heavy-Rock Music Synthesizer
 * Generates an authentic driving hard-rock / heavy metal loop (E minor pentatonic riff,
 * heavy distorted guitar power chords with overdrive, driving bass, and acoustic rock drums)
 * using the Web Audio API without any external copyright-encumbered audio assets.
 */

export class SynthMusic {
  private ctx: AudioContext | null = null;
  private isPlaying = false;
  private isMuted = false;
  private volume = 0.5;
  private masterGain: GainNode | null = null;
  private loopTimer: number | null = null;
  private tempo = 138; // BPM

  constructor(muted = false) {
    this.isMuted = muted;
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
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : this.volume, this.ctx.currentTime);
    }
  }

  public setVolume(vol: number): void {
    this.volume = Math.max(0, Math.min(1, vol));
    if (this.masterGain && this.ctx && !this.isMuted) {
      this.masterGain.gain.setValueAtTime(this.volume, this.ctx.currentTime);
    }
  }

  public start(): void {
    if (this.isPlaying) return;
    const ctx = this.initContext();
    if (!ctx) return;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
    this.isPlaying = true;
    this.scheduleLoop();
  }

  public stop(): void {
    this.isPlaying = false;
    if (this.loopTimer !== null) {
      window.clearTimeout(this.loopTimer);
      this.loopTimer = null;
    }
  }

  private makeDistortionCurve(amount = 25): Float32Array<ArrayBuffer> {
    const k = typeof amount === 'number' ? amount : 25;
    const nSamples = 256;
    const buffer = new ArrayBuffer(nSamples * 4);
    const curve = new Float32Array(buffer);
    const deg = Math.PI / 180;
    for (let i = 0; i < nSamples; ++i) {
      const x = (i * 2) / nSamples - 1;
      curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x));
    }
    return curve;
  }

  private playPowerChord(ctx: AudioContext, dest: AudioNode, time: number, rootFreq: number, dur: number): void {
    // Power chord: root + fifth + octave (e.g. E2 82.4Hz, B2 123.5Hz, E3 164.8Hz)
    const freqs = [rootFreq, rootFreq * 1.498, rootFreq * 2.0];
    const waveShaper = ctx.createWaveShaper();
    waveShaper.curve = this.makeDistortionCurve(30);
    waveShaper.oversample = '2x';

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2400, time);

    const chordGain = ctx.createGain();
    chordGain.gain.setValueAtTime(0.18, time);
    chordGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    waveShaper.connect(filter);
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
    const osc = ctx.createOscillator();
    osc.type = 'triangle';
    osc.frequency.setValueAtTime(freq / 2, time);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, time);
    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(time);
    osc.stop(time + dur);
  }

  private playDrum(ctx: AudioContext, dest: AudioNode, time: number, type: 'kick' | 'snare' | 'hihat'): void {
    if (type === 'kick') {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, time);
      osc.frequency.exponentialRampToValueAtTime(32, time + 0.12);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.5, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.14);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(time);
      osc.stop(time + 0.14);
    } else if (type === 'snare') {
      // Noise burst for snare snap
      const bufferSize = ctx.sampleRate * 0.1;
      const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
      const data = buffer.getChannelData(0);
      for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

      const noise = ctx.createBufferSource();
      noise.buffer = buffer;

      const filter = ctx.createBiquadFilter();
      filter.type = 'highpass';
      filter.frequency.setValueAtTime(800, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.1);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.1);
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
      filter.frequency.setValueAtTime(7000, time);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.12, time);
      gain.gain.exponentialRampToValueAtTime(0.001, time + 0.04);

      noise.connect(filter);
      filter.connect(gain);
      gain.connect(dest);
      noise.start(time);
      noise.stop(time + 0.04);
    }
  }

  private scheduleLoop(): void {
    if (!this.isPlaying || !this.ctx || !this.masterGain) return;

    const ctx = this.ctx;
    const dest = this.masterGain;
    const beat = 60 / this.tempo;
    const step = beat / 2; // 8th note
    const now = ctx.currentTime + 0.05;

    // 16-step heavy rock bar progression (E - G - A - Bb - A - G - E)
    // E2=82.41, G2=98.00, A2=110.00, Bb2=116.54, D2=73.42
    const riff = [
      { step: 0, freq: 82.41, len: 1.5 },
      { step: 2, freq: 82.41, len: 1.0 },
      { step: 3, freq: 98.00, len: 1.0 },
      { step: 4, freq: 110.00, len: 1.5 },
      { step: 6, freq: 116.54, len: 1.0 },
      { step: 7, freq: 110.00, len: 1.0 },
      { step: 8, freq: 98.00, len: 1.5 },
      { step: 10, freq: 82.41, len: 1.0 },
      { step: 11, freq: 82.41, len: 1.0 },
      { step: 12, freq: 73.42, len: 1.5 },
      { step: 14, freq: 82.41, len: 1.8 },
    ];

    for (const note of riff) {
      const t = now + note.step * step;
      this.playPowerChord(ctx, dest, t, note.freq, note.len * step * 0.9);
      this.playBassNote(ctx, dest, t, note.freq, note.len * step * 0.9);
    }

    // Drums across 16 steps (2 bars)
    for (let s = 0; s < 16; s++) {
      const t = now + s * step;
      // Hihat on every 8th note
      this.playDrum(ctx, dest, t, 'hihat');
      // Kick on 0, 4, 8, 10
      if (s === 0 || s === 4 || s === 8 || s === 10) {
        this.playDrum(ctx, dest, t, 'kick');
      }
      // Snare on 2, 6, 12, 14
      if (s === 2 || s === 6 || s === 12 || s === 14) {
        this.playDrum(ctx, dest, t, 'snare');
      }
    }

    const totalDuration = 16 * step;
    this.loopTimer = window.setTimeout(() => {
      this.scheduleLoop();
    }, (totalDuration - 0.1) * 1000);
  }
}
