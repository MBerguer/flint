// src/render/hazardsFx.ts - High-detail textured 3D track hazards (slime, water, oil, snow, lava, metallic turbo pads)
import * as THREE from 'three';
import type { SurfaceHazard } from '../sim/hazards';
import { toThree } from './coords';
import {
  getLavaTexture,
  getOilTexture,
  getSlimeTexture,
  getSnowTexture,
  getTurboPadTexture,
  getWarpPadTexture,
  getWaterTexture,
} from './hazardTextures';

export interface HazardsFxHandle {
  group: THREE.Group;
  update(time: number): void;
}

interface RisingBubble {
  mesh: THREE.Mesh;
  baseY: number;
  phase: number;
  speed: number;
  maxScale: number;
}

export function buildHazardsFx(hazards: SurfaceHazard[]): HazardsFxHandle {
  const group = new THREE.Group();
  group.name = 'hazards-fx';

  const turboMaterials: THREE.MeshBasicMaterial[] = [];
  const revTurboMaterials: THREE.MeshBasicMaterial[] = [];
  const slimeMaterials: THREE.MeshStandardMaterial[] = [];
  const lavaMaterials: THREE.MeshStandardMaterial[] = [];
  const warpDiscs: THREE.Mesh[] = [];
  const bubbles: RisingBubble[] = [];

  const slimeTex = getSlimeTexture();
  const waterTex = getWaterTexture();
  const oilTex = getOilTexture();
  const lavaTex = getLavaTexture();
  const snowTex = getSnowTexture();
  const turboTex = getTurboPadTexture(false);
  const revTurboTex = getTurboPadTexture(true);
  const warpInTex = getWarpPadTexture(false);
  const warpOutTex = getWarpPadTexture(true);

  const bubbleGeo = new THREE.SphereGeometry(0.28, 10, 8);
  const slimeBubbleMat = new THREE.MeshStandardMaterial({
    color: 0x86efac,
    emissive: 0x22c55e,
    emissiveIntensity: 0.7,
    roughness: 0.1,
    transparent: true,
    opacity: 0.88,
  });
  const lavaBubbleMat = new THREE.MeshBasicMaterial({
    color: 0xfef08a,
    transparent: true,
    opacity: 0.9,
  });

  const makeDecalPlane = (radius: number, mat: THREE.Material, yLift = 0.06): THREE.Mesh => {
    const plane = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2.55, radius * 2.55), mat);
    plane.rotation.x = -Math.PI / 2;
    plane.position.y = yLift;
    return plane;
  };

  for (const h of hazards) {
    const tPos = toThree(h.pos.x, h.pos.y, h.z);
    const seedRot = (h.id * 1.618) % (Math.PI * 2);

    if (h.kind === 'slime') {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: slimeTex,
        emissiveMap: slimeTex,
        emissive: new THREE.Color(0x22c55e),
        emissiveIntensity: 0.55,
        transparent: true,
        alphaTest: 0.05,
        roughness: 0.14,
        metalness: 0.15,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      slimeMaterials.push(mat);
      const decal = makeDecalPlane(h.radius, mat, 0.07);
      decal.rotation.z = seedRot;
      g.add(decal);

      // 3 animated bubbling acid blisters rising out of the slime pool
      for (let b = 0; b < 3; b++) {
        const bm = new THREE.Mesh(bubbleGeo, slimeBubbleMat);
        const ang = seedRot + b * 2.1;
        const dist = h.radius * (0.25 + b * 0.18);
        bm.position.set(Math.cos(ang) * dist, 0.1, Math.sin(ang) * dist);
        g.add(bm);
        bubbles.push({ mesh: bm, baseY: 0.08, phase: b * 0.33 + h.id * 0.17, speed: 0.9 + b * 0.15, maxScale: 1.05 });
      }
      g.position.set(tPos.x, tPos.y, tPos.z);
      group.add(g);
    } else if (h.kind === 'water') {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: waterTex,
        emissive: new THREE.Color(0x0369a1),
        emissiveIntensity: 0.25,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.06,
        metalness: 0.72,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const decal = makeDecalPlane(h.radius * 1.08, mat, 0.07);
      decal.rotation.z = seedRot;
      g.add(decal);
      g.position.set(tPos.x, tPos.y, tPos.z);
      group.add(g);
    } else if (h.kind === 'oil') {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: oilTex,
        emissiveMap: oilTex,
        emissive: new THREE.Color(0xffffff),
        emissiveIntensity: 0.48,
        transparent: true,
        alphaTest: 0.04,
        roughness: 0.14,
        metalness: 0.32,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      const decal = makeDecalPlane(h.radius * 1.12, mat, 0.08);
      decal.rotation.z = seedRot;
      g.add(decal);
      g.position.set(tPos.x, tPos.y, tPos.z);
      group.add(g);
    } else if (h.kind === 'snow') {
      const g = new THREE.Group();
      const decalMat = new THREE.MeshStandardMaterial({
        map: snowTex,
        transparent: true,
        alphaTest: 0.05,
        roughness: 0.85,
        metalness: 0.05,
        polygonOffset: true,
        polygonOffsetFactor: -1,
      });
      const decal = makeDecalPlane(h.radius * 1.15, decalMat, 0.07);
      decal.rotation.z = seedRot;
      g.add(decal);

      // Sculpted 3D snowdrift mound on top of the frosty base
      const moundMat = new THREE.MeshStandardMaterial({ color: 0xf0f9ff, roughness: 0.88, metalness: 0.05 });
      const mound1 = new THREE.Mesh(new THREE.SphereGeometry(h.radius * 0.58, 12, 8), moundMat);
      mound1.scale.set(1.25, 0.28, 0.95);
      mound1.position.set(0, 0.14, 0);
      const mound2 = new THREE.Mesh(new THREE.SphereGeometry(h.radius * 0.36, 10, 8), moundMat);
      mound2.scale.set(1.1, 0.25, 1.0);
      mound2.position.set(h.radius * 0.38, 0.1, h.radius * 0.2);
      g.add(mound1, mound2);
      g.position.set(tPos.x, tPos.y, tPos.z);
      group.add(g);
    } else if (h.kind === 'lava') {
      const g = new THREE.Group();
      const mat = new THREE.MeshStandardMaterial({
        map: lavaTex,
        emissiveMap: lavaTex,
        emissive: new THREE.Color(0xff5500),
        emissiveIntensity: 1.15,
        transparent: true,
        alphaTest: 0.05,
        roughness: 0.35,
        metalness: 0.1,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      });
      lavaMaterials.push(mat);
      const decal = makeDecalPlane(h.radius * 1.12, mat, 0.07);
      decal.rotation.z = seedRot;
      g.add(decal);

      // Bubbling magma blisters
      for (let b = 0; b < 2; b++) {
        const bm = new THREE.Mesh(bubbleGeo, lavaBubbleMat);
        const ang = seedRot + b * 2.8;
        bm.position.set(Math.cos(ang) * h.radius * 0.35, 0.1, Math.sin(ang) * h.radius * 0.35);
        g.add(bm);
        bubbles.push({ mesh: bm, baseY: 0.08, phase: b * 0.5 + h.id * 0.23, speed: 1.25, maxScale: 0.9 });
      }
      g.position.set(tPos.x, tPos.y, tPos.z);
      group.add(g);
    } else if (h.kind === 'turbo' || h.kind === 'reverse_turbo') {
      const isRev = h.kind === 'reverse_turbo';
      const mat = new THREE.MeshBasicMaterial({
        map: isRev ? revTurboTex : turboTex,
        transparent: true,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      });
      if (isRev) revTurboMaterials.push(mat);
      else turboMaterials.push(mat);

      const pad = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 5.2), mat);
      pad.position.set(tPos.x, tPos.y + 0.08, tPos.z);
      pad.rotation.x = -Math.PI / 2;
      pad.rotation.z = (h.heading ?? 0) + (isRev ? Math.PI / 2 : -Math.PI / 2);
      group.add(pad);
    } else if (h.kind === 'warp') {
      const isExit = !h.targetPos;
      const wg = new THREE.Group();
      const mat = new THREE.MeshBasicMaterial({
        map: isExit ? warpOutTex : warpInTex,
        transparent: true,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
      });
      const disc = new THREE.Mesh(new THREE.PlaneGeometry(h.radius * 2.3, h.radius * 2.3), mat);
      disc.rotation.x = -Math.PI / 2;
      disc.position.y = 0.09;
      warpDiscs.push(disc);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(h.radius * 0.95, 0.14, 10, 24),
        new THREE.MeshBasicMaterial({ color: isExit ? 0x34d399 : 0x38bdf8 }),
      );
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.28;
      wg.add(disc, ring);
      wg.position.set(tPos.x, tPos.y, tPos.z);
      group.add(wg);
    }
  }

  return {
    group,
    update(time: number) {
      for (const wd of warpDiscs) wd.rotation.z = time * 2.6;
      const turboPulse = 0.82 + 0.18 * Math.sin(time * 10);
      for (const mat of turboMaterials) mat.color.setRGB(1.0, turboPulse * 0.88, turboPulse * 0.88);
      const revPulse = 0.78 + 0.22 * Math.sin(time * 11);
      for (const mat of revTurboMaterials) mat.color.setRGB(1.0, revPulse, 0.6);

      const slimePulse = 0.45 + 0.3 * Math.sin(time * 4.2);
      for (const mat of slimeMaterials) mat.emissiveIntensity = slimePulse;

      const lavaPulse = 0.95 + 0.45 * Math.sin(time * 5.8);
      for (const mat of lavaMaterials) mat.emissiveIntensity = lavaPulse;

      for (const b of bubbles) {
        const p = (time * b.speed + b.phase) % 1;
        // Swell smoothly then pop at the top
        const s = p < 0.82 ? (0.3 + (p / 0.82) * b.maxScale) : ((1 - p) / 0.18) * b.maxScale * 1.2;
        b.mesh.scale.set(s, s * 0.72, s);
        b.mesh.position.y = b.baseY + p * 0.28;
      }
    },
  };
}
