// src/render/kits/drakonisKit.ts - Dedicated 1:1 Drakonis alien track kit (ribbed organic walls, purple organic edge bumps, bio nodes)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, mulberry32 } from '../planetPbr';
import { createPlanetWallPbr } from '../planetSurfacePbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitFrameOf } from './kitHelpers';
import { createDrakonisRailGeo } from './railMeshes';

const CURB_WIDTH = 0.6;
const CURB_HEIGHT = 0.55;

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
  for (const s of track.samples) {
    if (s.s < nextS || s.gap) continue;
    nextS = s.s + 2.25;
    idx++;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      const edge = side * (f.s.width / 2);

      // Irregular organic clusters of thicker dragon claws & segmented vertebrae with natural gaps (like SNES Drakonis!)
      const roll = rng();
      if (roll > 0.14) {
        kitAt(f, edge - side * (CURB_WIDTH * 0.3) + (rng() - 0.5) * 0.18, f.z + CURB_HEIGHT + 0.1 + (rng() - 0.5) * 0.12, p);
        dummy.position.set(p.x, p.y, p.z);
        const outYaw = (side === -1 ? f.s.heading : f.s.heading + Math.PI) + (rng() - 0.5) * 0.24;
        dummy.rotation.set((rng() - 0.5) * 0.16, outYaw, (rng() - 0.5) * 0.14);
        const isClaw = roll > 0.38;
        const sc = isClaw ? (1.15 + rng() * 0.38) : (0.95 + rng() * 0.22);
        dummy.scale.set(0.95 + rng() * 0.2, sc, sc);
        dummy.updateMatrix();
        if (isClaw) clawMats.push(dummy.matrix.clone());
        else spineMats.push(dummy.matrix.clone());
      }

      if (s.z > 2.5) continue;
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
    color: 0x3b4a6b, map: wallPbr.map, normalMap: wallPbr.normalMap,
    roughness: 0.58, metalness: 0.42, flatShading: true,
  });
  const bumpMat = new THREE.MeshStandardMaterial({
    color: 0x581c87, emissive: 0x24073d, emissiveIntensity: 0.45, roughness: 0.22, metalness: 0.38,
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
