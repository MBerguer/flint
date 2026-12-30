// src/render/kits/infernoKit.ts - Dedicated 1:1 Inferno volcanic track kit (fractured basalt cliffs, magma fissures, jagged ember rims)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, mulberry32 } from '../planetPbr';
import { createPlanetWallPbr } from '../planetSurfacePbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitComputeFlatCrossingMask, kitComputeOverpassMask, kitFrameOf, kitIsSideInFlatCrossing } from './kitHelpers';
import { createInfernoCurvedHornGeo } from './railMeshes';

const CURB_WIDTH = 0.6;
const CURB_HEIGHT = 0.55;

export function buildInfernoTrackKit(track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';

  const roadPbr = createPlanetRoadPbr('inferno');
  const wallPbr = createPlanetWallPbr('inferno');

  // Neutral cool-steel emissive counterbalance keeps slabs cold forged-grey under Inferno's red lava sky (inferno_3.png!)
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPbr.map, normalMap: roadPbr.normalMap, normalScale: new THREE.Vector2(1.25, 1.25),
    roughnessMap: roadPbr.roughnessMap, metalnessMap: roadPbr.metalnessMap, aoMap: roadPbr.aoMap,
    emissive: 0x262c38, emissiveIntensity: 0.45,
    roughness: 0.62, metalness: 0.58, envMapIntensity: 1.15,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x241a1a, normalMap: wallPbr.normalMap, roughness: 0.85, metalness: 0.25, side: THREE.DoubleSide,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: wallPbr.map, normalMap: wallPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: wallPbr.roughnessMap, aoMap: wallPbr.aoMap,
    ...(wallPbr.emissiveMap ? { emissive: 0xffffff, emissiveMap: wallPbr.emissiveMap, emissiveIntensity: 1.1 } : {}),
    roughness: 0.9, metalness: 0.22, side: THREE.DoubleSide,
  });

  const spine = kitBuildSpineMeshes(track, CURB_WIDTH, CURB_HEIGHT, 6, 5, roadMat, curbMat, wallMat);
  g.add(spine.road, spine.curb, spine.wall);

  // Stepped black-steel fortress wall with glowing crimson bevels + massive curved forged-iron demonic horns (inferno_3.png!)
  const rng = mulberry32(0x14fe20);
  const basaltMats: THREE.Matrix4[] = [];
  const toothMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const lastPos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];

  let nextS = 0;
  const overpassMask = kitComputeOverpassMask(track);
  const flatMask = kitComputeFlatCrossingMask(track);
  for (let siIdx = 0; siIdx < track.samples.length; siIdx++) {
    const s = track.samples[siIdx]!;
    if (s.s < nextS || s.gap || s.cliffVoid) continue;
    nextS = s.s + 2.32;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      if (kitIsSideInFlatCrossing(flatMask, siIdx, side)) continue;
      const edge = side * (f.s.width / 2);

      // Massive SNES Inferno curved forged-iron demonic claws on stepped black-steel cornice (zoom_snes_inferno.png!)
      kitAt(f, edge - side * (CURB_WIDTH * 0.28), f.z + CURB_HEIGHT + 0.14, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, side === 1 ? f.s.heading : f.s.heading + Math.PI, 0);
      dummy.scale.set(1.02, 1.02, 1.02);
      dummy.updateMatrix();
      toothMats.push(dummy.matrix.clone());

      if (overpassMask[siIdx]) continue;
      const si = side === 1 ? 0 : 1;
      const top = f.z + CURB_HEIGHT - 0.25;
      kitAt(f, edge + side * 1.35, top * 0.35, p);
      const prev = lastPos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.4) continue;
      lastPos[si] = p.clone();

      // Stepped basalt buttress hugging the lower base of the crimson-beveled steel fortress wall
      const colH = top * (0.52 + rng() * 0.16);
      dummy.position.set(p.x, colH * 0.5, p.z);
      dummy.rotation.set((rng() - 0.5) * 0.08, rng() * Math.PI, (rng() - 0.5) * 0.08);
      dummy.scale.set(1.15 + rng() * 0.45, colH, 1.15 + rng() * 0.45);
      dummy.updateMatrix();
      basaltMats.push(dummy.matrix.clone());
    }
  }

  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x1a1414, map: wallPbr.map, normalMap: wallPbr.normalMap,
    roughness: 0.88, metalness: 0.24, flatShading: true,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.32, metalness: 0.78,
  });

  kitAddInstanced(g, new THREE.CylinderGeometry(0.95, 1.15, 1.0, 6), basaltMat, basaltMats);
  kitAddInstanced(g, createInfernoCurvedHornGeo(), toothMat, toothMats);

  g.add(kitBuildStartLine(track, CURB_WIDTH));
  return g;
}
