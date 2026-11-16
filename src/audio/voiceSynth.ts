/**
 * Monster-Truck Arena Voice Synthesizer for Larry "Supermouth" Huffman.
 * Replaces window.speechSynthesis with an authentic Web Audio formant synthesis pipeline:
 * resonant vocal tract filters (F1/F2/F3), glottal pulse train, unvoiced consonant noise bursts,
 * megaphone bandpass EQ, overdrive distortion, stadium slapback echo, and aggressive arena compression.
 */

interface FormantTarget {
  f1: number;
  f2: number;
  f3: number;
}

const VOWEL_FORMANTS: Record<string, FormantTarget> = {
  aa: { f1: 720, f2: 1240, f3: 2500 }, // car, warp, jam, knock
  eh: { f1: 530, f2: 1840, f3: 2550 }, // set, get, head, sec
  ee: { f1: 280, f2: 2250, f3: 2950 }, // green, weak, lead
  ih: { f1: 400, f2: 1950, f3: 2600 }, // hit, rip, in, is
  oh: { f1: 540, f2: 880, f3: 2400 },  // blow, over, road
  oo: { f1: 320, f2: 850, f3: 2250 },  // to, who, shoot
  ay: { f1: 660, f2: 1400, f3: 2500 }, // snake, place, light, way
  aw: { f1: 680, f2: 1050, f3: 2400 }, // launch, wrong, drop
  er: { f1: 480, f2: 1350, f3: 1700 }, // first, third, over
};

interface Syllable {
  consonantLead?: 's' | 'sh' | 't' | 'k' | 'p' | 'f' | 'h' | 'n' | 'm' | 'l' | 'r' | 'b' | 'd' | 'g' | 'j';
  vowel: keyof typeof VOWEL_FORMANTS;
  consonantTrail?: 's' | 'sh' | 't' | 'k' | 'p' | 'f' | 'n' | 'm' | 'l' | 'd' | 'g' | 'z' | 'j';
  pitchOffset?: number;
}

