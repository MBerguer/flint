// src/render/planetPbr.ts - 1:1 PBR road texture suites + shared Sobel normal helpers for all 5 planets

import * as THREE from 'three';

export interface PlanetPbrSet {
  map: THREE.CanvasTexture;
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  metalnessMap: THREE.CanvasTexture;
  aoMap: THREE.CanvasTexture;
  emissiveMap?: THREE.CanvasTexture;
}

export type OtherPlanet = 'drakonis' | 'bogmire' | 'newMojave' | 'nho' | 'inferno';

const roadCache = new Map<OtherPlanet, PlanetPbrSet>();

export function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function mkCanvas(size: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return [c, c.getContext('2d')!];
}

export function heightToNormal(heightCanvas: HTMLCanvasElement, strength = 2.4): HTMLCanvasElement {
  const w = heightCanvas.width;
  const h = heightCanvas.height;
  const src = heightCanvas.getContext('2d')!.getImageData(0, 0, w, h).data;
  const outC = document.createElement('canvas');
  outC.width = w;
  outC.height = h;
  const outCtx = outC.getContext('2d')!;
  const out = outCtx.createImageData(w, h);
  const d = out.data;
  const at = (x: number, y: number) => src[(((y + h) % h) * w + ((x + w) % w)) * 4]! / 255;

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const tl = at(x - 1, y - 1), t = at(x, y - 1), tr = at(x + 1, y - 1);
      const l = at(x - 1, y), r = at(x + 1, y);
      const bl = at(x - 1, y + 1), b = at(x, y + 1), br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - (tl + 2 * l + bl)) * strength;
      const dy = (bl + 2 * b + br - (tl + 2 * t + tr)) * strength;
      const len = Math.hypot(-dx, -dy, 1);
      const i = (y * w + x) * 4;
      d[i] = Math.round(((-dx / len) * 0.5 + 0.5) * 255);
      d[i + 1] = Math.round(((-dy / len) * 0.5 + 0.5) * 255);
      d[i + 2] = Math.round(((1 / len) * 0.5 + 0.5) * 255);
      d[i + 3] = 255;
    }
  }
  outCtx.putImageData(out, 0, 0);
  return outC;
}

export function toPbrTex(c: HTMLCanvasElement, repeatX: number, repeatY: number, isColor: boolean): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 8;
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function drawHexGrid(
  ctx: CanvasRenderingContext2D,
  size: number,
  radius: number,
  strokeStyle: string,
  lineWidth: number,
): void {
  ctx.strokeStyle = strokeStyle;
  ctx.lineWidth = lineWidth;
  const dx = radius * 1.5;
  const dy = radius * Math.sqrt(3);
  for (let row = -1; row <= Math.ceil(size / dy) + 1; row++) {
    for (let col = -1; col <= Math.ceil(size / dx) + 1; col++) {
      const cx = col * dx;
      const cy = row * dy + (col % 2 === 0 ? 0 : dy / 2);
      ctx.beginPath();
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        const px = cx + Math.cos(a) * radius;
        const py = cy + Math.sin(a) * radius;
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
    }
  }
}

