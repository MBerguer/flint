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
    // Rich deep SNES Bogmire swamp blue water background (matching bogmire_2.png)
    ag.fillStyle = '#0a2472'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#242424'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#525252'; mg.fillRect(0, 0, size, size);
    for (let i = 0; i < 120; i++) {
      const cx = rng() * size, cy = rng() * size, rx = (10 + rng() * 30) * s, ry = (4 + rng() * 10) * s;
      ag.fillStyle = rng() > 0.35 ? 'rgba(29, 78, 216, 0.38)' : 'rgba(12, 42, 110, 0.42)';
      ag.beginPath(); ag.ellipse(cx, cy, rx, ry, rng() * 0.4, 0, Math.PI * 2); ag.fill();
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
    ag.fillStyle = '#3a2516'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#d8d8d8'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#121212'; mg.fillRect(0, 0, size, size);
    for (let i = 0; i < 120; i++) {
      const x = rng() * size, w = (3 + rng() * 8) * s;
      ag.fillStyle = rng() > 0.2 ? 'rgba(26, 15, 8, 0.35)' : 'rgba(54, 98, 28, 0.35)';
      ag.fillRect(x, 0, w, size);
      hg.fillStyle = rng() > 0.5 ? '#b8b8b8' : '#4a4a4a';
      hg.fillRect(x, 0, w, size);
    }
  } else if (planet === 'newMojave') {
    ag.fillStyle = '#1d2f22'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#828282'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#9e9e9e'; mg.fillRect(0, 0, size, size);
    ag.strokeStyle = '#36523b'; ag.lineWidth = 8 * s;
    hg.strokeStyle = '#d4d4d4'; hg.lineWidth = 8 * s;
    for (let k = 0; k < size; k += 64 * s) {
      ag.strokeRect(k, 0, 64 * s, size);
      hg.strokeRect(k, 0, 64 * s, size);
      ag.beginPath(); ag.moveTo(k, 0); ag.lineTo(k + 64 * s, size); ag.stroke();
      hg.beginPath(); hg.moveTo(k, 0); hg.lineTo(k + 64 * s, size); hg.stroke();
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
    ag.fillStyle = '#181212'; ag.fillRect(0, 0, size, size);
    rg.fillStyle = '#c0c0c0'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#262626'; mg.fillRect(0, 0, size, size);
    [emiC, eg] = mkCanvas(size);
    eg.fillStyle = '#000000'; eg.fillRect(0, 0, size, size);
    for (let i = 0; i < 16; i++) {
      let x = rng() * size, y = 0;
      ag.strokeStyle = '#ff4400'; ag.lineWidth = 3 * s;
      eg.strokeStyle = '#ff5500'; eg.lineWidth = 3 * s;
      hg.strokeStyle = '#202020'; hg.lineWidth = 4 * s;
      ag.beginPath(); eg.beginPath(); hg.beginPath();
      ag.moveTo(x, y); eg.moveTo(x, y); hg.moveTo(x, y);
      for (let seg = 0; seg < 6; seg++) {
        x += (rng() - 0.5) * 40 * s;
        y += size / 6;
        ag.lineTo(x, y); eg.lineTo(x, y); hg.lineTo(x, y);
      }
      ag.stroke(); eg.stroke(); hg.stroke();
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
