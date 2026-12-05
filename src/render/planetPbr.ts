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
    // SNES Drakonis biomechanical ribbed purple alien roadway (matching drakonis_2.png)
    ag.fillStyle = '#180c2c'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#686868'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#484848'; mg.fillRect(0, 0, size, size);
    [emiC, eg] = mkCanvas(size);
    eg.fillStyle = '#000000'; eg.fillRect(0, 0, size, size);

    const ribs = 8;
    const ribH = size / ribs;
    for (let k = 0; k < ribs; k++) {
      const y = k * ribH;
      const g = ag.createLinearGradient(0, y, 0, y + ribH);
      g.addColorStop(0, '#0f071d');
      g.addColorStop(0.28, '#4c1d7a');
      g.addColorStop(0.5, '#7e22ce');
      g.addColorStop(0.74, '#3b1560');
      g.addColorStop(1, '#0c0618');
      ag.fillStyle = g;
      ag.fillRect(0, y, size, ribH);
      // Organic specular ridge highlight
      ag.fillStyle = 'rgba(192, 132, 252, 0.32)';
      ag.fillRect(0, y + ribH * 0.42, size, ribH * 0.14);
      hg.fillStyle = '#d0d0d0';
      hg.fillRect(0, y + ribH * 0.28, size, ribH * 0.44);
      hg.fillStyle = '#282828';
      hg.fillRect(0, y, size, ribH * 0.22);
      aog.fillStyle = '#646464';
      aog.fillRect(0, y, size, ribH * 0.2);
      eg.fillStyle = 'rgba(126, 34, 206, 0.22)';
      eg.fillRect(0, y + ribH * 0.42, size, ribH * 0.14);
    }
    // Subtle cross-tendons
    const cols = 4;
    for (let c = 0; c < cols; c++) {
      const x = c * (size / cols);
      ag.fillStyle = 'rgba(20, 10, 38, 0.45)';
      ag.fillRect(x, 0, 6 * s, size);
    }
  } else if (planet === 'bogmire') {
    // Warmer SNES Bogmire brown mud roadway (matching bogmire_2.png)
    ag.fillStyle = '#5c3618'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#a8a8a8'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#141414'; mg.fillRect(0, 0, size, size);

    for (let i = 0; i < 800; i++) {
      const x = rng() * size, y = rng() * size, w = (4 + rng() * 14) * s, h = (4 + rng() * 14) * s;
      ag.fillStyle = rng() > 0.45 ? 'rgba(126, 78, 38, 0.28)' : 'rgba(54, 30, 12, 0.30)';
      ag.fillRect(x, y, w, h);
      hg.fillStyle = rng() > 0.5 ? 'rgba(175,175,175,0.28)' : 'rgba(65,65,65,0.28)';
      hg.fillRect(x, y, w, h);
    }
    for (let i = 0; i < 6; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (28 + rng() * 38) * s, ry = (18 + rng() * 26) * s;
      const g = ag.createRadialGradient(cx, cy, 2, cx, cy, rx);
      g.addColorStop(0, 'rgba(26, 38, 42, 0.55)');
      g.addColorStop(0.7, 'rgba(42, 34, 26, 0.25)');
      g.addColorStop(1, 'rgba(42, 34, 26, 0)');
      ag.fillStyle = g; ag.beginPath(); ag.ellipse(cx, cy, rx, ry, rng() * 3, 0, Math.PI * 2); ag.fill();
      rg.fillStyle = '#101010'; rg.beginPath(); rg.ellipse(cx, cy, rx * 0.75, ry * 0.75, 0, 0, Math.PI * 2); rg.fill();
      mg.fillStyle = '#707070'; mg.beginPath(); mg.ellipse(cx, cy, rx * 0.65, ry * 0.65, 0, 0, Math.PI * 2); mg.fill();
      hg.fillStyle = '#565656'; hg.beginPath(); hg.ellipse(cx, cy, rx * 0.72, ry * 0.72, 0, 0, Math.PI * 2); hg.fill();
    }
  } else if (planet === 'newMojave') {
    ag.fillStyle = '#1b291d'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#b0b0b0'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#222222'; mg.fillRect(0, 0, size, size);

    for (let i = 0; i < 700; i++) {
      const x = rng() * size, y = rng() * size, w = (3 + rng() * 16) * s, h = (2 + rng() * 5) * s;
      ag.fillStyle = rng() > 0.72 ? 'rgba(138, 92, 46, 0.16)' : 'rgba(18, 30, 20, 0.30)';
      ag.fillRect(x, y, w, h);
      hg.fillStyle = rng() > 0.5 ? 'rgba(165,165,165,0.22)' : 'rgba(80,80,80,0.22)';
      hg.fillRect(x, y, w, h);
    }
    const step = size / 4;
    for (let k = 0; k < 4; k++) {
      const p = k * step;
      ag.fillStyle = 'rgba(72, 108, 42, 0.45)';
      ag.fillRect(p, 0, 2.5 * s, size); ag.fillRect(0, p, size, 2.5 * s);
      hg.fillStyle = '#404040';
      hg.fillRect(p, 0, 3 * s, size); hg.fillRect(0, p, size, 3 * s);
    }
    for (let i = 0; i < 4; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (22 + rng() * 24) * s;
      rg.fillStyle = '#1e1e1e'; rg.beginPath(); rg.arc(cx, cy, rx, 0, Math.PI * 2); rg.fill();
      mg.fillStyle = '#626262'; mg.beginPath(); mg.arc(cx, cy, rx * 0.8, 0, Math.PI * 2); mg.fill();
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
        g.addColorStop(0, '#464952');
        g.addColorStop(0.5, '#33363d');
        g.addColorStop(1, '#22242a');
        ag.fillStyle = g;
        ag.fillRect(x + seam, y + seam, tw - seam * 2, tw - seam * 2);
        // Subtle metallic specular bevel highlight
        ag.fillStyle = 'rgba(200, 205, 215, 0.18)';
        ag.fillRect(x + seam, y + seam, tw - seam * 2, 4 * s);
        ag.fillRect(x + seam, y + seam, 4 * s, tw - seam * 2);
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
