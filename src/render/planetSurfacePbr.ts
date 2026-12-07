// src/render/planetSurfacePbr.ts - 1:1 PBR ground & cliff-wall texture suites + material helpers for all 5 planets

import * as THREE from 'three';
import { heightToNormal, mkCanvas, mulberry32, toPbrTex, type OtherPlanet, type PlanetPbrSet } from './planetPbr';

const groundCache = new Map<OtherPlanet, PlanetPbrSet>();
const wallCache = new Map<OtherPlanet, PlanetPbrSet>();

export function createPlanetGroundPbr(planet: OtherPlanet): PlanetPbrSet {
  const cached = groundCache.get(planet);
  if (cached) return cached;

  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const s = size / 256;
  const rng = mulberry32(planet.charCodeAt(1) * 7919 + 421);
  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);
  let emiC: HTMLCanvasElement | undefined;
  let eg: CanvasRenderingContext2D | undefined;

  hg.fillStyle = '#808080'; hg.fillRect(0, 0, size, size);
  aog.fillStyle = '#ebebeb'; aog.fillRect(0, 0, size, size);
  mg.fillStyle = '#181818'; mg.fillRect(0, 0, size, size);

  if (planet === 'drakonis') {
    // Near-black SNES Drakonis obsidian void with subtle dark-violet craters (drakonis-4 VGMaps!)
    ag.fillStyle = '#07050d'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#d8d8d8'; rg.fillRect(0, 0, size, size);
    for (let i = 0; i < 65; i++) {
      const cx = rng() * size, cy = rng() * size, r = (6 + rng() * 18) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(26, 15, 48, 0.36)' : 'rgba(5, 3, 12, 0.5)';
      ag.beginPath(); ag.arc(cx, cy, r, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(145,145,145,0.22)' : 'rgba(85,85,85,0.22)';
      hg.beginPath(); hg.arc(cx, cy, r, 0, Math.PI * 2); hg.fill();
    }
  } else if (planet === 'bogmire') {
    // Calm, deep solid royal-navy SNES Bogmire swamp water with subtle ripples (bogmire-5 VGMaps!)
    ag.fillStyle = '#050f64'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#282828'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#383838'; mg.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (6 + rng() * 18) * s, ry = (2 + rng() * 5) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(14, 34, 145, 0.42)' : 'rgba(3, 8, 62, 0.45)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, 0.12, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(140,140,140,0.16)' : 'rgba(110,110,110,0.16)';
      hg.beginPath(); hg.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); hg.fill();
    }
  } else if (planet === 'newMojave') {
    // Warm golden-ochre SNES New Mojave desert floor (mojave-4 VGMaps — amber-ochre, never red terracotta!)
    ag.fillStyle = '#a8680e'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#e0e0e0'; rg.fillRect(0, 0, size, size);
    for (let i = 0; i < 75; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (10 + rng() * 28) * s, ry = (4 + rng() * 10) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(196, 130, 26, 0.28)' : 'rgba(130, 74, 8, 0.28)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, -0.35, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(155,155,155,0.2)' : 'rgba(95,95,95,0.2)';
      hg.beginPath(); hg.ellipse(cx, cy, rx, ry, -0.35, 0, Math.PI * 2); hg.fill();
    }
  } else if (planet === 'nho') {
    ag.fillStyle = '#cde2f2'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#9e9e9e'; rg.fillRect(0, 0, size, size);
    for (let i = 0; i < 95; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (10 + rng() * 30) * s, ry = (6 + rng() * 14) * s;
      ag.fillStyle = rng() > 0.45 ? 'rgba(242, 250, 255, 0.45)' : 'rgba(130, 174, 212, 0.30)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(180,180,180,0.25)' : 'rgba(85,85,85,0.25)';
      hg.beginPath(); hg.ellipse(cx, cy, rx, ry, 0.25, 0, Math.PI * 2); hg.fill();
    }
  } else {
    // Deep, rich blood-crimson SNES Inferno molten sea (inferno-3 VGMaps — clean solid crimson, zero zebra stripes!)
    ag.fillStyle = '#7c0a0a'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#525252'; rg.fillRect(0, 0, size, size);
    [emiC, eg] = mkCanvas(size);
    eg.fillStyle = '#3a0404'; eg.fillRect(0, 0, size, size);

    for (let i = 0; i < 80; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (10 + rng() * 28) * s, ry = (6 + rng() * 16) * s;
      ag.fillStyle = rng() > 0.45 ? 'rgba(155, 22, 16, 0.34)' : 'rgba(72, 6, 6, 0.42)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2); ag.fill();
      eg.fillStyle = rng() > 0.5 ? 'rgba(120, 14, 8, 0.3)' : 'rgba(42, 2, 2, 0.3)';
      eg.beginPath(); eg.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2); eg.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(150,150,150,0.2)' : 'rgba(105,105,105,0.2)';
      hg.beginPath(); hg.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); hg.fill();
    }
    // Subtle tiny molten embers scattered across the crimson sea
    for (let i = 0; i < 36; i++) {
      const cx = rng() * size, cy = rng() * size, r = (1.5 + rng() * 2.5) * s;
      ag.fillStyle = 'rgba(255, 110, 30, 0.55)';
      ag.beginPath(); ag.arc(cx, cy, r, 0, Math.PI * 2); ag.fill();
      eg.fillStyle = 'rgba(220, 65, 10, 0.45)';
      eg.beginPath(); eg.arc(cx, cy, r, 0, Math.PI * 2); eg.fill();
    }
  }

  const normalC = heightToNormal(hgtC, 2.2);
  const rep = 40;
  const set: PlanetPbrSet = {
    map: toPbrTex(albC, rep, rep, true),
    normalMap: toPbrTex(normalC, rep, rep, false),
    roughnessMap: toPbrTex(rghC, rep, rep, false),
    metalnessMap: toPbrTex(metC, rep, rep, false),
    aoMap: toPbrTex(aoC, rep, rep, false),
    ...(emiC ? { emissiveMap: toPbrTex(emiC, rep, rep, true) } : {}),
  };
  groundCache.set(planet, set);
  return set;
}

