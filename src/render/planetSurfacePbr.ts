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
    ag.fillStyle = '#130c22'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#c8c8c8'; rg.fillRect(0, 0, size, size);
    for (let i = 0; i < 90; i++) {
      const cx = rng() * size, cy = rng() * size, r = (8 + rng() * 26) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(44, 24, 78, 0.34)' : 'rgba(10, 6, 20, 0.42)';
      ag.beginPath(); ag.arc(cx, cy, r, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(160,160,160,0.3)' : 'rgba(65,65,65,0.3)';
      hg.beginPath(); hg.arc(cx, cy, r, 0, Math.PI * 2); hg.fill();
    }
  } else if (planet === 'bogmire') {
    // Vibrant royal-blue SNES Bogmire swamp water with sparkling bright-blue ripples (bogmire_2.png)
    ag.fillStyle = '#071b82'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#242424'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#525252'; mg.fillRect(0, 0, size, size);
    for (let i = 0; i < 160; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (6 + rng() * 22) * s, ry = (3 + rng() * 8) * s;
      ag.fillStyle = rng() > 0.45 ? 'rgba(56, 130, 246, 0.52)' : 'rgba(6, 18, 92, 0.55)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, rng() * 0.3, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(155,155,155,0.24)' : 'rgba(95,95,95,0.24)';
      hg.beginPath(); hg.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); hg.fill();
    }
  } else if (planet === 'newMojave') {
    ag.fillStyle = '#a8531b'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#dcdcdc'; rg.fillRect(0, 0, size, size);
    for (let i = 0; i < 85; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (12 + rng() * 34) * s, ry = (5 + rng() * 14) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(196, 114, 48, 0.32)' : 'rgba(116, 48, 16, 0.34)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, -0.35, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = rng() > 0.5 ? 'rgba(175,175,175,0.26)' : 'rgba(72,72,72,0.26)';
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
    ag.fillStyle = '#1b1110'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#c4c4c4'; rg.fillRect(0, 0, size, size);
    [emiC, eg] = mkCanvas(size);
    eg.fillStyle = '#000000'; eg.fillRect(0, 0, size, size);

    for (let i = 0; i < 70; i++) {
      const cx = rng() * size, cy = rng() * size, r = (8 + rng() * 24) * s;
      ag.fillStyle = rng() > 0.5 ? 'rgba(42, 22, 18, 0.45)' : 'rgba(14, 8, 8, 0.5)';
      ag.beginPath(); ag.arc(cx, cy, r, 0, Math.PI * 2); ag.fill();
      hg.fillStyle = 'rgba(185,185,185,0.35)';
      hg.beginPath(); hg.arc(cx, cy, r, 0, Math.PI * 2); hg.fill();
    }
    for (let i = 0; i < 18; i++) {
      let x = rng() * size, y = rng() * size;
      ag.strokeStyle = '#ff5200'; ag.lineWidth = (4 + rng() * 6) * s;
      eg.strokeStyle = '#ff6a00'; eg.lineWidth = (3.5 + rng() * 5.5) * s;
      hg.strokeStyle = '#202020'; hg.lineWidth = (6 + rng() * 6) * s;
      rg.strokeStyle = '#303030'; rg.lineWidth = (4 + rng() * 5) * s;
      ag.beginPath(); eg.beginPath(); hg.beginPath(); rg.beginPath();
      ag.moveTo(x, y); eg.moveTo(x, y); hg.moveTo(x, y); rg.moveTo(x, y);
      for (let seg = 0; seg < 4; seg++) {
        x += (rng() - 0.5) * 90 * s;
        y += (rng() - 0.5) * 90 * s;
        ag.lineTo(x, y); eg.lineTo(x, y); hg.lineTo(x, y); rg.lineTo(x, y);
      }
      ag.stroke(); eg.stroke(); hg.stroke(); rg.stroke();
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
    ag.fillStyle = '#323f5c'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#707070'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#505050'; mg.fillRect(0, 0, size, size);
    for (let x = 0; x < size; x += Math.round(24 * s)) {
      ag.fillStyle = '#47597d'; ag.fillRect(x, 0, 10 * s, size);
      hg.fillStyle = '#c8c8c8'; hg.fillRect(x, 0, 10 * s, size);
      aog.fillStyle = '#606060'; aog.fillRect(x + 12 * s, 0, 6 * s, size);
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