const PHONETIC_DICT: Record<string, Syllable[]> = {
  snake: [{ consonantLead: 's', vowel: 'ay', consonantTrail: 'k', pitchOffset: 25 }],
  rip: [{ consonantLead: 'r', vowel: 'ih', consonantTrail: 'p', pitchOffset: 20 }],
  shred: [{ consonantLead: 'sh', vowel: 'eh', consonantTrail: 'd', pitchOffset: 20 }],
  viper: [{ consonantLead: 'f', vowel: 'ay', pitchOffset: 25 }, { consonantLead: 'p', vowel: 'er', pitchOffset: 0 }],
  tarquinn: [{ consonantLead: 't', vowel: 'aa', pitchOffset: 20 }, { consonantLead: 'k', vowel: 'ih', consonantTrail: 'n', pitchOffset: 10 }],
  jake: [{ consonantLead: 'j', vowel: 'ay', consonantTrail: 'k', pitchOffset: 25 }],
  kat: [{ consonantLead: 'k', vowel: 'aa', consonantTrail: 't', pitchOffset: 20 }],
  ivan: [{ vowel: 'ay', pitchOffset: 25 }, { consonantLead: 'f', vowel: 'aa', consonantTrail: 'n', pitchOffset: 0 }],
  cyberhawk: [{ consonantLead: 's', vowel: 'ay', pitchOffset: 20 }, { consonantLead: 'b', vowel: 'er' }, { consonantLead: 'h', vowel: 'aw', consonantTrail: 'k', pitchOffset: 30 }],
  hawk: [{ consonantLead: 'h', vowel: 'aw', consonantTrail: 'k', pitchOffset: 25 }],
  olaf: [{ vowel: 'oh', pitchOffset: 15 }, { consonantLead: 'l', vowel: 'aa', consonantTrail: 'f', pitchOffset: 0 }],
  driver: [{ consonantLead: 'd', vowel: 'ay', pitchOffset: 20 }, { consonantLead: 'f', vowel: 'er', pitchOffset: 0 }],
  jams: [{ consonantLead: 'j', vowel: 'aa', consonantTrail: 'z', pitchOffset: 30 }],
  into: [{ vowel: 'ih', consonantTrail: 'n', pitchOffset: 10 }, { consonantLead: 't', vowel: 'oo', pitchOffset: 5 }],
  first: [{ consonantLead: 'f', vowel: 'er', consonantTrail: 's', pitchOffset: 35 }],
  last: [{ consonantLead: 'l', vowel: 'aa', consonantTrail: 's', pitchOffset: 25 }],
  lap: [{ consonantLead: 'l', vowel: 'aa', consonantTrail: 'p', pitchOffset: 20 }],
  gets: [{ consonantLead: 'g', vowel: 'eh', consonantTrail: 's', pitchOffset: 15 }],
  hammered: [{ consonantLead: 'h', vowel: 'aa', pitchOffset: 30 }, { consonantLead: 'm', vowel: 'er', consonantTrail: 'd', pitchOffset: 10 }],
  lights: [{ consonantLead: 'l', vowel: 'ay', consonantTrail: 's', pitchOffset: 35 }],
  him: [{ consonantLead: 'h', vowel: 'ih', consonantTrail: 'm', pitchOffset: 10 }],
  up: [{ vowel: 'aa', consonantTrail: 'p', pitchOffset: 25 }],
  is: [{ vowel: 'ih', consonantTrail: 'z', pitchOffset: 10 }],
  about: [{ vowel: 'aa', pitchOffset: 10 }, { consonantLead: 'b', vowel: 'aw', consonantTrail: 't', pitchOffset: 25 }],
  to: [{ consonantLead: 't', vowel: 'oo', pitchOffset: 15 }],
  blow: [{ consonantLead: 'b', vowel: 'oh', pitchOffset: 35 }],
  headed: [{ consonantLead: 'h', vowel: 'eh', pitchOffset: 20 }, { consonantLead: 'd', vowel: 'ih', consonantTrail: 'd', pitchOffset: 5 }],
  the: [{ consonantLead: 'd', vowel: 'eh', pitchOffset: 10 }],
  wrong: [{ consonantLead: 'r', vowel: 'aw', consonantTrail: 'g', pitchOffset: 25 }],
  way: [{ vowel: 'ay', pitchOffset: 30 }],
  launches: [{ consonantLead: 'l', vowel: 'aw', consonantTrail: 'n', pitchOffset: 35 }, { consonantLead: 'sh', vowel: 'ih', consonantTrail: 'z', pitchOffset: 10 }],
  himself: [{ consonantLead: 'h', vowel: 'ih', consonantTrail: 'm', pitchOffset: 15 }, { consonantLead: 's', vowel: 'eh', consonantTrail: 'f', pitchOffset: 25 }],
  hits: [{ consonantLead: 'h', vowel: 'ih', consonantTrail: 's', pitchOffset: 25 }],
  warp: [{ vowel: 'aw', consonantTrail: 'p', pitchOffset: 35 }],
  scores: [{ consonantLead: 's', vowel: 'oh', consonantTrail: 'z', pitchOffset: 25 }],
  a: [{ vowel: 'ay', pitchOffset: 10 }],
  place: [{ consonantLead: 'p', vowel: 'ay', consonantTrail: 's', pitchOffset: 25 }],
  knockout: [{ consonantLead: 'n', vowel: 'aa', consonantTrail: 'k', pitchOffset: 35 }, { vowel: 'aw', consonantTrail: 't', pitchOffset: 20 }],
  finishes: [{ consonantLead: 'f', vowel: 'ih', pitchOffset: 20 }, { consonantLead: 'n', vowel: 'ih', consonantTrail: 'sh', pitchOffset: 10 }],
  second: [{ consonantLead: 's', vowel: 'eh', consonantTrail: 'k', pitchOffset: 25 }, { consonantLead: 'n', vowel: 'aa', consonantTrail: 'd', pitchOffset: 5 }],
  takes: [{ consonantLead: 't', vowel: 'ay', consonantTrail: 's', pitchOffset: 20 }],
  weak: [{ vowel: 'ee', consonantTrail: 'k', pitchOffset: 25 }],
  third: [{ consonantLead: 't', vowel: 'er', consonantTrail: 'd', pitchOffset: 30 }],
  race: [{ consonantLead: 'r', vowel: 'ay', consonantTrail: 's', pitchOffset: 25 }],
  over: [{ vowel: 'oh', pitchOffset: 25 }, { consonantLead: 'f', vowel: 'er', pitchOffset: 10 }],
  stage: [{ consonantLead: 's', vowel: 'ay', consonantTrail: 'j', pitchOffset: 25 }],
  set: [{ consonantLead: 's', vowel: 'eh', consonantTrail: 't', pitchOffset: 30 }],
  green: [{ consonantLead: 'g', vowel: 'ee', consonantTrail: 'n', pitchOffset: 25 }],
  flag: [{ consonantLead: 'f', vowel: 'aa', consonantTrail: 'g', pitchOffset: 30 }],
  drops: [{ consonantLead: 'd', vowel: 'aa', consonantTrail: 'p', pitchOffset: 35 }],
  let: [{ consonantLead: 'l', vowel: 'eh', consonantTrail: 't', pitchOffset: 20 }],
  carnage: [{ consonantLead: 'k', vowel: 'aa', pitchOffset: 35 }, { consonantLead: 'n', vowel: 'ih', consonantTrail: 'j', pitchOffset: 15 }],
  begin: [{ consonantLead: 'b', vowel: 'ee', pitchOffset: 15 }, { consonantLead: 'g', vowel: 'ih', consonantTrail: 'n', pitchOffset: 30 }],
};