export function createPlanetRoadPbr(planet: OtherPlanet): PlanetPbrSet {
  const cached = roadCache.get(planet);
  if (cached) return cached;

  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const s = size / 512;
  const rng = mulberry32(planet.charCodeAt(0) * 9973 + 1337);
  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);
  let emiC: HTMLCanvasElement | undefined;
  let eg: CanvasRenderingContext2D | undefined;

  hg.fillStyle = '#808080'; hg.fillRect(0, 0, size, size);
  aog.fillStyle = '#efefef'; aog.fillRect(0, 0, size, size);

  if (planet === 'drakonis') {
    // SNES Drakonis transverse organic biomechanical ribs crossing road side-to-side (irregular sinusoidal thickness + deep black voids)
    ag.fillStyle = '#06020d'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#525252'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#424242'; mg.fillRect(0, 0, size, size);
    hg.fillStyle = '#141414'; hg.fillRect(0, 0, size, size);
    aog.fillStyle = '#404040'; aog.fillRect(0, 0, size, size);

    // Subtle deep horizontal dark-violet under-tendons visible in the black gaps
    for (let t = 0; t < 6; t++) {
      const ty = (t + 0.5) * (size / 6);
      ag.strokeStyle = 'rgba(42, 14, 74, 0.45)';
      ag.lineWidth = (5 + (t % 2) * 3) * s;
      ag.beginPath();
      for (let x = 0; x <= size; x += 16 * s) {
        const yOff = Math.sin((x / size) * Math.PI * 2 + t * 1.4) * 5 * s;
        if (x === 0) ag.moveTo(x, ty + yOff); else ag.lineTo(x, ty + yOff);
      }
      ag.stroke();
    }

    // Thick transverse organic braided ribs crossing the road (vertical in UV = perpendicular to travel!)
    const ribs = 4;
    const pitch = size / ribs;
    for (let k = 0; k < ribs; k++) {
      const baseX = (k + 0.5) * pitch;
      const steps = 32;
      for (let m = 0; m < steps; m++) {
        const y0 = (m / steps) * size;
        const y1 = ((m + 1) / steps) * size;
        const phase = (m / steps) * Math.PI * 2;
        const wobble = Math.sin(phase * 2 + k * 1.9) * 7 * s + Math.cos(phase * 3 - k) * 3.5 * s;
        const halfW = pitch * (0.28 + 0.07 * Math.sin(phase * 4 + k * 2.3));
        const cx = baseX + wobble;

        const g = ag.createLinearGradient(cx - halfW, 0, cx + halfW, 0);
        g.addColorStop(0, '#07020e');
        g.addColorStop(0.26, '#1c0836');
        g.addColorStop(0.5, '#3b1263');
        g.addColorStop(0.7, '#220a3d');
        g.addColorStop(1, '#05010a');
        ag.fillStyle = g;
        ag.fillRect(cx - halfW, y0, halfW * 2, y1 - y0 + 1);

        // Subtle organic knuckle/braid crease + muted lilac highlight ridge (closer to dark SNES Drakonis)
        if (m % 2 === 0) {
          ag.fillStyle = 'rgba(138, 88, 204, 0.18)';
          ag.fillRect(cx - halfW * 0.2, y0, halfW * 0.4, (y1 - y0) * 0.5);
          ag.fillStyle = 'rgba(5, 1, 10, 0.6)';
          ag.fillRect(cx - halfW, y1 - 2 * s, halfW * 2, 2.2 * s);
        }
        hg.fillStyle = '#cfcfcf';
        hg.fillRect(cx - halfW * 0.72, y0, halfW * 1.44, y1 - y0 + 1);
        aog.fillStyle = '#dcdcdc';
        aog.fillRect(cx - halfW * 0.72, y0, halfW * 1.44, y1 - y0 + 1);
      }
    }
  } else if (planet === 'bogmire') {
    // Clean warm SNES Bogmire brown mud roadway with fine organic cracks (zoom_snes_bogmire.png, no grid spots!)
    ag.fillStyle = '#68380e'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#b4b4b4'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#101010'; mg.fillRect(0, 0, size, size);

    for (let i = 0; i < 600; i++) {
      const x = rng() * size, y = rng() * size, w = (3 + rng() * 10) * s, h = (2 + rng() * 6) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(128, 74, 24, 0.22)' : 'rgba(68, 34, 8, 0.24)';
      ag.fillRect(x, y, w, h);
      hg.fillStyle = rng() > 0.5 ? 'rgba(155,155,155,0.2)' : 'rgba(95,95,95,0.2)';
      hg.fillRect(x, y, w, h);
    }
    // Subtle dried-mud hairline creases
    for (let i = 0; i < 18; i++) {
      let x = rng() * size, y = rng() * size;
      ag.strokeStyle = 'rgba(42, 20, 4, 0.42)';
      ag.lineWidth = 1.6 * s;
      ag.beginPath(); ag.moveTo(x, y);
      for (let seg = 0; seg < 3; seg++) { x += (rng() - 0.5) * 32 * s; y += (rng() - 0.5) * 18 * s; ag.lineTo(x, y); }
      ag.stroke();
    }
  } else if (planet === 'newMojave') {
    // Rich military olive-green SNES New Mojave road (stays olive-green under warm desert lighting, matching mojave_1.png!)
    ag.fillStyle = '#122c0a'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#909090'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#242424'; mg.fillRect(0, 0, size, size);

    for (let i = 0; i < 450; i++) {
      const x = rng() * size, y = rng() * size, w = (3 + rng() * 10) * s, h = (2 + rng() * 4) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(42, 76, 20, 0.25)' : 'rgba(10, 22, 6, 0.28)';
      ag.fillRect(x, y, w, h);
    }
    const step = size / 4;
    for (let k = 0; k < 4; k++) {
      const p = k * step;
      ag.fillStyle = 'rgba(58, 102, 26, 0.78)';
      ag.fillRect(p, 0, 3 * s, size); ag.fillRect(0, p, size, 3 * s);
      hg.fillStyle = '#3c3c3c';
      hg.fillRect(p, 0, 3 * s, size); hg.fillRect(0, p, size, 3 * s);
    }
  } else if (planet === 'nho') {
    const grad = ag.createLinearGradient(0, 0, size, size);
    grad.addColorStop(0, '#164b9e');
    grad.addColorStop(0.5, '#1e64c4');
    grad.addColorStop(1, '#14448e');
    ag.fillStyle = grad; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#242424'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#5c5c5c'; mg.fillRect(0, 0, size, size);

    for (let i = 0; i < 180; i++) {
      const cx = rng() * size, cy = rng() * size, r = (8 + rng() * 24) * s;
      const g = ag.createRadialGradient(cx, cy, 1, cx, cy, r);
      g.addColorStop(0, 'rgba(125, 211, 252, 0.24)');
      g.addColorStop(1, 'rgba(125, 211, 252, 0)');
      ag.fillStyle = g; ag.beginPath(); ag.arc(cx, cy, r, 0, Math.PI * 2); ag.fill();
    }
    drawHexGrid(ag, size, 42 * s, 'rgba(165, 232, 255, 0.36)', 2 * s);
    drawHexGrid(hg, size, 42 * s, '#424242', 2.5 * s);
    drawHexGrid(aog, size, 42 * s, '#a0a0a0', 2 * s);
    for (let i = 0; i < 22; i++) {
      let x = rng() * size, y = rng() * size;
      ag.strokeStyle = 'rgba(224, 246, 255, 0.45)'; ag.lineWidth = 1.4 * s;
      hg.strokeStyle = '#222222'; hg.lineWidth = 1.8 * s;
      ag.beginPath(); hg.beginPath();
      ag.moveTo(x, y); hg.moveTo(x, y);
      for (let seg = 0; seg < 4; seg++) {
        x += (rng() - 0.5) * 70 * s;
        y += (rng() - 0.5) * 70 * s;
        ag.lineTo(x, y); hg.lineTo(x, y);
      }
      ag.stroke(); hg.stroke();
    }
  } else {
    // SNES Inferno dark metallic/stone checkered slabs (matching inferno_2.png so red arrows, Havac & lava pop!)
    ag.fillStyle = '#2c2e34'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#626262'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#585858'; mg.fillRect(0, 0, size, size);

    const tiles = 4;
    const tw = size / tiles;
    const seam = 5 * s;
    for (let r = 0; r < tiles; r++) {
      for (let c = 0; c < tiles; c++) {
        const x = c * tw, y = r * tw;
        const g = ag.createLinearGradient(x, y, x + tw, y + tw);
        g.addColorStop(0, '#727886');
        g.addColorStop(0.5, '#545966');
        g.addColorStop(1, '#363a44');
        ag.fillStyle = g;
        ag.fillRect(x + seam, y + seam, tw - seam * 2, tw - seam * 2);
        // Crisp metallic specular bevel highlight
        ag.fillStyle = 'rgba(232, 238, 250, 0.34)';
        ag.fillRect(x + seam, y + seam, tw - seam * 2, 4.5 * s);
        ag.fillRect(x + seam, y + seam, 4.5 * s, tw - seam * 2);
        // SNES Inferno white rivet/bolt glints along slab edges + bright corner glint (zoom_snes_inferno.png!)
        ag.fillStyle = 'rgba(248, 250, 255, 0.85)';
        for (const rx of [0.22, 0.42, 0.62, 0.8]) {
          ag.fillRect(x + tw * rx, y + tw * 0.78, 3.6 * s, 6.5 * s);
        }
        ag.fillStyle = '#ffffff';
        ag.fillRect(x + seam + 2 * s, y + seam + 2 * s, 5 * s, 5 * s);
        // Dark iron seam grooves
        ag.strokeStyle = '#111216'; ag.lineWidth = seam;
        ag.strokeRect(x + seam * 0.5, y + seam * 0.5, tw - seam, tw - seam);
        hg.fillStyle = '#c4c4c4';
        hg.fillRect(x + seam, y + seam, tw - seam * 2, tw - seam * 2);
        hg.strokeStyle = '#1c1c1c'; hg.lineWidth = seam * 1.2;
        hg.strokeRect(x + seam * 0.5, y + seam * 0.5, tw - seam, tw - seam);
        aog.strokeStyle = '#484848'; aog.lineWidth = seam * 1.4;
        aog.strokeRect(x + seam * 0.5, y + seam * 0.5, tw - seam, tw - seam);
      }
    }
  }

  const normalC = heightToNormal(hgtC, planet === 'nho' ? 2.0 : 2.8);
  const set: PlanetPbrSet = {
    map: toPbrTex(albC, 1, 1, true),
    normalMap: toPbrTex(normalC, 1, 1, false),
    roughnessMap: toPbrTex(rghC, 1, 1, false),
    metalnessMap: toPbrTex(metC, 1, 1, false),
    aoMap: toPbrTex(aoC, 1, 1, false),
    ...(emiC ? { emissiveMap: toPbrTex(emiC, 1, 1, true) } : {}),
  };
  roadCache.set(planet, set);
  return set;
}
