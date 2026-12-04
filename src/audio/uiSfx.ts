// src/audio/uiSfx.ts - Arcade UI clicks, cash-register ka-ching, Space Limo rocket launch & promotion fanfare

let uiCtx: AudioContext | null = null;
let uiMuted = false;

function getCtx(): AudioContext | null {
  if (uiMuted || typeof window === 'undefined') return null;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return null;
  if (!uiCtx) {
    const Ctor = window.AudioContext;
    if (!Ctor) return null;
    try { uiCtx = new Ctor(); } catch { return null; }
  }
  if (uiCtx.state === 'suspended') uiCtx.resume().catch(() => {});
  return uiCtx;
}

export function setUiSfxMuted(muted: boolean): void {
  uiMuted = muted;
}

/** Crisp 16-bit arcade menu confirmation click. */
export function playUiClick(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = 'square';
  osc.frequency.setValueAtTime(660, now);
  osc.frequency.exponentialRampToValueAtTime(990, now + 0.045);
  gain.gain.setValueAtTime(0.09, now);
  gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
  osc.connect(gain);
  gain.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.06);
}

/** Classic shop/dealer cash register "ka-ching!" when buying upgrades, cars or repainting. */
export function playCashRegister(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  // Mechanical drawer clack
  const clack = ctx.createOscillator();
  const cGain = ctx.createGain();
  clack.type = 'triangle';
  clack.frequency.setValueAtTime(190, now);
  clack.frequency.exponentialRampToValueAtTime(75, now + 0.06);
  cGain.gain.setValueAtTime(0.22, now);
  cGain.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
  clack.connect(cGain);
  cGain.connect(ctx.destination);
  clack.start(now);
  clack.stop(now + 0.075);

  // Bright metallic bell ring ("ching!")
  const freqs = [2093, 2637, 3136, 4186];
  freqs.forEach((f, idx) => {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(f, now + 0.065);
    g.gain.setValueAtTime(idx < 2 ? 0.16 : 0.08, now + 0.065);
    g.gain.exponentialRampToValueAtTime(0.001, now + 0.48);
    osc.connect(g);
    g.connect(ctx.destination);
    osc.start(now + 0.065);
    osc.stop(now + 0.5);
  });
}

/** Captain Braddock's Space Limo rocket ignition + hyperspace warp sweep. */
export function playRocketLaunch(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const dur = 2.2;

  // Filtered thruster roar noise
  const bufSize = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, bufSize, ctx.sampleRate);
  const data = buf.getChannelData(0);
  for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
  const noise = ctx.createBufferSource();
  noise.buffer = buf;

  const lp = ctx.createBiquadFilter();
  lp.type = 'bandpass';
  lp.Q.value = 1.6;
  lp.frequency.setValueAtTime(140, now);
  lp.frequency.exponentialRampToValueAtTime(1400, now + 1.4);
  lp.frequency.exponentialRampToValueAtTime(280, now + dur);

  const nGain = ctx.createGain();
  nGain.gain.setValueAtTime(0.01, now);
  nGain.gain.linearRampToValueAtTime(0.32, now + 0.45);
  nGain.gain.exponentialRampToValueAtTime(0.001, now + dur);
  noise.connect(lp);
  lp.connect(nGain);
  nGain.connect(ctx.destination);
  noise.start(now);
  noise.stop(now + dur);

  // Hyperspace warp turbine whine
  const warp = ctx.createOscillator();
  const wGain = ctx.createGain();
  warp.type = 'sawtooth';
  warp.frequency.setValueAtTime(85, now);
  warp.frequency.exponentialRampToValueAtTime(920, now + 1.65);
  wGain.gain.setValueAtTime(0.01, now);
  wGain.gain.linearRampToValueAtTime(0.14, now + 0.5);
  wGain.gain.exponentialRampToValueAtTime(0.001, now + 1.9);
  warp.connect(wGain);
  wGain.connect(ctx.destination);
  warp.start(now);
  warp.stop(now + 1.95);
}

/** Triumphant rock-arcade fanfare for division promotion & championship victory. */
export function playPromotionFanfare(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const notes = [
    { f: 392.0, t: 0.0, d: 0.14 },  // G4
    { f: 523.25, t: 0.14, d: 0.14 }, // C5
    { f: 659.25, t: 0.28, d: 0.14 }, // E5
    { f: 783.99, t: 0.42, d: 0.26 }, // G5
    { f: 659.25, t: 0.68, d: 0.12 }, // E5
    { f: 1046.5, t: 0.80, d: 0.55 }, // C6
  ];
  for (const n of notes) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sawtooth';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(2400, now + n.t);
    osc.frequency.setValueAtTime(n.f, now + n.t);
    g.gain.setValueAtTime(0.16, now + n.t);
    g.gain.exponentialRampToValueAtTime(0.001, now + n.t + n.d);
    osc.connect(lp);
    lp.connect(g);
    g.connect(ctx.destination);
    osc.start(now + n.t);
    osc.stop(now + n.t + n.d + 0.02);
  }
}

/** Hydraulic mechanical crane sound when Fast Eddie's Claw lowers a replacement car. */
export function playRespawnClaw(): void {
  const ctx = getCtx();
  if (!ctx) return;
  const now = ctx.currentTime;
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = 'sawtooth';
  osc.frequency.setValueAtTime(340, now);
  osc.frequency.linearRampToValueAtTime(140, now + 0.42);
  g.gain.setValueAtTime(0.12, now);
  g.gain.exponentialRampToValueAtTime(0.001, now + 0.46);
  osc.connect(g);
  g.connect(ctx.destination);
  osc.start(now);
  osc.stop(now + 0.48);
}