export function createPlanetWallPbr(planet: OtherPlanet): PlanetPbrSet {
  const cached = wallCache.get(planet);
  if (cached) return cached;

  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 512;
  const s = size / 256;
  const rng = mulberry32(planet.charCodeAt(2) * 5381 + 99);
  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);
  let emiC: HTMLCanvasElement | undefined;
  let eg: CanvasRenderingContext2D | undefined;

  hg.fillStyle = '#808080'; hg.fillRect(0, 0, size, size);
  aog.fillStyle = '#ececec'; aog.fillRect(0, 0, size, size);

  if (planet === 'drakonis') {
    // Distinctive SNES Drakonis teal/steel-blue vertical organic bio-metal ribs (drakonis-4 VGMaps!)
    ag.fillStyle = '#183854'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#686868'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#555555'; mg.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += Math.round(20 * s)) {
      ag.fillStyle = '#2e6a94'; ag.fillRect(x, 0, 9 * s, size);
      ag.fillStyle = '#0d1e2e'; ag.fillRect(x + 10 * s, 0, 5 * s, size);
      hg.fillStyle = '#d4d4d4'; hg.fillRect(x, 0, 9 * s, size);
      aog.fillStyle = '#505050'; aog.fillRect(x + 10 * s, 0, 5 * s, size);
    }
    // Iconic small glowing crimson wall eye-ports
    for (let x = Math.round(48 * s); x < size; x += Math.round(96 * s)) {
      ag.fillStyle = '#b91c1c';
      ag.beginPath(); ag.arc(x, size * 0.52, 6 * s, 0, Math.PI * 2); ag.fill();
    }
  } else if (planet === 'bogmire') {
    // SNES Bogmire warm ochre-brown striated mud cliff wall (matching bogmire_2.png!)
    ag.fillStyle = '#6b3b14'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#c8c8c8'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#121212'; mg.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += Math.round(14 * s)) {
      const w = (6 + rng() * 10) * s;
      ag.fillStyle = rng() > 0.4 ? '#8a501e' : '#321807';
      ag.fillRect(x, 0, w, size);
      hg.fillStyle = rng() > 0.4 ? '#d0d0d0' : '#3a3a3a';
      hg.fillRect(x, 0, w, size);
      aog.fillStyle = rng() > 0.4 ? '#eaeaea' : '#4a4a4a';
      aog.fillRect(x, 0, w, size);
    }
    // T3: Iconic SNES Bogmire wall drainage grates & Viking poster accents embedded in the mud cliff
    ag.fillStyle = '#334155';
    ag.beginPath(); ag.arc(size * 0.25, size * 0.56, 16 * s, 0, Math.PI * 2); ag.fill();
    ag.strokeStyle = '#94a3b8'; ag.lineWidth = 3 * s; ag.stroke();
    ag.fillStyle = '#facc15'; ag.fillRect(size * 0.68, size * 0.42, 24 * s, 32 * s);
    ag.fillStyle = '#dc2626'; ag.fillRect(size * 0.68 + 3 * s, size * 0.42 + 4 * s, 18 * s, 10 * s);
    ag.fillStyle = '#2563eb'; ag.fillRect(size * 0.68 + 3 * s, size * 0.42 + 16 * s, 18 * s, 12 * s);
  } else if (planet === 'newMojave') {
    // SNES New Mojave armored military olive-green & dark-brown camouflage cliff wall (matching mojave_1.png!)
    ag.fillStyle = '#2c3c14'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#787878'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#585858'; mg.fillRect(0, 0, size, size);
    // Organic military camo blotches
    for (let i = 0; i < 48; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (18 + rng() * 34) * s, ry = (12 + rng() * 26) * s;
      ag.fillStyle = i % 3 === 0 ? '#4d5c1c' : i % 3 === 1 ? '#1a240b' : '#3e3214';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, rng() * Math.PI, 0, Math.PI * 2); ag.fill();
    }
    // Vertical armored plate seams
    ag.strokeStyle = '#0d1406'; ag.lineWidth = 4 * s;
    hg.strokeStyle = '#202020'; hg.lineWidth = 5 * s;
    for (let k = 0; k < size; k += 42 * s) {
      ag.beginPath(); ag.moveTo(k, 0); ag.lineTo(k, size); ag.stroke();
      hg.beginPath(); hg.moveTo(k, 0); hg.lineTo(k, size); hg.stroke();
    }
  } else if (planet === 'nho') {
    ag.fillStyle = '#162032'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#686868'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#404040'; mg.fillRect(0, 0, size, size);
    for (let i = 0; i < 45; i++) {
      const x = rng() * size, y = rng() * size, w = (6 + rng() * 18) * s, h = (14 + rng() * 44) * s;
      ag.fillStyle = rng() > 0.45 ? 'rgba(56, 189, 248, 0.34)' : 'rgba(12, 18, 28, 0.5)';
      ag.fillRect(x, y, w, h);
      hg.fillStyle = rng() > 0.5 ? '#c6c6c6' : '#424242';
      hg.fillRect(x, y, w, h);
    }
  } else {
    // SNES Inferno stepped black-steel fortress wall with glowing crimson bevel edges (inferno_3.png)
    ag.fillStyle = '#141216'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#484848'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#727272'; mg.fillRect(0, 0, size, size);
    [emiC, eg] = mkCanvas(size);
    eg.fillStyle = '#000000'; eg.fillRect(0, 0, size, size);
    const cols = 4, rows = 4;
    const cw = size / cols, ch = size / rows;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const x = c * cw, y = r * ch;
        ag.fillStyle = '#1e1c22'; ag.fillRect(x + 4 * s, y + 4 * s, cw - 8 * s, ch - 8 * s);
        ag.strokeStyle = '#991b1b'; ag.lineWidth = 3 * s;
        ag.strokeRect(x + 4 * s, y + 4 * s, cw - 8 * s, ch - 8 * s);
        eg.strokeStyle = 'rgba(220, 38, 38, 0.55)'; eg.lineWidth = 2.5 * s;
        eg.strokeRect(x + 4 * s, y + 4 * s, cw - 8 * s, ch - 8 * s);
        hg.fillStyle = '#c0c0c0'; hg.fillRect(x + 6 * s, y + 6 * s, cw - 12 * s, ch - 12 * s);
      }
    }
  }

  const normalC = heightToNormal(hgtC, 2.5);
  const set: PlanetPbrSet = {
    map: toPbrTex(albC, 1, 1, true),
    normalMap: toPbrTex(normalC, 1, 1, false),
    roughnessMap: toPbrTex(rghC, 1, 1, false),
    metalnessMap: toPbrTex(metC, 1, 1, false),
    aoMap: toPbrTex(aoC, 1, 1, false),
    ...(emiC ? { emissiveMap: toPbrTex(emiC, 1, 1, true) } : {}),
  };
  wallCache.set(planet, set);
  return set;
}

