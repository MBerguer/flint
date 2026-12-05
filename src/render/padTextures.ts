// src/render/padTextures.ts - High-detail procedural 256x256 textures for SNES red boost arrows & sci-fi Warp pads
import * as THREE from 'three';

const padCache = new Map<string, THREE.CanvasTexture>();

function makeTex(key: string, draw: (ctx: CanvasRenderingContext2D) => void): THREE.CanvasTexture {
  const cached = padCache.get(key);
  if (cached) return cached;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  draw(c.getContext('2d')!);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  padCache.set(key, tex);
  return tex;
}

/** SNES-authentic banded red boost arrow (direct on road, matching mojave_1 / inferno_2 references). */
export function getTurboPadTexture(reverse = false): THREE.CanvasTexture {
  return makeTex(reverse ? 'revTurbo' : 'turbo', (ctx) => {
    const traceArrow = () => {
      ctx.beginPath();
      ctx.moveTo(128, 12);
      ctx.lineTo(232, 114);
      ctx.lineTo(176, 114);
      ctx.lineTo(176, 244);
      ctx.lineTo(80, 244);
      ctx.lineTo(80, 114);
      ctx.lineTo(24, 114);
      ctx.closePath();
    };

    ctx.save();
    traceArrow();
    ctx.shadowColor = reverse ? 'rgba(245, 158, 11, 0.85)' : 'rgba(239, 68, 68, 0.85)';
    ctx.shadowBlur = 16;
    ctx.fillStyle = reverse ? '#92400e' : '#7f1d1d';
    ctx.fill();
    ctx.restore();

    ctx.save();
    traceArrow();
    ctx.clip();
    const bands = reverse
      ? ['#fef08a', '#f59e0b', '#ea580c', '#9a3412', '#f59e0b']
      : ['#ff2a2a', '#dc1414', '#990a0a', '#ef2323', '#b91c1c'];
    const bandH = 256 / bands.length;
    for (let i = 0; i < bands.length; i++) {
      ctx.fillStyle = bands[i]!;
      ctx.fillRect(0, i * bandH, 256, bandH + 1);
    }
    ctx.strokeStyle = reverse ? 'rgba(254, 249, 195, 0.85)' : 'rgba(255, 180, 180, 0.72)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(32, 112);
    ctx.lineTo(128, 18);
    ctx.lineTo(224, 112);
    ctx.stroke();
    ctx.restore();

    traceArrow();
    ctx.lineWidth = 4;
    ctx.strokeStyle = reverse ? '#451a03' : '#450a0a';
    ctx.stroke();
  });
}

/** Swirling sci-fi Warp / Teleporter pad texture (cyan-violet entry vortex, emerald-cyan exit pad). */
export function getWarpPadTexture(isExit = false): THREE.CanvasTexture {
  return makeTex(isExit ? 'warpOut' : 'warpIn', (ctx) => {
    const g = ctx.createRadialGradient(128, 128, 10, 128, 128, 118);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(0.28, isExit ? '#6ee7b7' : '#38bdf8');
    g.addColorStop(0.65, isExit ? '#059669' : '#7c3aed');
    g.addColorStop(0.92, '#1e1b4b');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.lineWidth = 5;
    ctx.strokeStyle = isExit ? '#a7f3d0' : '#bae6fd';
    for (let arm = 0; arm < 4; arm++) {
      ctx.beginPath();
      for (let t = 0; t < 28; t++) {
        const a = arm * (Math.PI / 2) + t * 0.22;
        const r = 14 + t * 3.4;
        const px = 128 + Math.cos(a) * r;
        const py = 128 + Math.sin(a) * r;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
  });
}
