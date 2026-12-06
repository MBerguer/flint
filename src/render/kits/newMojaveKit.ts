// src/render/kits/newMojaveKit.ts - Dedicated 1:1 New Mojave desert canyon track kit (stratified sandstone cliffs, rusty canyon rails)

import * as THREE from 'three';
import { type TrackGeometry } from '../../sim/track';
import { createPlanetRoadPbr, heightToNormal, mkCanvas, mulberry32, toPbrTex, type PlanetPbrSet } from '../planetPbr';
import { kitAddInstanced, kitAt, kitBuildSpineMeshes, kitBuildStartLine, kitFrameOf } from './kitHelpers';
import { createMojaveArmoredClampGeo } from './railMeshes';

const CURB_WIDTH = 0.6;
const CURB_HEIGHT = 0.55;

let cachedStrataPbr: PlanetPbrSet | null = null;

/** Stratified sandstone canyon wall PBR (horizontal ochre, terracotta & burnt-orange sedimentary bands). */
function createSandstoneStrataPbr(): PlanetPbrSet {
  if (cachedStrataPbr) return cachedStrataPbr;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 512;
  const s = size / 256;
  const rng = mulberry32(0x40a7e1);
  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  ag.fillStyle = '#9c4c1f'; ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#808080'; hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#e0e0e0'; rg.fillRect(0, 0, size, size);
  mg.fillStyle = '#0e0e0e'; mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#eaeaea'; aog.fillRect(0, 0, size, size);

  const bands = ['#b85d24', '#853816', '#c97636', '#722e12', '#a8501c', '#d48a46'];
  let y = 0;
  while (y < size) {
    const bh = Math.round((12 + rng() * 24) * s);
    ag.fillStyle = bands[Math.floor(rng() * bands.length)]!;
    ag.fillRect(0, y, size, bh);
    // Sedimentary ledge shadow & height step
    ag.fillStyle = 'rgba(42, 16, 6, 0.42)';
    ag.fillRect(0, y + bh - 3 * s, size, 3 * s);
    hg.fillStyle = rng() > 0.5 ? '#b4b4b4' : '#646464';
    hg.fillRect(0, y, size, bh - 3 * s);
    hg.fillStyle = '#282828';
    hg.fillRect(0, y + bh - 3 * s, size, 3 * s);
    aog.fillStyle = '#5a5a5a';
    aog.fillRect(0, y + bh - 4 * s, size, 4 * s);
    y += bh;
  }

  for (let i = 0; i < 240; i++) {
    const x = rng() * size, py = rng() * size, w = (4 + rng() * 18) * s, h = (2 + rng() * 5) * s;
    ag.fillStyle = rng() > 0.5 ? 'rgba(220, 145, 78, 0.16)' : 'rgba(48, 18, 8, 0.2)';
    ag.fillRect(x, py, w, h);
  }

  cachedStrataPbr = {
    map: toPbrTex(albC, 1, 1, true),
    normalMap: toPbrTex(heightToNormal(hgtC, 2.8), 1, 1, false),
    roughnessMap: toPbrTex(rghC, 1, 1, false),
    metalnessMap: toPbrTex(metC, 1, 1, false),
    aoMap: toPbrTex(aoC, 1, 1, false),
  };
  return cachedStrataPbr;
}

export function buildNewMojaveTrackKit(track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';

  const roadPbr = createPlanetRoadPbr('newMojave');
  const strataPbr = createSandstoneStrataPbr();

  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPbr.map, normalMap: roadPbr.normalMap, normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: roadPbr.roughnessMap, metalnessMap: roadPbr.metalnessMap, aoMap: roadPbr.aoMap,
    roughness: 0.94, metalness: 0.18, envMapIntensity: 0.85,
  });
  const curbMat = new THREE.MeshStandardMaterial({
    color: 0x2b3a12, roughness: 0.72, metalness: 0.35, side: THREE.DoubleSide,
  });
  const wallMat = new THREE.MeshStandardMaterial({
    map: strataPbr.map, normalMap: strataPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4),
    roughnessMap: strataPbr.roughnessMap, aoMap: strataPbr.aoMap,
    roughness: 0.94, metalness: 0.06, side: THREE.DoubleSide,
  });

  const spine = kitBuildSpineMeshes(track, CURB_WIDTH, CURB_HEIGHT, 6, 6, roadMat, curbMat, wallMat);
  g.add(spine.road, spine.curb, spine.wall);

  // Stratified sandstone canyon cliff ledges, rustic iron rail posts, and base boulders (ZERO cylinders, ZERO lights, ZERO chrome spikes!)
  const rng = mulberry32(0x70a7e9);
  const cliffMats: THREE.Matrix4[] = [];
  const ledgeMats: THREE.Matrix4[] = [];
  const postMats: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const lastPos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];

  let nextS = 0;
  for (const s of track.samples) {
    if (s.s < nextS || s.gap || s.z > 2.5) continue;
    nextS = s.s + 3.2;
    const f = kitFrameOf(s);
    for (const side of [1, -1]) {
      const si = side === 1 ? 0 : 1;
      const edge = side * (f.s.width / 2);
      const top = f.z + CURB_HEIGHT - 0.2;
      kitAt(f, edge + side * 1.15, top * 0.44, p);
      const prev = lastPos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.4) continue;
      lastPos[si] = p.clone();

      // Stratified canyon rock buttress hugging the cliff wall
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, f.s.heading + (rng() - 0.5) * 0.35, 0);
      dummy.scale.set(2.2 + rng() * 1.0, top * (0.44 + rng() * 0.05), 1.6 + rng() * 0.7);
      dummy.updateMatrix();
      cliffMats.push(dummy.matrix.clone());

      // Stepped lower sandstone rock ledge at the canyon floor
      kitAt(f, edge + side * (2.3 + rng() * 0.9), 1.6 + rng() * 1.2, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(2.4 + rng() * 1.1, 1.7 + rng() * 1.0, 1.9 + rng() * 0.8);
      dummy.updateMatrix();
      ledgeMats.push(dummy.matrix.clone());

      // SNES New Mojave lime-yellow/olive beveled "U" pincer armor clamps (zoom_snes_mojave.png!)
      kitAt(f, edge - side * (CURB_WIDTH * 0.32), f.z + CURB_HEIGHT + 0.14, p);
      dummy.position.set(p.x, p.y, p.z);
      // Point the inward-facing pincer teeth toward the track centerline
      dummy.rotation.set(0, side === 1 ? f.s.heading : f.s.heading + Math.PI, 0);
      dummy.scale.set(1.05, 1.0, 1.05);
      dummy.updateMatrix();
      postMats.push(dummy.matrix.clone());
    }
  }

  const cliffMat = new THREE.MeshStandardMaterial({
    map: strataPbr.map, normalMap: strataPbr.normalMap, roughness: 0.94, metalness: 0.05, flatShading: true,
  });
  const ledgeMat = new THREE.MeshStandardMaterial({
    color: 0xb85e24, normalMap: strataPbr.normalMap, roughness: 0.95, metalness: 0.04, flatShading: true,
  });
  const limeClampMat = new THREE.MeshStandardMaterial({
    vertexColors: true, roughness: 0.36, metalness: 0.55,
  });

  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.1, 0), cliffMat, cliffMats);
  kitAddInstanced(g, new THREE.DodecahedronGeometry(1.0, 0), ledgeMat, ledgeMats);
  kitAddInstanced(g, createMojaveArmoredClampGeo(), limeClampMat, postMats);

  g.add(kitBuildStartLine(track, CURB_WIDTH));
  return g;
}
