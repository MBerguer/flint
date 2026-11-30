// src/render/kits/bogmireKit.ts - Dedicated 1:1 Bogmire swamp track kit (mud embankments, twisted roots, mossy rocks & rotten logs)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, mulberry32 } from '../planetPbr';
import { createPlanetWallPbr } from '../planetSurfacePbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitFrameOf } from './kitHelpers';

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
  for (const s of track.samples) {
    if (s.s < nextS || s.gap || s.z > 2.5) continue;
    nextS = s.s + 3.0;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      const si = side === 1 ? 0 : 1;
      const edge = side * (f.s.width / 2);
      const top = f.z + CURB_HEIGHT - 0.25;
      kitAt(f, edge + side * 1.15, top * 0.42, p);
      const prev = lastPos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.3) continue;
      lastPos[si] = p.clone();

      // Sloped muddy earth embankment sinking into the swamp water
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set((rng() - 0.5) * 0.2, rng() * Math.PI * 2, (rng() - 0.5) * 0.2);
      dummy.scale.set(2.0 + rng() * 0.9, top * (0.43 + rng() * 0.06), 1.8 + rng() * 0.8);
      dummy.updateMatrix();
      mudMats.push(dummy.matrix.clone());

      // Moss-covered swamp rocks hugging the waterline
      if (rng() > 0.25) {
        kitAt(f, edge + side * (2.3 + rng() * 0.9), 1.2 + rng() * 1.4, p);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(rng(), rng() * Math.PI * 2, rng());
        dummy.scale.set(1.6 + rng() * 1.1, 1.2 + rng() * 0.9, 1.5 + rng() * 0.9);
        dummy.updateMatrix();
        mossRockMats.push(dummy.matrix.clone());
      }

      // Tangled dark timber root plunging from the mud wall into the swamp
      if (rng() > 0.4) {
        kitAt(f, edge + side * 1.55, top * 0.55, p);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0.32 * side, f.s.heading + (rng() - 0.5) * 0.6, 0.25 * (rng() - 0.5));
        dummy.scale.set(0.36 + rng() * 0.2, top * 0.72, 0.36 + rng() * 0.2);
        dummy.updateMatrix();
        rootMats.push(dummy.matrix.clone());
      }

      // Rotten timber log / wooden curb edging along the mud track rim
      kitAt(f, edge - side * (CURB_WIDTH * 0.35), f.z + CURB_HEIGHT + 0.06, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, f.s.heading, Math.PI / 2);
      dummy.scale.set(0.26, 2.7, 0.26);
      dummy.updateMatrix();
      logMats.push(dummy.matrix.clone());
    }
  }

  const mudMat = new THREE.MeshStandardMaterial({
    color: 0x3b2618, map: wallPbr.map, normalMap: wallPbr.normalMap, roughness: 0.92, metalness: 0.06, flatShading: true,
  });
  const mossMat = new THREE.MeshStandardMaterial({ color: 0x355c22, roughness: 0.88, metalness: 0.05, flatShading: true });
  const rootMat = new THREE.MeshStandardMaterial({ color: 0x2c1b10, roughness: 0.94, metalness: 0.04 });
  const logMat = new THREE.MeshStandardMaterial({
    color: 0x4b3220, map: wallPbr.map, normalMap: wallPbr.normalMap, roughness: 0.9, metalness: 0.05,
  });

  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.1, 0), mudMat, mudMats);
  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.0, 0), mossMat, mossRockMats);
  kitAddInstanced(g, new THREE.CylinderGeometry(0.5, 1.0, 1.0, 6), rootMat, rootMats);
  kitAddInstanced(g, new THREE.CylinderGeometry(1.0, 1.0, 1.0, 7), logMat, logMats);

  g.add(kitBuildStartLine(track, CURB_WIDTH));
  return g;
}
