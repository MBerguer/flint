// src/ui/spaceTravelAnim.ts - Authentic 4-act 1993 SNES-faithful interplanetary travel animation
// Act 1: Bay 2 hangar vertical liftoff | Act 2: Origin planet receding | Act 3: Hyperspace cruise | Act 4: Destination planet approach

import type { PlanetType } from '../sim/championship';

export interface PlanetVisualMeta {
  title: string;
  subtitle: string;
  primary: string;
  band: string;
  glow: string;
  ring: string;
}

export const PLANET_VISUALS: Record<PlanetType, PlanetVisualMeta> = {
  chem6: { title: 'CHEM VI', subtitle: 'TOXIC REFINERY CIRCUIT', primary: '#7ca328', band: '#b5c938', glow: '#365314', ring: '#bef264' },
  drakonis: { title: 'DRAKONIS', subtitle: 'ALIEN SLIME METROPOLIS', primary: '#7e22ce', band: '#c084fc', glow: '#3b0764', ring: '#4ade80' },
  bogmire: { title: 'BOGMIRE', subtitle: 'SWAMP & MUD CANYONS', primary: '#4d7c0f', band: '#a3e635', glow: '#1a2e05', ring: '#fbbf24' },
  newMojave: { title: 'NEW MOJAVE', subtitle: 'SOLAR DESERT WASTELAND', primary: '#c2410c', band: '#fb923c', glow: '#7c2d12', ring: '#fde047' },
  nho: { title: 'N.H.O.', subtitle: 'GLACIAL ICE SECTOR', primary: '#0284c7', band: '#bae6fd', glow: '#0c4a6e', ring: '#e0f2fe' },
  inferno: { title: 'INFERNO', subtitle: 'VOLCANIC CHAMPIONSHIP CORE', primary: '#b91c1c', band: '#f97316', glow: '#450a0a', ring: '#facc15' },
};

const PLANET_ORDER: PlanetType[] = ['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno'];

export function getPreviousPlanet(dest: PlanetType): PlanetType {
  const idx = PLANET_ORDER.indexOf(dest);
  return idx > 0 ? PLANET_ORDER[idx - 1]! : 'inferno';
}

function drawPlanetGlobe(
  ctx: CanvasRenderingContext2D,
  meta: PlanetVisualMeta,
  x: number,
  y: number,
  r: number,
  phase: number,
  withRing: boolean,
): void {
  if (r < 2) return;
  ctx.save();
  // Outer atmospheric halo
  const halo = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 1.42);
  halo.addColorStop(0, meta.glow);
  halo.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(x, y, r * 1.42, 0, Math.PI * 2);
  ctx.fill();

  // Back half of ring
  if (withRing) {
    ctx.strokeStyle = meta.ring;
    ctx.globalAlpha = 0.65;
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.34, -0.22, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }

  // Clipped planet body with rotating atmospheric/crater bands
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.clip();

  const bodyGrad = ctx.createRadialGradient(x - r * 0.32, y - r * 0.32, r * 0.1, x, y, r);
  bodyGrad.addColorStop(0, meta.band);
  bodyGrad.addColorStop(0.58, meta.primary);
  bodyGrad.addColorStop(1, '#090d16');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);

  // Cloud / terrain bands scrolling gently
  ctx.fillStyle = meta.band;
  ctx.globalAlpha = 0.25;
  for (let i = -2; i <= 2; i++) {
    const by = y + i * r * 0.32;
    const bx = x + Math.sin(phase * 0.7 + i * 1.7) * r * 0.35;
    ctx.beginPath();
    ctx.ellipse(bx, by, r * 0.85, r * 0.14, -0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Dark terminator shadow on bottom-right
  ctx.globalAlpha = 0.55;
  const shadow = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.45, x + r * 0.15, y + r * 0.15, r * 1.15);
  shadow.addColorStop(0, 'rgba(0,0,0,0)');
  shadow.addColorStop(1, 'rgba(2,4,12,0.92)');
  ctx.fillStyle = shadow;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
  ctx.restore();

  // Front half of ring
  if (withRing) {
    ctx.save();
    ctx.strokeStyle = meta.ring;
    ctx.lineWidth = Math.max(1.5, r * 0.06);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.55, r * 0.34, -0.22, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }
}

