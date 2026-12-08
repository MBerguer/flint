// src/render/kits/bogmireKit.ts - Dedicated 1:1 Bogmire swamp track kit (mud embankments, twisted roots, mossy rocks & rotten logs)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, mulberry32 } from '../planetPbr';
import { createPlanetWallPbr } from '../planetSurfacePbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitComputeFlatCrossingMask, kitComputeOverpassMask, kitFrameOf, kitIsSideInFlatCrossing } from './kitHelpers';
import { createBogmireSpikedClampGeo } from './railMeshes';

const CURB_WIDTH = 0.62;
const CURB_HEIGHT = 0.5;

export function buildBogmireTrackKit(track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';

  const roadPbr = createPlanetRoadPbr('bogmire');
  const wallPbr = createPlanetWallPbr('bogmire');

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPbr.map, normalMap: roadPbr.normalMap, normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: roadPbr.roughnessMap, metalnessMap: roadPbr.metalnessMap, aoMap: roadPbr.aoMap,
    roughness: 0.92, metalness: 0.32, envMapIntensity: 1.25,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x3b2718, map: wallPbr.map, normalMap: wallPbr.normalMap,
    roughness: 0.92, metalness: 0.06, side: THREE.DoubleSide,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPbr.map, normalMap: wallPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: wallPbr.roughnessMap, aoMap: wallPbr.aoMap,
    roughness: 0.95, metalness: 0.05, side: THREE.DoubleSide,
  });

  const spine = kitBuildSpineMeshes(track, CURB_WIDTH, CURB_HEIGHT, 5, 5, roadMat, curbMat, wallMat);
  g.add(spine.road, spine.curb, spine.wall);

  // Mud embankments, tangled tree roots, mossy swamp boulders & rotten rim logs (ZERO cylinders, ZERO lights, ZERO spikes!)
  const rng = mulberry32(0x806a1e);
  const mudMats: THREE.Matrix4[] = [];
  const mossRockMats: THREE.Matrix4[] = [];
  const rootMats: THREE.Matrix4[] = [];
  const logMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const lastPos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];

  let nextS = 0;
  const overpassMask = kitComputeOverpassMask(track);
  const flatMask = kitComputeFlatCrossingMask(track);
  for (let siIdx = 0; siIdx < track.samples.length; siIdx++) {
    const s = track.samples[siIdx]!;
    if (s.s < nextS || s.gap) continue;
    nextS = s.s + 2.4;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      if (kitIsSideInFlatCrossing(flatMask, siIdx, side)) continue;
      const edge = side * (f.s.width / 2);
      // SNES Bogmire thick continuous black iron pipe (dense overlap so tight curves have ZERO gaps!) + 5-spike silver clamps
      kitAt(f, edge - side * (CURB_WIDTH * 0.35), f.z + CURB_HEIGHT + 0.28, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, f.s.heading, Math.PI / 2);
      dummy.scale.set(0.46, 2.95, 0.46);
      dummy.updateMatrix();
      logMats.push(dummy.matrix.clone());

      kitAt(f, edge - side * (CURB_WIDTH * 0.35), f.z + CURB_HEIGHT + 0.28, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, side === -1 ? f.s.heading : f.s.heading + Math.PI, 0);
      dummy.scale.set(1.0, 1.0, 1.0);
      dummy.updateMatrix();
      rootMats.push(dummy.matrix.clone());

      if (overpassMask[siIdx]) continue;
      const si = side === 1 ? 0 : 1;
      const top = f.z + CURB_HEIGHT - 0.25;
      kitAt(f, edge + side * 1.15, top * 0.42, p);
      const prev = lastPos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.3) continue;
      lastPos[si] = p.clone();

      // Warm ochre-brown striated mud cliff buttress (matching bogmire_2.png!)
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set((rng() - 0.5) * 0.16, rng() * Math.PI * 2, (rng() - 0.5) * 0.16);
      dummy.scale.set(1.9 + rng() * 0.8, top * (0.43 + rng() * 0.06), 1.6 + rng() * 0.7);
      dummy.updateMatrix();
      mudMats.push(dummy.matrix.clone());

      if (rng() > 0.72) {
        kitAt(f, edge + side * (2.3 + rng() * 0.9), 1.0 + rng() * 1.0, p);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(rng(), rng() * Math.PI * 2, rng());
        dummy.scale.set(1.1 + rng() * 0.7, 0.8 + rng() * 0.5, 1.1 + rng() * 0.6);
        dummy.updateMatrix();
        mossRockMats.push(dummy.matrix.clone());
      }
    }
  }

  const mudMat = new THREE.MeshStandardMaterial({
    color: 0x7c481c, map: wallPbr.map, normalMap: wallPbr.normalMap, roughness: 0.88, metalness: 0.05, flatShading: true,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x355c22, roughness: 0.88, metalness: 0.05, flatShading: true });
  const clampMat = new THREE.MeshStandardMaterial({ color: 0xdbe2ea, roughness: 0.24, metalness: 0.9 });
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x16191e, roughness: 0.32, metalness: 0.84 });

  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.1, 0), mudMat, mudMats);
  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.0, 0), mossMat, mossRockMats);
  kitAddInstanced(g, createBogmireSpikedClampGeo(), clampMat, rootMats);
  kitAddInstanced(g, new THREE.CylinderGeometry(1.0, 1.0, 1.0, 10), pipeMat, logMats);

  g.add(kitBuildStartLine(track, CURB_WIDTH));
  return g;
}