export class ArenaVoiceEngine {
  private ctx: AudioContext | null = null;
  private inputNode: GainNode | null = null;
  private masterGain: GainNode | null = null;
  private noiseBuffer: AudioBuffer | null = null;
  private isMuted = false;

  constructor(muted = false) {
    this.isMuted = muted;
  }

  public setMuted(muted: boolean): void {
    this.isMuted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setValueAtTime(this.isMuted ? 0 : 0.75, this.ctx.currentTime);
    }
  }

  private initContext(): AudioContext | null {
    if (this.ctx) return this.ctx;
    if (typeof window === 'undefined') return null;
    const AudioCtx = window.AudioContext;
    if (!AudioCtx) return null;

    try {
      this.ctx = new AudioCtx();
      this.buildAudioChain(this.ctx);
    } catch {
      return null;
    }
    return this.ctx;
  }

  private buildAudioChain(ctx: AudioContext): void {
    this.inputNode = ctx.createGain();

    // 1. Highpass filter to eliminate muddy boom < 280 Hz
    const hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 280;

    // 2. Megaphone / horn peak resonance filter around 2.2 kHz
    const horn = ctx.createBiquadFilter();
    horn.type = 'peaking';
    horn.frequency.value = 2200;
    horn.Q.value = 2.4;
    horn.gain.value = 8.0;

    // 3. Lowpass filter cutoff for telephone/PA frequency response
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3800;

    // 4. Overdrive wave shaper for authentic arena mic clipping
    const shaper = ctx.createWaveShaper();
    shaper.curve = this.createDistortionCurve();

    // 5. Aggressive arena dynamics compressor
    const comp = ctx.createDynamicsCompressor();
    comp.threshold.value = -24;
    comp.knee.value = 6;
    comp.ratio.value = 12;
    comp.attack.value = 0.003;
    comp.release.value = 0.07;

    // 6. Stadium slapback echo (55 ms delay with feedback)
    const delay = ctx.createDelay();
    delay.delayTime.value = 0.055;
    const delayFb = ctx.createGain();
    delayFb.gain.value = 0.28;
    const delayDamp = ctx.createBiquadFilter();
    delayDamp.type = 'lowpass';
    delayDamp.frequency.value = 2200;

    this.masterGain = ctx.createGain();
    this.masterGain.gain.value = this.isMuted ? 0 : 0.75;

    // Wire main dry path
    this.inputNode.connect(hp);
    hp.connect(horn);
    horn.connect(lp);
    lp.connect(shaper);
    shaper.connect(comp);
    comp.connect(this.masterGain);

    // Wire slapback wet path
    shaper.connect(delay);
    delay.connect(delayDamp);
    delayDamp.connect(delayFb);
    delayFb.connect(delay);
    delayDamp.connect(this.masterGain);

    this.masterGain.connect(ctx.destination);
    this.buildNoiseBuffer(ctx);
  }

  private createDistortionCurve(): Float32Array<ArrayBuffer> {
    const n = 256;
    const buffer = new ArrayBuffer(n * 4);
    const curve = new Float32Array(buffer);
    for (let i = 0; i < n; i++) {
      const x = (i * 2) / n - 1;
      // Soft saturation curve: x / (1 + |x| * 0.7)
      curve[i] = (x * 1.5) / (1 + Math.abs(x) * 0.7);
    }
    return curve;
  }

  private buildNoiseBuffer(ctx: AudioContext): void {
    const len = ctx.sampleRate * 0.5;
    this.noiseBuffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = this.noiseBuffer.getChannelData(0);
    for (let i = 0; i < len; i++) {
      data[i] = Math.random() * 2 - 1;
    }
  }

  public speakPhrase(phrase: string): void {
    if (this.isMuted) return;
    const ctx = this.initContext();
    if (!ctx || !this.inputNode) return;
    if (ctx.state === 'suspended') ctx.resume().catch(() => {});

    const clean = phrase.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
    const words = clean.split(/\s+/).filter(Boolean);
    if (words.length === 0) return;

    const startTime = ctx.currentTime + 0.02;
    let curTime = startTime;
    const syllableDur = 0.095; // rapid-fire 10.5 syllables/sec delivery

    for (const w of words) {
      const syllables = PHONETIC_DICT[w] ?? [{ vowel: 'aa', pitchOffset: 15 }];
      for (const syl of syllables) {
        this.renderSyllable(ctx, this.inputNode, curTime, syllableDur, syl);
        curTime += syllableDur * 0.95;
      }
      curTime += 0.025; // short breath pause between words
    }
  }

  private renderSyllable(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    dur: number,
    syl: Syllable,
  ): void {
    const basePitch = 185 + (syl.pitchOffset ?? 0); // energetic male tenor pitch
    const formants = VOWEL_FORMANTS[syl.vowel] ?? VOWEL_FORMANTS.aa!;

    // 1. Voiced Glottal Pulse Generator (sawtooth + pitch contour)
    const glottal = ctx.createOscillator();
    glottal.type = 'sawtooth';
    glottal.frequency.setValueAtTime(basePitch, time);
    glottal.frequency.exponentialRampToValueAtTime(basePitch * 0.88, time + dur);

    // Glottal envelope (sharp attack, slight decay)
    const glottalGain = ctx.createGain();
    glottalGain.gain.setValueAtTime(0.001, time);
    glottalGain.gain.linearRampToValueAtTime(0.45, time + 0.015);
    glottalGain.gain.exponentialRampToValueAtTime(0.001, time + dur);

    glottal.connect(glottalGain);

    // 2. Parallel Resonant Formant Filter Bank (F1, F2, F3)
    const f1 = ctx.createBiquadFilter();
    f1.type = 'bandpass';
    f1.frequency.value = formants.f1;
    f1.Q.value = 5.5;

    const f2 = ctx.createBiquadFilter();
    f2.type = 'bandpass';
    f2.frequency.value = formants.f2;
    f2.Q.value = 8.5;

    const f3 = ctx.createBiquadFilter();
    f3.type = 'bandpass';
    f3.frequency.value = formants.f3;
    f3.Q.value = 11.0;

    glottalGain.connect(f1);
    glottalGain.connect(f2);
    glottalGain.connect(f3);

    f1.connect(dest);
    f2.connect(dest);
    f3.connect(dest);

    glottal.start(time);
    glottal.stop(time + dur);

    // 3. Unvoiced Consonant Bursts (Lead / Trail)
    if (syl.consonantLead && this.noiseBuffer) {
      this.renderNoiseBurst(ctx, dest, time, 0.03, syl.consonantLead);
    }
    if (syl.consonantTrail && this.noiseBuffer) {
      this.renderNoiseBurst(ctx, dest, time + dur - 0.025, 0.03, syl.consonantTrail);
    }
  }

  private renderNoiseBurst(
    ctx: AudioContext,
    dest: AudioNode,
    time: number,
    dur: number,
    consonant: string,
  ): void {
    if (!this.noiseBuffer) return;
    const noise = ctx.createBufferSource();
    noise.buffer = this.noiseBuffer;

    const filter = ctx.createBiquadFilter();
    const gain = ctx.createGain();

    if (consonant === 's' || consonant === 'z') {
      filter.type = 'highpass';
      filter.frequency.value = 4800;
      gain.gain.setValueAtTime(0.22, time);
    } else if (consonant === 'sh' || consonant === 'j') {
      filter.type = 'bandpass';
      filter.frequency.value = 3200;
      filter.Q.value = 3.0;
      gain.gain.setValueAtTime(0.26, time);
    } else {
      filter.type = 'bandpass';
      filter.frequency.value = 2000;
      filter.Q.value = 2.0;
      gain.gain.setValueAtTime(0.18, time);
    }

    gain.gain.exponentialRampToValueAtTime(0.001, time + dur);
    noise.connect(filter);
    filter.connect(gain);
    gain.connect(dest);

    noise.start(time);
    noise.stop(time + dur);
  }
}
