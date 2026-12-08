// src/render/kits/drakonisKit.ts - Dedicated 1:1 Drakonis alien track kit (ribbed organic walls, purple organic edge bumps, bio nodes)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, mulberry32 } from '../planetPbr';
import { createPlanetWallPbr } from '../planetSurfacePbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitComputeFlatCrossingMask, kitComputeOverpassMask, kitFrameOf, kitIsSideInFlatCrossing } from './kitHelpers';
import { createDrakonisRailGeo } from './railMeshes';

const CURB_WIDTH = 0.55;
// Keep the rectangular curb flat/hidden under the organic sinuous vertebra rail so the border is NEVER a straight ruler line!
const CURB_HEIGHT = 0.06;

export function buildDrakonisTrackKit(track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';

  const roadPbr = createPlanetRoadPbr('drakonis');
  const wallPbr = createPlanetWallPbr('drakonis');

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPbr.map, normalMap: roadPbr.normalMap, normalScale: new THREE.Vector2(1.2, 1.2),
    roughnessMap: roadPbr.roughnessMap, metalnessMap: roadPbr.metalnessMap, aoMap: roadPbr.aoMap,
    ...(roadPbr.emissiveMap ? { emissive: 0xffffff, emissiveMap: roadPbr.emissiveMap, emissiveIntensity: 1.2 } : {}),
    roughness: 0.88, metalness: 0.42, envMapIntensity: 1.2,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x4c1d6e, normalMap: wallPbr.normalMap, roughness: 0.48, metalness: 0.35, side: THREE.DoubleSide,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPbr.map, normalMap: wallPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: wallPbr.roughnessMap, metalnessMap: wallPbr.metalnessMap, aoMap: wallPbr.aoMap,
    roughness: 0.68, metalness: 0.48, side: THREE.DoubleSide,
  });

  const spine = kitBuildSpineMeshes(track, CURB_WIDTH, CURB_HEIGHT, 6, 5, roadMat, curbMat, wallMat);
  g.add(spine.road, spine.curb, spine.wall);

  // Sculpted biomechanical purple vertebra spine + hanging curved dragon claws in organic pseudo-random pattern!
  const rng = mulberry32(0xd8a015);
  const ribMats: THREE.Matrix4[] = [];
  const spineMats: THREE.Matrix4[] = [];
  const clawMats: THREE.Matrix4[] = [];
  const cyanNodeMats: THREE.Matrix4[] = [];
  const redNodeMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const lastPos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];

  let nextS = 0;
  let idx = 0;
  const overpassMask = kitComputeOverpassMask(track);
  const flatMask = kitComputeFlatCrossingMask(track);
  for (let siIdx = 0; siIdx < track.samples.length; siIdx++) {
    const s = track.samples[siIdx]!;
    if (s.s < nextS || s.gap) continue;
    nextS = s.s + 2.25;
    idx++;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      if (kitIsSideInFlatCrossing(flatMask, siIdx, side)) continue;
      const edge = side * (f.s.width / 2);

      // Irregular sinuous organic border (strong lateral wave + real gaps + giant clustered claws — NEVER a straight line!)
      const roll = rng();
      if (roll > 0.18) {
        const wave = Math.sin(s.s * 0.24 + side * 1.7) * 0.55 + Math.cos(s.s * 0.63) * 0.28 + (rng() - 0.5) * 0.32;
        kitAt(f, edge - side * 0.18 + wave, f.z + 0.34 + (rng() - 0.5) * 0.18, p);
        dummy.position.set(p.x, p.y, p.z);
        const outYaw = (side === -1 ? f.s.heading : f.s.heading + Math.PI) + Math.cos(s.s * 0.24) * 0.22 + (rng() - 0.5) * 0.28;
        dummy.rotation.set((rng() - 0.5) * 0.2, outYaw, (rng() - 0.5) * 0.18);
        const isClaw = roll > 0.34;
        const sc = isClaw ? (1.05 + rng() * 0.38) : (0.9 + rng() * 0.24);
        dummy.scale.set(0.95 + rng() * 0.25, sc, sc);
        dummy.updateMatrix();
        if (isClaw) clawMats.push(dummy.matrix.clone());
        else spineMats.push(dummy.matrix.clone());
      }

      if (overpassMask[siIdx]) continue;
      const si = side === 1 ? 0 : 1;
      const top = f.z + CURB_HEIGHT - 0.25;
      kitAt(f, edge + side * 0.95, top * 0.46, p);
      const prev = lastPos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.0) continue;
      lastPos[si] = p.clone();

      // Organic ribbed blue-grey alien buttress (curved tapering fin, never a tin cylinder)
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, f.s.heading + (rng() - 0.5) * 0.25, 0.08 * side);
      dummy.scale.set(1.05 + rng() * 0.35, top * 0.47, 1.35 + rng() * 0.4);
      dummy.updateMatrix();
      ribMats.push(dummy.matrix.clone());

      // Subtle embedded bioluminescent cyan & red organic nodes along the cliff ribs
      if (idx % 3 === 0) {
        kitAt(f, edge + side * 1.48, top * (0.45 + (rng() - 0.5) * 0.35), p);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, f.s.heading, 0);
        dummy.scale.set(0.32, 0.42, 0.32);
        dummy.updateMatrix();
        if (idx % 6 === 0) redNodeMats.push(dummy.matrix.clone());
        else cyanNodeMats.push(dummy.matrix.clone());
      }
    }
  }

  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x306a98, emissive: 0x10283d, emissiveIntensity: 0.42, map: wallPbr.map, normalMap: wallPbr.normalMap,
    roughness: 0.48, metalness: 0.45, flatShading: true,
  });
  const bumpMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.24, metalness: 0.32,
  });
  const cyanNodeMat = new THREE.MeshStandardMaterial({
    color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 2.2, roughness: 0.18,
  });
  const redNodeMat = new THREE.MeshStandardMaterial({
    color: 0xf43f5e, emissive: 0xe11d48, emissiveIntensity: 2.2, roughness: 0.18,
  });

  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.05, 0), ribMat, ribMats);
  kitAddInstanced(g, createDrakonisRailGeo(false), bumpMat, spineMats);
  kitAddInstanced(g, createDrakonisRailGeo(true), bumpMat, clawMats);
  kitAddInstanced(g, new THREE.SphereGeometry(0.65, 8, 6), cyanNodeMat, cyanNodeMats);
  kitAddInstanced(g, new THREE.SphereGeometry(0.65, 8, 6), redNodeMat, redNodeMats);

  g.add(kitBuildStartLine(track, CURB_WIDTH));
  return g;
}
