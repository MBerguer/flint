import type { SfxId } from './types';
import { calculateGearShiftFrequency } from './soundMap';
import { createSpatialTarget, type SpatialParams } from './spatialMix';

/**
 * Procedural Sound Effects Synthesizer
 * Produces crisp, heavy retro-futuristic audio effects for engine revs, laser shots,
 * multi-tier detonations, pickups, nitro sweeps, and collisions via Web Audio API.
 */
export class SfxEngine {
  private ctx: AudioContext | null = null;
  private isMuted = false;
  private volume = 0.6;
  private masterGain: GainNode | null = null;

  // Engine loop nodes (V8 monster-truck synth: fundamental + sub rumble + exhaust roar noise)
  private engineOsc: OscillatorNode | null = null;
  private engineSubOsc: OscillatorNode | null = null;
  private engineDetuneOsc: OscillatorNode | null = null;
  private engineNoiseNode: AudioBufferSourceNode | null = null;
  private engineNoiseFilter: BiquadFilterNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineStarted = false;
  private lastEngineUpdate = 0;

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

  public play(id: SfxId, spatial?: SpatialParams): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    const target = createSpatialTarget(ctx, this.masterGain, spatial);
    switch (id) {
      case 'sfx_laser': this.playLaser(ctx, target, now); break;
      case 'sfx_mine_drop': this.playMineDrop(ctx, target, now); break;
      case 'sfx_hit': this.playHit(ctx, target, now); break;
      case 'sfx_explosion': this.playExplosion(ctx, target, now); break;
      case 'sfx_pickup_money': this.playPickupMoney(ctx, target, now); break;
      case 'sfx_pickup_armor': this.playPickupArmor(ctx, target, now); break;
      case 'sfx_nitro': this.playNitro(ctx, target, now); break;
      case 'sfx_jump': this.playJump(ctx, target, now); break;
      case 'sfx_drift': this.playDrift(ctx, target, now); break;
      case 'sfx_ram': this.playRam(ctx, target, now); break;
      case 'sfx_finish': this.playFinish(ctx, target, now); break;
      default: break;
    }
  }

  /** Immediately silences the continuous engine loop (menus, pause, death). */
  public stopEngine(): void {
    if (this.engineGain && this.ctx) {
      const now = this.ctx.currentTime;
      this.engineGain.gain.cancelScheduledValues(now);
      this.engineGain.gain.setTargetAtTime(0, now, 0.025);
    }
  }

  public updateEngine(speed: number, maxSpeed: number, grounded: boolean): void {
    if (this.isMuted) { this.stopEngine(); return; }
    const ctx = this.initContext();
    if (!ctx || !this.masterGain || ctx.state === 'suspended') return;
    if (!this.engineStarted) this.startEngine(ctx);

    if (this.engineOsc && this.engineSubOsc && this.engineDetuneOsc && this.engineFilter && this.engineGain) {
      const now = ctx.currentTime;
      if (now - this.lastEngineUpdate < 0.04) return;
      this.lastEngineUpdate = now;
      const ratio = Math.max(0, Math.min(1.2, speed / Math.max(1, maxSpeed)));
      const baseFreq = calculateGearShiftFrequency(speed, maxSpeed) * 0.52;
      const targetFreq = grounded ? baseFreq : baseFreq * 1.28;
      const ramp = (param: AudioParam, val: number, tc: number) => {
        param.cancelScheduledValues(now);
        param.setTargetAtTime(val, now, tc);
      };
      ramp(this.engineOsc.frequency, targetFreq, 0.045);
      ramp(this.engineSubOsc.frequency, targetFreq * 0.5, 0.045);
      ramp(this.engineDetuneOsc.frequency, targetFreq * 1.022, 0.045);
      ramp(this.engineFilter.frequency, 180 + ratio * 820, 0.05);
      if (this.engineNoiseFilter) ramp(this.engineNoiseFilter.frequency, 160 + ratio * 650, 0.05);
      const gainLevel = speed < 0.8 ? 0.04 : 0.065 + ratio * 0.135;
      ramp(this.engineGain.gain, gainLevel, 0.05);
    }
  }

  private startEngine(ctx: AudioContext): void {
    if (!this.masterGain) return;
    try {
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.setValueAtTime(38, ctx.currentTime);
      this.engineSubOsc = ctx.createOscillator();
      this.engineSubOsc.type = 'triangle';
      this.engineSubOsc.frequency.setValueAtTime(19, ctx.currentTime);
      this.engineDetuneOsc = ctx.createOscillator();
      this.engineDetuneOsc.type = 'sawtooth';
      this.engineDetuneOsc.detune.setValueAtTime(11, ctx.currentTime);
      this.engineDetuneOsc.frequency.setValueAtTime(39, ctx.currentTime);

      const noiseLen = ctx.sampleRate;
      const noiseBuf = ctx.createBuffer(1, noiseLen, ctx.sampleRate);
      const data = noiseBuf.getChannelData(0);
      for (let i = 0; i < noiseLen; i++) data[i] = (Math.random() * 2 - 1) * 0.35;
      this.engineNoiseNode = ctx.createBufferSource();
      this.engineNoiseNode.buffer = noiseBuf;
      this.engineNoiseNode.loop = true;
      this.engineNoiseFilter = ctx.createBiquadFilter();
      this.engineNoiseFilter.type = 'bandpass';
      this.engineNoiseFilter.frequency.setValueAtTime(220, ctx.currentTime);
      this.engineNoiseFilter.Q.setValueAtTime(1.4, ctx.currentTime);

      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.setValueAtTime(240, ctx.currentTime);
      this.engineGain = ctx.createGain();
      this.engineGain.gain.setValueAtTime(0, ctx.currentTime);

      this.engineOsc.connect(this.engineFilter);
      this.engineSubOsc.connect(this.engineFilter);
      this.engineDetuneOsc.connect(this.engineFilter);
      this.engineNoiseNode.connect(this.engineNoiseFilter);
      this.engineNoiseFilter.connect(this.engineGain);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineSubOsc.start();
      this.engineDetuneOsc.start();
      this.engineNoiseNode.start();
      this.engineStarted = true;
    } catch { /* Audio autoplay policy */ }
  }

  private playLaser(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Punchy plasma beam: resonant frequency sweep + transient click
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(1100, now);
    osc.frequency.exponentialRampToValueAtTime(85, now + 0.14);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 3.5;
    bp.frequency.setValueAtTime(1200, now);
    bp.frequency.exponentialRampToValueAtTime(120, now + 0.14);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.42, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.14);
  }

  private playMineDrop(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1600, now);
    osc.frequency.exponentialRampToValueAtTime(480, now + 0.09);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.09);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.09);
  }

  private playHit(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Heavy metal car-to-car impact: low shockwave thud + crunch
    const thud = ctx.createOscillator();
    thud.type = 'triangle';
    thud.frequency.setValueAtTime(150, now);
    thud.frequency.exponentialRampToValueAtTime(35, now + 0.11);

    const thudGain = ctx.createGain();
    thudGain.gain.setValueAtTime(0.55, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);

    thud.connect(thudGain);
    thudGain.connect(dest);
    thud.start(now);
    thud.stop(now + 0.11);
  }

  private playExplosion(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Multi-tier explosion: Layer 1 Sub-bass shockwave (140Hz->24Hz)
    const sub = ctx.createOscillator();
    sub.type = 'sine';
    sub.frequency.setValueAtTime(140, now);
    sub.frequency.exponentialRampToValueAtTime(24, now + 0.55);

    const subGain = ctx.createGain();
    subGain.gain.setValueAtTime(0.65, now);
    subGain.gain.exponentialRampToValueAtTime(0.001, now + 0.55);

    sub.connect(subGain);
    subGain.connect(dest);
    sub.start(now);
    sub.stop(now + 0.55);

    // Layer 2: Fireball & debris noise burst
    const bufferSize = ctx.sampleRate * 0.65;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(1200, now);
    filter.frequency.exponentialRampToValueAtTime(60, now + 0.65);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.7, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.65);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.65);
  }

  private playPickupMoney(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Crisp gold bar chime: bell chime chords with high metallic ring
    const chord = [1046.5, 1318.5, 1567.98, 2093.0]; // C6, E6, G6, C7
    chord.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.035);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.28, now + i * 0.035);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.035 + 0.12);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.035);
      osc.stop(now + i * 0.035 + 0.12);
    });
  }

  private playPickupArmor(ctx: AudioContext, dest: AudioNode, now: number): void {
    const notes = [440, 554.37, 659.25, 880]; // A major arpeggio
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i]!, now + i * 0.05);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.32, now + i * 0.05);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.05 + 0.16);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.05);
      osc.stop(now + i * 0.05 + 0.16);
    }
  }

  private playNitro(ctx: AudioContext, dest: AudioNode, now: number): void {
    // Roaring rocket afterburner: low rumble + resonant sweep
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(140, now);
    osc.frequency.exponentialRampToValueAtTime(840, now + 0.45);

    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 2.0;
    bp.frequency.setValueAtTime(300, now);
    bp.frequency.exponentialRampToValueAtTime(2200, now + 0.45);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.48, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc.connect(bp);
    bp.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.45);
  }

  private playJump(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(580, now + 0.22);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.22);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.22);
  }

  private playFinish(ctx: AudioContext, dest: AudioNode, now: number): void {
    const notes = [587.33, 659.25, 783.99, 880.0, 1174.66];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[i]!, now + i * 0.08);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.14);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.14);
    }
  }

  private playDrift(ctx: AudioContext, dest: AudioNode, now: number): void {
    const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.14), ctx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = (Math.random() * 2 - 1) * 0.6;
    const src = ctx.createBufferSource();
    src.buffer = buf;
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.setValueAtTime(1650, now);
    bp.Q.setValueAtTime(6.0, now);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    src.connect(bp); bp.connect(gain); gain.connect(dest);
    src.start(now); src.stop(now + 0.14);
  }

  private playRam(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(38, now + 0.16);
    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.45, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain); gain.connect(dest);
    osc.start(now); osc.stop(now + 0.16);
  }
}