/** Draws Captain Braddock's iconic twin-nacelle blue Space Limo (vertical for liftoff OR horizontal for cruise). */
function drawSpaceLimo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number,
  vertical: boolean,
  t: number,
  thrust: number,
): void {
  ctx.save();
  ctx.translate(x, y);
  if (vertical) ctx.rotate(-Math.PI / 2);
  ctx.scale(scale, scale);

  // Twin plasma thruster flames
  if (thrust > 0.05) {
    const flicker = 0.82 + Math.sin(t * 58) * 0.18;
    const flen = (24 + thrust * 38) * flicker;
    for (const ny of [-11, 11]) {
      const g = ctx.createLinearGradient(-34 - flen, ny, -28, ny);
      g.addColorStop(0, 'rgba(56,189,248,0)');
      g.addColorStop(0.45, '#f97316');
      g.addColorStop(0.8, '#fde047');
      g.addColorStop(1, '#ffffff');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.moveTo(-28, ny - 5.5);
      ctx.lineTo(-32 - flen, ny);
      ctx.lineTo(-28, ny + 5.5);
      ctx.closePath();
      ctx.fill();
    }
  }

  // Twin blue engine nacelles (top & bottom pods, iconic 1993 silhouette)
  for (const ny of [-11, 11]) {
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(-30, ny - 5, 40, 10);
    ctx.fillStyle = '#60a5fa';
    ctx.fillRect(-26, ny - 3, 30, 3);
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-32, ny - 4, 4, 8);
  }

  // Main central fuselage
  ctx.fillStyle = '#2563eb';
  ctx.beginPath();
  ctx.moveTo(42, 0);
  ctx.lineTo(18, -9);
  ctx.lineTo(-26, -8);
  ctx.lineTo(-26, 8);
  ctx.lineTo(18, 9);
  ctx.closePath();
  ctx.fill();

  // Metallic silver dorsal ridge + red/gold trim
  ctx.fillStyle = '#cbd5e1';
  ctx.fillRect(-20, -4, 46, 8);
  ctx.fillStyle = '#38bdf8';
  ctx.beginPath();
  ctx.moveTo(30, 0);
  ctx.lineTo(12, -5);
  ctx.lineTo(2, -5);
  ctx.lineTo(2, 5);
  ctx.lineTo(12, 5);
  ctx.closePath();
  ctx.fill();

  // Nose beacon
  ctx.fillStyle = '#fef08a';
  ctx.fillRect(36, -1.5, 5, 3);
  ctx.restore();
}

