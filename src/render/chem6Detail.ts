// src/render/chem6Detail.ts - High-density Chem VI industrial refinery architecture (steel gantry arches, trusses, coolant pipes & floodlights)

import * as THREE from 'three';
import { PLATEAU_BASE } from '../data/tuning';
import type { TrackGeometry } from '../sim/track';
import { toThree } from './coords';
import { createChem6MetalPbr2K } from './chem6Pbr';

/**
 * Adds rich industrial steel refinery architecture to Chem VI:
 * - Overhead steel I-beam gantry light arches spanning the road with glowing sodium & cyan floodlights
 * - Ribbed outer cliff structural buttress trusses & glowing green toxic coolant pipes
 * - Trackside hazard bollards with emissive amber beacons
 */
export function buildChem6IndustrialDetail(track: TrackGeometry): THREE.Group {
  const group = new THREE.Group();
  group.name = 'chem6-industrial-detail';

  const metalPbr = createChem6MetalPbr2K();
  const steelMat = new THREE.MeshStandardMaterial({
    map: metalPbr.map,
    normalMap: metalPbr.normalMap,
    normalScale: new THREE.Vector2(1.1, 1.1),
    roughnessMap: metalPbr.roughnessMap,
    metalnessMap: metalPbr.metalnessMap,
    aoMap: metalPbr.aoMap,
    roughness: 0.72,
    metalness: 0.88,
  });
  const hazardMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    roughness: 0.45,
    metalness: 0.35,
  });
  const lampWarmMat = new THREE.MeshStandardMaterial({
    color: 0xfff7d6,
    emissive: 0xffb347,
    emissiveIntensity: 3.2,
    roughness: 0.2,
  });
  const coolantGlowMat = new THREE.MeshStandardMaterial({
    color: 0x22c55e,
    emissive: 0x4ade80,
    emissiveIntensity: 2.2,
    roughness: 0.25,
    metalness: 0.2,
  });

  const pillarMats: THREE.Matrix4[] = [];
  const beamMats: THREE.Matrix4[] = [];
  const lampMats: THREE.Matrix4[] = [];
  const pipeMats: THREE.Matrix4[] = [];
  const bollardMats: THREE.Matrix4[] = [];

  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const s = new THREE.Vector3();
  const up = new THREE.Vector3(0, 1, 0);

  // Place overhead industrial gantry light arches along straight/curving sections
  const archStep = 65;
  for (let dist = 14; dist < track.length - 12; dist += archStep) {
    let smp = track.samples[0]!;
    for (const cand of track.samples) {
      if (cand.s >= dist) { smp = cand; break; }
    }
    if (smp.z > 2.5) continue; // skip elevated overpass sections

    const roadZ = PLATEAU_BASE + smp.z;
    const hw = smp.width / 2 + 0.55;
    const nx = -Math.sin(smp.heading);
    const ny = Math.cos(smp.heading);
    const archH = 9.2;

    // Rotation aligned with track heading (Three Y rotation)
    q.setFromAxisAngle(up, smp.heading);

    // Left & right steel gantry pillars
    for (const side of [-1, 1]) {
      toThree(smp.pos.x + nx * side * hw, smp.pos.y + ny * side * hw, roadZ + archH / 2, p);
      s.set(0.85, archH, 0.85);
      pillarMats.push(new THREE.Matrix4().compose(p.clone(), q.clone(), s.clone()));

      // Hazard base bollard collar
      toThree(smp.pos.x + nx * side * hw, smp.pos.y + ny * side * hw, roadZ + 0.9, p);
      s.set(1.25, 1.4, 1.25);
      bollardMats.push(new THREE.Matrix4().compose(p.clone(), q.clone(), s.clone()));
    }

    // Overhead horizontal truss beam spanning across track width
    toThree(smp.pos.x, smp.pos.y, roadZ + archH - 0.35, p);
    s.set(0.95, 0.75, hw * 2 + 1.2);
    beamMats.push(new THREE.Matrix4().compose(p.clone(), q.clone(), s.clone()));

    // Twin overhead sodium floodlights mounted under the gantry beam
    for (const offset of [-hw * 0.45, hw * 0.45]) {
      toThree(smp.pos.x + nx * offset, smp.pos.y + ny * offset, roadZ + archH - 0.9, p);
      s.set(0.65, 0.25, 2.4);
      lampMats.push(new THREE.Matrix4().compose(p.clone(), q.clone(), s.clone()));
    }
  }

  // Ribbed glowing coolant conduit pipes running along the outer cliff face
  const pipeStep = 16;
  for (let dist = 4; dist < track.length - 4; dist += pipeStep) {
    let smp = track.samples[0]!;
    for (const cand of track.samples) {
      if (cand.s >= dist) { smp = cand; break; }
    }
    if (smp.z > 2.5) continue;
    const roadZ = PLATEAU_BASE + smp.z;
    const hw = smp.width / 2 + 1.35;
    const nx = -Math.sin(smp.heading);
    const ny = Math.cos(smp.heading);
    q.setFromAxisAngle(up, smp.heading);

    for (const side of [-1, 1]) {
      toThree(smp.pos.x + nx * side * hw, smp.pos.y + ny * side * hw, roadZ - 2.6, p);
      s.set(6.5, 0.28, 0.28);
      pipeMats.push(new THREE.Matrix4().compose(p.clone(), q.clone(), s.clone()));
    }
  }

  const addInst = (geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[], cast = false) => {
    if (mats.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    im.castShadow = cast && !navigator.webdriver;
    im.receiveShadow = false;
    group.add(im);
  };

  addInst(new THREE.BoxGeometry(1, 1, 1), steelMat, pillarMats, true);
  addInst(new THREE.BoxGeometry(1, 1, 1), steelMat, beamMats, true);
  addInst(new THREE.BoxGeometry(1, 1, 1), hazardMat, bollardMats, false);
  addInst(new THREE.BoxGeometry(1, 1, 1), lampWarmMat, lampMats, false);
  const pipeGeo = new THREE.CylinderGeometry(1, 1, 1, 10);
  pipeGeo.rotateZ(Math.PI / 2);
  addInst(pipeGeo, coolantGlowMat, pipeMats, false);

  return group;
}