export function createPlanetGroundMaterial(planet: OtherPlanet): THREE.MeshStandardMaterial {
  const pbr = createPlanetGroundPbr(planet);
  return new THREE.MeshStandardMaterial({
    map: pbr.map, normalMap: pbr.normalMap, normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: pbr.roughnessMap, metalnessMap: pbr.metalnessMap, aoMap: pbr.aoMap,
    ...(pbr.emissiveMap ? { emissive: 0xffffff, emissiveMap: pbr.emissiveMap, emissiveIntensity: 2.3 } : {}),
    roughness: planet === 'bogmire' ? 0.55 : 0.92, metalness: planet === 'bogmire' ? 0.35 : 0.1,
  });
}

export function createPlanetWallMaterial(planet: OtherPlanet, side: THREE.Side = THREE.FrontSide): THREE.MeshStandardMaterial {
  const pbr = createPlanetWallPbr(planet);
  return new THREE.MeshStandardMaterial({
    map: pbr.map, normalMap: pbr.normalMap, roughnessMap: pbr.roughnessMap, metalnessMap: pbr.metalnessMap, aoMap: pbr.aoMap,
    ...(pbr.emissiveMap ? { emissive: 0xffffff, emissiveMap: pbr.emissiveMap, emissiveIntensity: 1.05 } : {}),
    roughness: 0.82, metalness: planet === 'bogmire' ? 0.12 : 0.58, side,
  });
}
