// src/render/planets/wideFieldProps.ts - Instanced SNES wide-field background scenery for all 6 planets

import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import type { PlanetType } from '../../sim/championship';
import { toThree } from '../coords';
import { mulberry32 } from '../planetPbr';

function isClear(track: TrackGeometry, x: number, y: number, minDist = 10.2): boolean {
  const minSq = minDist * minDist;
  for (let i = 0; i < track.samples.length; i += 3) {
    const p = track.samples[i]!.pos;
    const dx = p.x - x;
    const dy = p.y - y;
    if (dx * dx + dy * dy < minSq) return false;
  }
  return true;
}

function addInst(parent: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]): void {
  if (mats.length === 0) return;
  const im = new THREE.InstancedMesh(geo, mat, mats.length);
  mats.forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  parent.add(im);
}

/** Populates the entire surrounding & inner stage floor with authentic SNES instanced props (2-4 draw calls). */
export function buildWideFieldScenery(planet: PlanetType, track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = `wide-field-${planet}`;

  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (const s of track.samples) {
    if (s.pos.x < minX) minX = s.pos.x; if (s.pos.x > maxX) maxX = s.pos.x;
    if (s.pos.y < minY) minY = s.pos.y; if (s.pos.y > maxY) maxY = s.pos.y;
  }
  const margin = 125;
  const rng = mulberry32(planet.charCodeAt(0) * 1337 + planet.charCodeAt(2) * 97 + 19);
  const step = planet === 'bogmire' ? 28 : planet === 'nho' ? 18 : 21;
  const pts: { x: number; y: number; r: number }[] = [];

  // 1) Dense near-track corridor pass (10.5..30 units from centerline) — what fills the player's gameplay zoom!
  const corridorStep = planet === 'bogmire' ? 24 : planet === 'nho' ? 12 : 15;
  for (let i = 0; i < track.samples.length; i += corridorStep) {
    const smp = track.samples[i]!;
    if (smp.gap) continue;
    const nx = -Math.sin(smp.heading);
    const ny = Math.cos(smp.heading);
    const tx = Math.cos(smp.heading);
    const ty = Math.sin(smp.heading);
    for (const side of [1, -1]) {
      // Inner trackside band (hugs cliff foot) + mid gameplay-zoom band
      for (const band of [0, 1]) {
        if (planet === 'bogmire' && band === 0 && rng() > 0.55) continue;
        const dist = band === 0 ? 10.8 + rng() * 5.2 : 17.5 + rng() * 11.5;
        const along = (rng() - 0.5) * 6.5;
        const px = smp.pos.x + nx * side * dist + tx * along;
        const py = smp.pos.y + ny * side * dist + ty * along;
        if (!isClear(track, px, py, 9.8)) continue;
        pts.push({ x: px, y: py, r: rng() });
      }
    }
  }

  // 2) Wide-field outer & inner courtyard scatter
  for (let x = minX - margin; x <= maxX + margin; x += step) {
    for (let y = minY - margin; y <= maxY + margin; y += step) {
      const jx = x + (rng() - 0.5) * step * 0.72;
      const jy = y + (rng() - 0.5) * step * 0.72;
      if (rng() > 0.78) continue;
      if (!isClear(track, jx, jy, 10.5)) continue;
      pts.push({ x: jx, y: jy, r: rng() });
    }
  }

  const dummy = new THREE.Object3D();
  const aMats: THREE.Matrix4[] = [];
  const bMats: THREE.Matrix4[] = [];
  const cMats: THREE.Matrix4[] = [];

  if (planet === 'chem6') {
    // SNES Chem VI: silver chemical tanks with red bands + flaming exhaust stacks + metal dome vents
    for (const pt of pts) {
      const p = toThree(pt.x, pt.y, 0);
      if (pt.r < 0.34) {
        dummy.position.set(p.x, 3.8, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
        dummy.position.set(p.x, 4.4, p.z); dummy.scale.set(1.04, 1, 1.04); dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      } else if (pt.r < 0.76) {
        dummy.position.set(p.x, 2.2, p.z); dummy.rotation.set(0, 0, 0); dummy.scale.set(0.28, 0.65, 0.28); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
        dummy.position.set(p.x, 5.2, p.z); dummy.scale.set(0.75, 1.4, 0.75); dummy.updateMatrix();
        cMats.push(dummy.matrix.clone());
      } else {
        dummy.position.set(p.x, 0.9, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.1, 0.35, 1.1); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
      }
    }
    addInst(g, new THREE.CylinderGeometry(2.1, 2.2, 7.6, 12), new THREE.MeshStandardMaterial({ color: 0x9aa2ae, roughness: 0.38, metalness: 0.78 }), aMats);
    addInst(g, new THREE.CylinderGeometry(2.15, 2.15, 1.1, 12), new THREE.MeshStandardMaterial({ color: 0xcc1818, roughness: 0.4 }), bMats);
    addInst(g, new THREE.ConeGeometry(0.95, 2.4, 7), new THREE.MeshStandardMaterial({ color: 0xffd040, emissive: 0xff7a00, emissiveIntensity: 2.6, roughness: 0.2 }), cMats);
  } else if (planet === 'drakonis') {
    // SNES Drakonis: dark organic alien pods, craters & violet-blue ribbed turret mounds across the black void
    for (const pt of pts) {
      const p = toThree(pt.x, pt.y, 0);
      dummy.position.set(p.x, 1.6, p.z); dummy.rotation.set(0, rng() * 6, 0);
      const sc = 0.7 + rng() * 0.7;
      dummy.scale.set(sc, sc * (pt.r < 0.5 ? 1.1 : 0.45), sc); dummy.updateMatrix();
      aMats.push(dummy.matrix.clone());
      if (pt.r < 0.45) {
        dummy.position.set(p.x, 3.1 * sc, p.z); dummy.scale.set(0.55 * sc, 0.55 * sc, 0.55 * sc); dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      }
    }
    addInst(g, new THREE.CylinderGeometry(1.4, 2.6, 3.2, 8), new THREE.MeshStandardMaterial({ color: 0x263a5c, emissive: 0x160a28, emissiveIntensity: 0.5, roughness: 0.55, metalness: 0.35 }), aMats);
    addInst(g, new THREE.SphereGeometry(1.1, 8, 6), new THREE.MeshStandardMaterial({ color: 0x9333ea, emissive: 0x7e22ce, emissiveIntensity: 1.6, roughness: 0.25 }), bMats);
  } else if (planet === 'bogmire') {
    // SNES Bogmire: sparse floating brown wooden logs & swamp stumps in the royal-navy water
    for (const pt of pts) {
      const p = toThree(pt.x, pt.y, 0);
      if (pt.r < 0.55) {
        dummy.position.set(p.x, 0.45, p.z); dummy.rotation.set(0, rng() * Math.PI, Math.PI / 2); dummy.scale.set(0.8, 1.0 + rng() * 0.6, 0.8); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
      } else {
        dummy.position.set(p.x, 1.1, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.1, 0.9, 1.1); dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      }
    }
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x7a4216, roughness: 0.9, metalness: 0.05 });
    addInst(g, new THREE.CylinderGeometry(0.75, 0.85, 5.2, 8), woodMat, aMats);
    addInst(g, new THREE.CylinderGeometry(1.1, 1.5, 2.4, 8), woodMat, bMats);
  } else if (planet === 'newMojave') {
    // SNES New Mojave: low desert craters, dark/silver desert beetles & bleached bones across golden-ochre sand
    for (const pt of pts) {
      const p = toThree(pt.x, pt.y, 0);
      if (pt.r < 0.4) {
        dummy.position.set(p.x, 0.25, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.0 + rng() * 0.6, 0.3, 1.0 + rng() * 0.6); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
      } else if (pt.r < 0.72) {
        dummy.position.set(p.x, 0.75, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.2, 0.65, 1.6); dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      } else {
        dummy.position.set(p.x, 0.65, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.3, 0.55, 0.9); dummy.updateMatrix();
        cMats.push(dummy.matrix.clone());
      }
    }
    addInst(g, new THREE.CylinderGeometry(2.2, 2.8, 1.0, 10), new THREE.MeshStandardMaterial({ color: 0x6b3a08, roughness: 0.95 }), aMats);
    addInst(g, new THREE.SphereGeometry(1.15, 8, 6), new THREE.MeshStandardMaterial({ color: 0x3b4252, roughness: 0.45, metalness: 0.55 }), bMats);
    addInst(g, new THREE.DodecahedronGeometry(1.15, 0), new THREE.MeshStandardMaterial({ color: 0xe6dcc8, roughness: 0.7 }), cMats);
  } else if (planet === 'nho') {
    // SNES Nho: dense small dark-green pine trees + blue ice crystal clusters across the entire white snowfield
    for (const pt of pts) {
      const p = toThree(pt.x, pt.y, 0);
      const sc = 0.75 + rng() * 0.55;
      if (pt.r < 0.66) {
        dummy.position.set(p.x, 2.8 * sc, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
      } else if (pt.r < 0.92) {
        dummy.position.set(p.x, 2.0 * sc, p.z); dummy.rotation.set((rng() - 0.5) * 0.25, rng() * 6, (rng() - 0.5) * 0.25); dummy.scale.set(sc, sc, sc); dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      } else {
        dummy.position.set(p.x, 1.1, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.3, 0.8, 1.8); dummy.updateMatrix();
        cMats.push(dummy.matrix.clone());
      }
    }
    addInst(g, new THREE.ConeGeometry(1.5, 5.8, 7), new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.85, flatShading: true }), aMats);
    addInst(g, new THREE.CylinderGeometry(0.22, 1.25, 4.4, 6), new THREE.MeshPhysicalMaterial({ color: 0x2563eb, emissive: 0x1d4ed8, emissiveIntensity: 0.35, roughness: 0.15, flatShading: true }), bMats);
    addInst(g, new THREE.BoxGeometry(2.0, 1.6, 2.4), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.5, metalness: 0.5 }), cMats);
  } else {
    // SNES Inferno: burning basalt torch pillars + silver spiked dome bunkers across the deep crimson sea!
    for (const pt of pts) {
      const p = toThree(pt.x, pt.y, 0);
      if (pt.r < 0.55) {
        dummy.position.set(p.x, 3.0, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
        aMats.push(dummy.matrix.clone());
        dummy.position.set(p.x, 6.8, p.z); dummy.scale.set(0.9, 1.6, 0.9); dummy.updateMatrix();
        bMats.push(dummy.matrix.clone());
      } else {
        dummy.position.set(p.x, 0.9, p.z); dummy.rotation.set(0, rng() * 6, 0); dummy.scale.set(1.4, 0.85, 1.4); dummy.updateMatrix();
        cMats.push(dummy.matrix.clone());
      }
    }
    addInst(g, new THREE.CylinderGeometry(1.0, 1.35, 6.0, 7), new THREE.MeshStandardMaterial({ color: 0x3b120c, roughness: 0.88 }), aMats);
    addInst(g, new THREE.ConeGeometry(1.0, 2.6, 7), new THREE.MeshStandardMaterial({ color: 0xffd040, emissive: 0xff6a00, emissiveIntensity: 2.8, roughness: 0.2 }), bMats);
    addInst(g, new THREE.SphereGeometry(1.6, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.55), new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.32, metalness: 0.85 }), cMats);
  }

  return g;
}