function drawHangarBay2(ctx: CanvasRenderingContext2D, W: number, H: number, t: number, liftProgress: number): void {
  // Industrial launch bay backdrop
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, '#090d18');
  bg.addColorStop(0.6, '#1e293b');
  bg.addColorStop(1, '#0f172a');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Vertical ribbed steel columns & trusses (classic Bay 2 look!)
  for (let gx = 36; gx < W; gx += 78) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(gx, 0, 22, H - 36);
    ctx.fillStyle = '#475569';
    ctx.fillRect(gx + 3, 0, 6, H - 36);
    ctx.fillStyle = '#0f172a';
    for (let gy = 14; gy < H - 40; gy += 22) ctx.fillRect(gx + 2, gy, 18, 4);
  }
  // Horizontal steel catwalk & launch pad deck
  ctx.fillStyle = '#475569';
  ctx.fillRect(0, H - 42, W, 10);
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, H - 32, W, 32);

  // Hazard yellow-black stripes on deck
  ctx.fillStyle = '#eab308';
  for (let sx = 0; sx < W; sx += 28) ctx.fillRect(sx, H - 40, 14, 5);

  // Warning strobes pulsing red/amber
  const strobe = 0.4 + 0.6 * Math.abs(Math.sin(t * 10));
  for (const lx of [140, W - 140]) {
    ctx.fillStyle = `rgba(239,68,68,${strobe.toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(lx, 36, 7, 0, Math.PI * 2);
    ctx.fill();
  }

  // Launch clamps opening as ship ignites
  const clampOpen = Math.min(1, liftProgress * 3.5) * 32;
  ctx.fillStyle = '#b91c1c';
  ctx.fillRect(W / 2 - 48 - clampOpen, H - 82, 16, 42);
  ctx.fillRect(W / 2 + 32 + clampOpen, H - 82, 16, 42);

  // Exhaust smoke clouds billowing from launch trench
  const smokeAlpha = Math.max(0, 0.85 - liftProgress * 0.45);
  for (let i = 0; i < 14; i++) {
    const side = i % 2 === 0 ? -1 : 1;
    const spread = (i * 19 + t * 95) % 210;
    const sx = W / 2 + side * spread;
    const sy = H - 32 - Math.sin(i + t * 4) * 14 - liftProgress * 18;
    const sr = 14 + (i % 4) * 8 + liftProgress * 12;
    ctx.fillStyle = `rgba(203,213,225,${(smokeAlpha * (1 - spread / 240)).toFixed(2)})`;
    ctx.beginPath();
    ctx.arc(sx, sy, sr, 0, Math.PI * 2);
    ctx.fill();
  }
}

export interface SpaceTravelAnimOptions {
  originPlanet: PlanetType;
  destPlanet: PlanetType;
  division: string;
  raceCount: number;
  onActChange?: (act: 1 | 2 | 3 | 4) => void;
}

/** Runs the 4-act 1993 SNES-faithful interplanetary animation on a 2D canvas. Returns a dispose handle. */
export function startSpaceTravelAnimation(canvas: HTMLCanvasElement, opts: SpaceTravelAnimOptions): () => void {
  const ctx = canvas.getContext('2d');
  const W = canvas.width;
  const H = canvas.height;
  const originMeta = PLANET_VISUALS[opts.originPlanet];
  const destMeta = PLANET_VISUALS[opts.destPlanet];

  const stars = Array.from({ length: 110 }, (_, i) => ({
    x: (i * 89) % W,
    y: (i * 53) % H,
    speed: 1.5 + (i % 5) * 1.9,
    size: i % 4 === 0 ? 2.4 : 1.4,
    bright: i % 3 === 0,
  }));

  let rafId = 0;
  let t = 0;
  let lastAct: 1 | 2 | 3 | 4 | 0 = 0;

  const draw = () => {
    rafId = requestAnimationFrame(draw);
    t += 1 / 60;
    if (!ctx) return;

    // 4-act timeline (0..2.2s liftoff, 2.2..4.2s departure, 4.2..6.8s hyperspace, 6.8s+ arrival)
    const act: 1 | 2 | 3 | 4 = t < 2.2 ? 1 : t < 4.2 ? 2 : t < 6.8 ? 3 : 4;
    if (act !== lastAct) {
      lastAct = act;
      opts.onActChange?.(act);
    }

    ctx.save();
    if (act === 1) {
      // ACT 1: Bay 2 Hangar Vertical Liftoff (with engine ignition rumble!)
      const p = Math.min(1, t / 2.2);
      const easeLift = p < 0.25 ? 0 : Math.pow((p - 0.25) / 0.75, 2.2);
      const shake = p < 0.85 ? (1 - easeLift * 0.6) * 3.2 : 0;
      ctx.translate((Math.random() - 0.5) * shake, (Math.random() - 0.5) * shake);
      drawHangarBay2(ctx, W, H, t, p);
      const shipY = H - 74 - easeLift * (H + 90);
      drawSpaceLimo(ctx, W / 2, shipY, 1.15, true, t, p < 0.12 ? 0.35 : 1.25);
    } else {
      // Deep space backdrop for Acts 2, 3, 4
      ctx.fillStyle = '#02040d';
      ctx.fillRect(0, 0, W, H);
      const warpMult = act === 3 ? 4.2 : act === 2 ? 0.9 : 1.5;
      for (const s of stars) {
        s.x -= s.speed * warpMult;
        if (s.x < -36) { s.x = W + 16; s.y = (s.y + 41) % H; }
        ctx.fillStyle = s.bright && act === 3 ? '#38bdf8' : '#e2e8f0';
        const streak = act === 3 ? s.speed * 5.2 : s.size;
        ctx.fillRect(s.x, s.y, streak, s.size);
      }

      if (act === 2) {
        // ACT 2: Origin planet receding into deep space
        const p = Math.min(1, (t - 2.2) / 2.0);
        const r = 88 * (1 - p * 0.82);
        drawPlanetGlobe(ctx, originMeta, W * 0.52 - p * 60, H * 0.56 + p * 26, r, t, false);
        // Ship streaking out from bottom-left
        drawSpaceLimo(ctx, -40 + p * (W * 0.55), H * 0.72 - p * 55, 0.95, false, t, 1.0);
      } else if (act === 3) {
        // ACT 3: Full hyperspace cruise
        const p = Math.min(1, (t - 4.2) / 2.6);
        const sx = W * 0.28 + p * W * 0.44;
        const sy = H * 0.52 + Math.sin(t * 3.5) * 9;
        drawSpaceLimo(ctx, sx, sy, 1.12, false, t, 1.35);
      } else {
        // ACT 4: Destination planet zooming in + orbital approach
        const p = Math.min(1, (t - 6.8) / 2.6);
        const pr = 14 + p * 68;
        const px = W * 0.78 - p * 38;
        const py = H * 0.52;
        drawPlanetGlobe(ctx, destMeta, px, py, pr, t, true);
        const sx = W * 0.24 + p * (W * 0.34);
        const sy = H * 0.44 + p * 22 + Math.cos(t * 2.6) * 5;
        const scale = Math.max(0.32, 1.05 - p * 0.68);
        drawSpaceLimo(ctx, sx, sy, scale, false, t, Math.max(0.35, 1 - p * 0.6));
      }
    }
    ctx.restore();

    // Subtle arcade HUD telemetry overlay
    ctx.fillStyle = '#38bdf8';
    ctx.font = '9px "Press Start 2P", monospace';
    const actBanner = act === 1
      ? `BAY 2 LIFTOFF // LEAVING ${originMeta.title}`
      : act === 2
        ? `ESCAPING ORBIT // ${originMeta.title}`
        : act === 3
          ? `HYPERSPACE WARP // EN ROUTE TO ${destMeta.title}`
          : `TOUCHDOWN APPROACH // ${destMeta.title} (${destMeta.subtitle})`;
    ctx.fillText(actBanner, 12, 20);
    ctx.fillStyle = '#facc15';
    ctx.fillText(`DIV ${opts.division} — ${opts.raceCount} RACES`, 12, H - 10);
  };

  rafId = requestAnimationFrame(draw);
  return () => cancelAnimationFrame(rafId);
}
