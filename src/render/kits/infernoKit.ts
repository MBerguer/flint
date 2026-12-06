// src/render/kits/infernoKit.ts - Dedicated 1:1 Inferno volcanic track kit (fractured basalt cliffs, magma fissures, jagged ember rims)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, mulberry32 } from '../planetPbr';
import { createPlanetWallPbr } from '../planetSurfacePbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitFrameOf } from './kitHelpers';
import { createInfernoCurvedHornGeo } from './railMeshes';

const CURB_WIDTH = 0.6;
const CURB_HEIGHT = 0.55;

export function buildInfernoTrackKit(track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';

  const roadPbr = createPlanetRoadPbr('inferno');
  const wallPbr = createPlanetWallPbr('inferno');

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPbr.map, normalMap: roadPbr.normalMap, normalScale: new THREE.Vector2(1.3, 1.3),
    roughnessMap: roadPbr.roughnessMap, metalnessMap: roadPbr.metalnessMap, aoMap: roadPbr.aoMap,
    ...(roadPbr.emissiveMap ? { emissive: 0xffffff, emissiveMap: roadPbr.emissiveMap, emissiveIntensity: 1.7 } : {}),
    roughness: 0.88, metalness: 0.42, envMapIntensity: 1.0,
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

  // Fractured hexagonal volcanic basalt columns, vertical glowing magma cracks & jagged obsidian rim teeth (ZERO tin cylinders/lights!)
  const rng = mulberry32(0x14fe20);
  const basaltMats: THREE.Matrix4[] = [];
  const magmaCrackMats: THREE.Matrix4[] = [];
  const toothMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const lastPos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];

  let nextS = 0;
  let idx = 0;
  for (const s of track.samples) {
    if (s.s < nextS || s.gap) continue;
    nextS = s.s + 2.6;
    idx++;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      const edge = side * (f.s.width / 2);

      // SNES Inferno curved forged-iron demonic claws/horns with blood-red lava under-glow & silver tips (zoom_snes_inferno.png!)
      kitAt(f, edge - side * (CURB_WIDTH * 0.35), f.z + CURB_HEIGHT + 0.12, p);
      dummy.position.set(p.x, p.y, p.z);
      // Curve horn slightly inward over the dark curb edge
      dummy.rotation.set(0, side === 1 ? f.s.heading : f.s.heading + Math.PI, 0);
      dummy.scale.set(1.0, 1.0, 1.0);
      dummy.updateMatrix();
      toothMats.push(dummy.matrix.clone());

      if (s.z > 2.5) continue;
      const si = side === 1 ? 0 : 1;
      const top = f.z + CURB_HEIGHT - 0.25;
      kitAt(f, edge + side * 1.05, top * 0.45, p);
      const prev = lastPos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.2) continue;
      lastPos[si] = p.clone();

      // Irregular stepped hexagonal basalt cliff column (never cylindrical)
      const colH = top * (0.78 + rng() * 0.2);
      dummy.position.set(p.x, colH * 0.5, p.z);
      dummy.rotation.set((rng() - 0.5) * 0.1, rng() * Math.PI, (rng() - 0.5) * 0.1);
      dummy.scale.set(1.25 + rng() * 0.55, colH, 1.25 + rng() * 0.55);
      dummy.updateMatrix();
      basaltMats.push(dummy.matrix.clone());

      // Vertical glowing molten lava fissure flowing down between basalt columns
      if (idx % 3 === 0) {
        kitAt(f, edge + side * 1.48, top * 0.48, p);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set(0, f.s.heading, (rng() - 0.5) * 0.14);
        dummy.scale.set(0.22, top * 0.85, 0.22);
        dummy.updateMatrix();
        magmaCrackMats.push(dummy.matrix.clone());
      }
    }
  }

  const basaltMat = new THREE.MeshStandardMaterial({
    color: 0x1a1414, map: wallPbr.map, normalMap: wallPbr.normalMap,
    roughness: 0.88, metalness: 0.24, flatShading: true,
  });
  const toothMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.32, metalness: 0.78,
  });
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xff5a00, emissive: 0xff3b00, emissiveIntensity: 2.6, roughness: 0.2,
  });

  kitAddInstanced(g, new THREE.CylinderGeometry(0.95, 1.15, 1.0, 6), basaltMat, basaltMats);
  kitAddInstanced(g, createInfernoCurvedHornGeo(), toothMat, toothMats);
  kitAddInstanced(g, new THREE.BoxGeometry(1, 1, 1), magmaMat, magmaCrackMats);

  g.add(kitBuildStartLine(track, CURB_WIDTH));
  return g;
}
