import type { SfxId } from './types';
import { calculateEngineFrequency } from './soundMap';

/**
 * Procedural Sound Effects Synthesizer
 * Produces crisp chiptune/retro-futuristic audio effects for engine revs, laser shots,
 * mine detonations, pickups, nitro sweeps, and collisions via Web Audio API.
 */
export class SfxEngine {
  private ctx: AudioContext | null = null;
  private isMuted = false;
  private volume = 0.6;
  private masterGain: GainNode | null = null;

  // Engine loop nodes
  private engineOsc: OscillatorNode | null = null;
  private engineFilter: BiquadFilterNode | null = null;
  private engineGain: GainNode | null = null;
  private engineStarted = false;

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

  public play(id: SfxId): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const now = ctx.currentTime;
    switch (id) {
      case 'sfx_laser':
        this.playLaser(ctx, this.masterGain, now);
        break;
      case 'sfx_mine_drop':
        this.playMineDrop(ctx, this.masterGain, now);
        break;
      case 'sfx_hit':
        this.playHit(ctx, this.masterGain, now);
        break;
      case 'sfx_explosion':
        this.playExplosion(ctx, this.masterGain, now);
        break;
      case 'sfx_pickup_money':
        this.playPickupMoney(ctx, this.masterGain, now);
        break;
      case 'sfx_pickup_armor':
        this.playPickupArmor(ctx, this.masterGain, now);
        break;
      case 'sfx_nitro':
        this.playNitro(ctx, this.masterGain, now);
        break;
      case 'sfx_jump':
        this.playJump(ctx, this.masterGain, now);
        break;
      case 'sfx_finish':
        this.playFinish(ctx, this.masterGain, now);
        break;
      default:
        break;
    }
  }

  public updateEngine(speed: number, maxSpeed: number, grounded: boolean): void {
    if (this.isMuted) {
      if (this.engineGain && this.ctx) {
        this.engineGain.gain.setValueAtTime(0, this.ctx.currentTime);
      }
      return;
    }

    const ctx = this.initContext();
    if (!ctx || !this.masterGain) return;

    if (!this.engineStarted) {
      this.startEngine(ctx);
    }

    if (this.engineOsc && this.engineFilter && this.engineGain) {
      const now = ctx.currentTime;
      const freq = calculateEngineFrequency(speed, maxSpeed);
      this.engineOsc.frequency.setTargetAtTime(grounded ? freq : freq * 1.3, now, 0.05);
      const cutoff = 300 + (speed / Math.max(1, maxSpeed)) * 1200;
      this.engineFilter.frequency.setTargetAtTime(cutoff, now, 0.05);
      this.engineGain.gain.setTargetAtTime(0.2, now, 0.05);
    }
  }

  private startEngine(ctx: AudioContext): void {
    if (!this.masterGain) return;
    try {
      this.engineOsc = ctx.createOscillator();
      this.engineOsc.type = 'sawtooth';
      this.engineOsc.frequency.setValueAtTime(55, ctx.currentTime);

      this.engineFilter = ctx.createBiquadFilter();
      this.engineFilter.type = 'lowpass';
      this.engineFilter.frequency.setValueAtTime(400, ctx.currentTime);

      this.engineGain = ctx.createGain();
      this.engineGain.gain.setValueAtTime(0.01, ctx.currentTime);

      this.engineOsc.connect(this.engineFilter);
      this.engineFilter.connect(this.engineGain);
      this.engineGain.connect(this.masterGain);

      this.engineOsc.start();
      this.engineStarted = true;
    } catch {
      // Audio autoplay policy or hardware restriction
    }
  }

  private playLaser(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(880, now);
    osc.frequency.exponentialRampToValueAtTime(110, now + 0.12);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.35, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.12);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.12);
  }

  private playMineDrop(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(1400, now);
    osc.frequency.exponentialRampToValueAtTime(600, now + 0.08);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.3, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playHit(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'square';
    osc.frequency.setValueAtTime(120, now);
    osc.frequency.exponentialRampToValueAtTime(40, now + 0.08);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.08);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.08);
  }

  private playExplosion(ctx: AudioContext, dest: AudioNode, now: number): void {
    const bufferSize = ctx.sampleRate * 0.5;
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) data[i] = Math.random() * 2 - 1;

    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(900, now);
    filter.frequency.exponentialRampToValueAtTime(80, now + 0.5);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.6, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.5);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);
    noise.start(now);
    noise.stop(now + 0.5);
  }

  private playPickupMoney(ctx: AudioContext, dest: AudioNode, now: number): void {
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(notes[i]!, now + i * 0.04);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, now + i * 0.04);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.04 + 0.07);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.04);
      osc.stop(now + i * 0.04 + 0.07);
    }
  }

  private playPickupArmor(ctx: AudioContext, dest: AudioNode, now: number): void {
    const notes = [440, 554.37, 659.25]; // A major triad
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(notes[i]!, now + i * 0.06);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.3, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.15);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.15);
    }
  }

  private playNitro(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(180, now);
    osc.frequency.exponentialRampToValueAtTime(720, now + 0.4);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.4);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.4);
  }

  private playJump(ctx: AudioContext, dest: AudioNode, now: number): void {
    const osc = ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(540, now + 0.2);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.25, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);

    osc.connect(gain);
    gain.connect(dest);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  private playFinish(ctx: AudioContext, dest: AudioNode, now: number): void {
    const notes = [587.33, 659.25, 783.99, 880.0];
    for (let i = 0; i < notes.length; i++) {
      const osc = ctx.createOscillator();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(notes[i]!, now + i * 0.08);

      const gain = ctx.createGain();
      gain.gain.setValueAtTime(0.35, now + i * 0.08);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.08 + 0.12);

      osc.connect(gain);
      gain.connect(dest);
      osc.start(now + i * 0.08);
      osc.stop(now + i * 0.08 + 0.12);
    }
  }
}
