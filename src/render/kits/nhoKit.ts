// src/render/kits/nhoKit.ts - Dedicated 1:1 SNES N.H.O. glacial track architecture (beveled ice slabs, faceted ice cliffs, sculpted snowbanks)

import * as THREE from 'three';
import { PLATEAU_BASE } from '../../data/tuning';
import { type TrackGeometry, type TrackSample } from '../../sim/track';
import { toThree } from '../coords';
import { heightToNormal, mkCanvas, mulberry32, toPbrTex, type PlanetPbrSet } from '../planetPbr';
import { createNhoIceArchGeo } from './railMeshes';
import { kitComputeFlatCrossingMask, kitComputeOverpassMask, kitIsSideInFlatCrossing, kitPushGapEndCap } from './kitHelpers';

const CURB_WIDTH = 0.52;
// Hide the flat rectangular curb under the sculpted scalloped ice arches (zoom_snes_nho.png!)
const CURB_HEIGHT = 0.08;
const ROAD_LIFT = 0.02;

interface Frame {
  s: TrackSample;
  nx: number;
  ny: number;
  z: number;
}

const frameOf = (s: TrackSample): Frame => ({
  s,
  nx: -Math.sin(s.heading),
  ny: Math.cos(s.heading),
  z: PLATEAU_BASE + s.z + ROAD_LIFT,
});

const at = (f: Frame, d: number, z: number, out = new THREE.Vector3()) =>
  toThree(f.s.pos.x + f.nx * d, f.s.pos.y + f.ny * d, z, out);

function quad(out: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): void {
  out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
}

function makeMesh(positions: number[], uvs: number[], mat: THREE.Material, receiveShadow: boolean): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false;
  m.receiveShadow = receiveShadow;
  return m;
}

let cachedRoadPbr: PlanetPbrSet | null = null;
let cachedSnowPbr: PlanetPbrSet | null = null;

/** 1:1 race_nho.png: rectangular beveled glacial blue ice slabs with bright cyan highlights, dark grooves, & glossy SSR. */
export function createNhoIceSlabRoadPbr(): PlanetPbrSet {
  if (cachedRoadPbr) return cachedRoadPbr;
  const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
  const s = size / 512;
  const rng = mulberry32(0x1ce001);
  const [albC, ag] = mkCanvas(size);
  const [hgtC, hg] = mkCanvas(size);
  const [rghC, rg] = mkCanvas(size);
  const [metC, mg] = mkCanvas(size);
  const [aoC, aog] = mkCanvas(size);

  ag.fillStyle = '#0d56b8'; ag.fillRect(0, 0, size, size);
  hg.fillStyle = '#a8a8a8'; hg.fillRect(0, 0, size, size);
  rg.fillStyle = '#202020'; rg.fillRect(0, 0, size, size); // glossy ice for crisp SSR
  mg.fillStyle = '#525252'; mg.fillRect(0, 0, size, size);
  aog.fillStyle = '#f2f2f2'; aog.fillRect(0, 0, size, size);

  // Rectangular staggered beveled ice slabs (4 cols x 4 rows per tile)
  const cols = 4, rows = 4;
  const bw = size / cols, bh = size / rows;
  const groove = 6 * s;
  const bevel = 10 * s;

  for (let r = 0; r < rows; r++) {
    const xOff = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const x = c * bw + xOff;
      const y = r * bh;
      // Deep electric-blue SNES Nho ice tiles with glowing bright cyan double-line seams (zoom_snes_nho.png!)
      const grad = ag.createLinearGradient(x, y, x + bw, y + bh);
      grad.addColorStop(0, '#1058d8');
      grad.addColorStop(0.5, '#0b44b4');
      grad.addColorStop(1, '#08328c');
      ag.fillStyle = grad;
      ag.fillRect(x + groove, y + groove, bw - groove * 2, bh - groove * 2);

      // Luminous double-line cyan grid borders (no heavy black bathroom-tile grout!)
      ag.strokeStyle = 'rgba(86, 212, 255, 0.85)';
      ag.lineWidth = 3.2 * s;
      ag.strokeRect(x + groove * 0.5, y + groove * 0.5, bw - groove, bh - groove);
      ag.strokeStyle = 'rgba(56, 189, 248, 0.65)';
      ag.lineWidth = 2.2 * s;
      ag.strokeRect(x + groove + 7 * s, y + groove + 7 * s, bw - groove * 2 - 14 * s, bh - groove * 2 - 14 * s);
      // Bright white corner specular glints
      ag.fillStyle = 'rgba(240, 252, 255, 0.88)';
      ag.fillRect(x + groove * 0.5 - 2 * s, y + groove * 0.5 - 2 * s, 7 * s, 7 * s);

      // Height + AO for subtle crisp specular ice bevels
      hg.fillStyle = '#c8c8c8';
      hg.fillRect(x + groove + bevel * 0.4, y + groove + bevel * 0.4, bw - groove * 2 - bevel * 0.8, bh - groove * 2 - bevel * 0.8);
      hg.strokeStyle = '#606060'; hg.lineWidth = groove * 0.9;
      hg.strokeRect(x + groove * 0.5, y + groove * 0.5, bw - groove, bh - groove);
    }
  }

  // Subtle internal frost veins & micro-scratches inside the ice slabs
  for (let i = 0; i < 36; i++) {
    let x = rng() * size, y = rng() * size;
    ag.strokeStyle = 'rgba(186, 236, 255, 0.28)'; ag.lineWidth = 1.2 * s;
    ag.beginPath(); ag.moveTo(x, y);
    for (let k = 0; k < 3; k++) {
      x += (rng() - 0.5) * 48 * s; y += (rng() - 0.5) * 48 * s;
      ag.lineTo(x, y);
    }
    ag.stroke();
  }

  cachedRoadPbr = {
    map: toPbrTex(albC, 1, 1, true),
    normalMap: toPbrTex(heightToNormal(hgtC, 2.6), 1, 1, false),
    roughnessMap: toPbrTex(rghC, 1, 1, false),
    metalnessMap: toPbrTex(metC, 1, 1, false),
    aoMap: toPbrTex(aoC, 1, 1, false),
  };
  return cachedRoadPbr;
}

/** 1:1 race_nho.png: soft billowy white snowdrifts with pale-blue curved shadows (zero grid). */
export function createNhoSnowGroundMaterial(): THREE.MeshStandardMaterial {
  if (!cachedSnowPbr) {
    const size = typeof navigator !== 'undefined' && navigator.webdriver ? 256 : 1024;
    const s = size / 256;
    const rng = mulberry32(0x500077);
    const [albC, ag] = mkCanvas(size);
    const [hgtC, hg] = mkCanvas(size);
    const [rghC, rg] = mkCanvas(size);
    const [metC, mg] = mkCanvas(size);
    const [aoC, aog] = mkCanvas(size);

    ag.fillStyle = '#ddebf7'; ag.fillRect(0, 0, size, size);
    hg.fillStyle = '#808080'; hg.fillRect(0, 0, size, size);
    rg.fillStyle = '#d4d4d4'; rg.fillRect(0, 0, size, size);
    mg.fillStyle = '#0a0a0a'; mg.fillRect(0, 0, size, size);
    aog.fillStyle = '#f2f2f2'; aog.fillRect(0, 0, size, size);

    // Billowy sculpted snowdrifts with pale-blue trough shadows (matching race_nho.png!)
    for (let i = 0; i < 65; i++) {
      const cx = rng() * size, cy = rng() * size;
      const rx = (18 + rng() * 34) * s, ry = (10 + rng() * 20) * s;
      const sh = ag.createRadialGradient(cx + 3 * s, cy + 4 * s, 2, cx, cy, rx);
      sh.addColorStop(0, 'rgba(130, 174, 218, 0.36)');
      sh.addColorStop(1, 'rgba(130, 174, 218, 0)');
      ag.fillStyle = sh; ag.beginPath(); ag.ellipse(cx + 3 * s, cy + 4 * s, rx, ry, 0.2, 0, Math.PI * 2); ag.fill();

      const hi = ag.createRadialGradient(cx - 2 * s, cy - 3 * s, 2, cx, cy, rx * 0.85);
      hi.addColorStop(0, 'rgba(252, 254, 255, 0.72)');
      hi.addColorStop(1, 'rgba(252, 254, 255, 0)');
      ag.fillStyle = hi; ag.beginPath(); ag.ellipse(cx - 2 * s, cy - 3 * s, rx * 0.85, ry * 0.85, 0.2, 0, Math.PI * 2); ag.fill();

      hg.fillStyle = 'rgba(210,210,210,0.34)';
      hg.beginPath(); hg.ellipse(cx, cy, rx * 0.8, ry * 0.8, 0.2, 0, Math.PI * 2); hg.fill();
    }

    const rep = 32;
    cachedSnowPbr = {
      map: toPbrTex(albC, rep, rep, true),
      normalMap: toPbrTex(heightToNormal(hgtC, 1.8), rep, rep, false),
      roughnessMap: toPbrTex(rghC, rep, rep, false),
      metalnessMap: toPbrTex(metC, rep, rep, false),
      aoMap: toPbrTex(aoC, rep, rep, false),
    };
  }
  return new THREE.MeshStandardMaterial({
    map: cachedSnowPbr.map, normalMap: cachedSnowPbr.normalMap, normalScale: new THREE.Vector2(0.85, 0.85),
    roughnessMap: cachedSnowPbr.roughnessMap, aoMap: cachedSnowPbr.aoMap, roughness: 0.9, metalness: 0.04,
  });
}

function buildCheckerStartLine(track: TrackGeometry): THREE.Mesh {
  const f = frameOf(track.samples[0]!);
  const width = f.s.width - CURB_WIDTH * 2;
  const c = document.createElement('canvas');
  c.width = 64; c.height = 64;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#f2f6fa' : '#0b1424';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter; tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(2, width);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, width),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.28, envMapIntensity: 0.3 }),
  );
  m.rotation.order = 'YXZ';
  m.rotation.y = f.s.heading;
  m.rotation.x = -Math.PI / 2;
  m.position.copy(toThree(f.s.pos.x, f.s.pos.y, f.z + 0.02));
  m.receiveShadow = true;
  m.name = 'start-line';
  return m;
}

/** Builds the complete N.H.O. glacial track kit: beveled ice slab road, smooth ice curb, irregular faceted ice cliffs & snowbanks. */
export function buildNhoTrackKit(track: TrackGeometry): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';

  const roadPos: number[] = [];
  const roadUv: number[] = [];
  const curbPos: number[] = [];
  const curbUv: number[] = [];
  const wallPos: number[] = [];
  const wallUv: number[] = [];
  const v = Array.from({ length: 4 }, () => new THREE.Vector3());
  const pushUvQuad = (out: number[], u0: number, u1: number, v0: number, v1: number) => {
    out.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
  };

  const n = track.samples.length;
  const overpassMask = kitComputeOverpassMask(track);
  const flatMask = kitComputeFlatCrossingMask(track);
  for (let i = 0; i < n; i++) {
    const nextI = (i + 1) % n;
    const sa = track.samples[i]!;
    const sb = track.samples[nextI]!;
    if (sa.gap || sb.gap) {
      if (!sa.gap && sb.gap) {
        kitPushGapEndCap(frameOf(sa), true, CURB_WIDTH, CURB_HEIGHT, 6, Boolean(overpassMask[i]), curbPos, curbUv, wallPos, wallUv);
      } else if (sa.gap && !sb.gap) {
        kitPushGapEndCap(frameOf(sb), false, CURB_WIDTH, CURB_HEIGHT, 6, Boolean(overpassMask[nextI]), curbPos, curbUv, wallPos, wallUv);
      }
      continue;
    }
    const a = frameOf(sa);
    const b = frameOf(sb);
    const liftA = (flatMask[i]! & 4) ? 0.015 : 0;
    const liftB = (flatMask[nextI]! & 4) ? 0.015 : 0;
    const lA = a.s.width / 2 - ((flatMask[i]! & 1) ? 0 : CURB_WIDTH);
    const rA = a.s.width / 2 - ((flatMask[i]! & 2) ? 0 : CURB_WIDTH);
    const lB = b.s.width / 2 - ((flatMask[nextI]! & 1) ? 0 : CURB_WIDTH);
    const rB = b.s.width / 2 - ((flatMask[nextI]! & 2) ? 0 : CURB_WIDTH);
    at(a, lA, a.z + liftA, v[0]); at(a, -rA, a.z + liftA, v[1]);
    at(b, -rB, b.z + liftB, v[2]); at(b, lB, b.z + liftB, v[3]);
    quad(roadPos, v[0]!, v[1]!, v[2]!, v[3]!);
    for (const pt of [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!]) roadUv.push(pt.x / 10, -pt.z / 10);

    // Low beveled glacial ice edge + deep blue faceted ice cliff backing
    const u0 = a.s.s / 6, u1 = b.s.s / 6;
    const isOverpass = Boolean(overpassMask[i] && overpassMask[nextI]);
    for (const side of [1, -1]) {
      if (kitIsSideInFlatCrossing(flatMask, i, side) || kitIsSideInFlatCrossing(flatMask, nextI, side)) continue;
      const outA = side * (a.s.width / 2), inA = side * (a.s.width / 2 - CURB_WIDTH);
      const outB = side * (b.s.width / 2), inB = side * (b.s.width / 2 - CURB_WIDTH);
      quad(curbPos, at(a, inA, a.z + CURB_HEIGHT, v[0]), at(a, outA, a.z + CURB_HEIGHT, v[1]),
        at(b, outB, b.z + CURB_HEIGHT, v[2]), at(b, inB, b.z + CURB_HEIGHT, v[3]));
      pushUvQuad(curbUv, u0, u1, 0, 0.5);
      quad(curbPos, at(a, inA, a.z, v[0]), at(a, inA, a.z + CURB_HEIGHT, v[1]),
        at(b, inB, b.z + CURB_HEIGHT, v[2]), at(b, inB, b.z, v[3]));
      pushUvQuad(curbUv, u0, u1, 0.5, 1);

      const botA = isOverpass ? a.z - 2.0 : 0;
      const botB = isOverpass ? b.z - 2.0 : 0;
      quad(wallPos, at(a, outA, a.z + CURB_HEIGHT, v[0]), at(a, outA, botA, v[1]),
        at(b, outB, botB, v[2]), at(b, outB, b.z + CURB_HEIGHT, v[3]));
      pushUvQuad(wallUv, u0, u1, 0, (a.z + CURB_HEIGHT - botA) / 6);
    }
  }

  const roadPbr = createNhoIceSlabRoadPbr();
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadPbr.map, normalMap: roadPbr.normalMap, normalScale: new THREE.Vector2(1.15, 1.15),
    roughnessMap: roadPbr.roughnessMap, metalnessMap: roadPbr.metalnessMap, aoMap: roadPbr.aoMap,
    roughness: 0.65, metalness: 0.28, envMapIntensity: 1.5,
  });
  const roadMesh = makeMesh(roadPos, roadUv, roadMat, true);
  roadMesh.name = 'road';
  g.add(roadMesh);

  const curbMat = new THREE.MeshPhysicalMaterial({
    color: 0x3898f0, roughness: 0.14, metalness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.08, side: THREE.DoubleSide,
  });
  // Dark charcoal-slate cliff wall under the bright blue scalloped ice rim (1:1 nho-5 VGMaps contrast!)
  const wallMat = new THREE.MeshStandardMaterial({
    color: 0x121d2e, normalMap: roadPbr.normalMap, roughness: 0.45, metalness: 0.25, side: THREE.DoubleSide,
  });
  g.add(makeMesh(curbPos, curbUv, curbMat, false));
  g.add(makeMesh(wallPos, wallUv, wallMat, false));

  // Irregular faceted blue glacial ice cliff blocks + sculpted white snowbanks (ZERO cylinders, ZERO lights, ZERO spikes!)
  const rng = mulberry32(0x901ce0);
  const iceMatrices: THREE.Matrix4[] = [];
  const archMatrices: THREE.Matrix4[] = [];
  const crystalMatrices: THREE.Matrix4[] = [];
  const snowMatrices: THREE.Matrix4[] = [];
  const dummy = new THREE.Object3D();
  const p = new THREE.Vector3();
  const lastIcePos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];

  let nextS = 0;
  for (let siIdx = 0; siIdx < track.samples.length; siIdx++) {
    const s = track.samples[siIdx]!;
    if (s.s < nextS || s.gap) continue;
    nextS = s.s + 2.3;
    const f = frameOf(s);
    for (const side of [1, -1]) {
      if (kitIsSideInFlatCrossing(flatMask, siIdx, side)) continue;
      const edge = side * (f.s.width / 2);
      // SNES Nho scalloped ice arch cornice with hanging curved icicle fangs (zoom_snes_nho.png!)
      at(f, edge + side * 0.12, f.z + CURB_HEIGHT - 0.12, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, side === -1 ? f.s.heading : f.s.heading + Math.PI, 0);
      dummy.scale.set(1.0, 1.0, 1.0);
      dummy.updateMatrix();
      archMatrices.push(dummy.matrix.clone());

      if (overpassMask[siIdx]) continue;
      const si = side === 1 ? 0 : 1;
      const top = f.z + CURB_HEIGHT - 0.1;
      at(f, edge + side * 1.1, top * 0.22, p);
      const prev = lastIcePos[si];
      if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.2) continue;
      lastIcePos[si] = p.clone();

      // T3: Faceted blue glacial crystal skirt hugging the LOWER cliff foot so the dark charcoal wall shines above (1:1 SNES Nho!)
      at(f, edge + side * 1.35, top * 0.2, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set((rng() - 0.5) * 0.22, rng() * Math.PI * 2, (rng() - 0.5) * 0.22);
      dummy.scale.set(1.45 + rng() * 0.65, top * (0.22 + rng() * 0.06), 1.4 + rng() * 0.6);
      dummy.updateMatrix();
      iceMatrices.push(dummy.matrix.clone());

      // Organic ice shards tucked down at the lower cliff foot (never poking through the scalloped ice-arch cornice!)
      if (rng() > 0.58) {
        at(f, edge + side * (2.1 + rng() * 0.75), top * 0.22 + rng() * 0.45, p);
        dummy.position.set(p.x, p.y, p.z);
        dummy.rotation.set((rng() - 0.5) * 0.35, rng() * Math.PI * 2, (rng() - 0.5) * 0.35);
        dummy.scale.set(0.5 + rng() * 0.38, 0.7 + rng() * 0.65, 0.5 + rng() * 0.38);
        dummy.updateMatrix();
        crystalMatrices.push(dummy.matrix.clone());
      }

      // Sculpted puffy white snowbank mound hugging the base & outer edge of the ice cliff
      at(f, edge + side * (2.6 + rng() * 1.1), 1.0 + rng() * 0.8, p);
      dummy.position.set(p.x, p.y, p.z);
      dummy.rotation.set(0, rng() * Math.PI * 2, 0);
      dummy.scale.set(2.4 + rng() * 1.3, 1.4 + rng() * 0.9, 2.2 + rng() * 1.2);
      dummy.updateMatrix();
      snowMatrices.push(dummy.matrix.clone());
    }
  }

  const iceBlockMat = new THREE.MeshPhysicalMaterial({
    color: 0x1b74dc, roughness: 0.14, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.08, flatShading: true,
  });
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc, emissive: 0x0c4a6e, emissiveIntensity: 0.25,
    roughness: 0.08, metalness: 0.15, clearcoat: 1.0, flatShading: true,
  });
  const snowBankMat = new THREE.MeshStandardMaterial({ color: 0xeaf4fc, roughness: 0.88, metalness: 0.03 });

  const addInst = (geo: THREE.BufferGeometry, mat: THREE.Material, mats: THREE.Matrix4[]) => {
    if (mats.length === 0) return;
    const im = new THREE.InstancedMesh(geo, mat, mats.length);
    mats.forEach((m, i) => im.setMatrixAt(i, m));
    im.instanceMatrix.needsUpdate = true;
    g.add(im);
  };

  const archMat = new THREE.MeshPhysicalMaterial({
    vertexColors: true, emissive: 0x0b3b9c, emissiveIntensity: 0.38, roughness: 0.12, metalness: 0.18, clearcoat: 1.0,
  });

  addInst(new THREE.DodecahedronGeometry(1.15, 0), iceBlockMat, iceMatrices);
  addInst(createNhoIceArchGeo(), archMat, archMatrices);
  addInst(new THREE.CylinderGeometry(0.18, 0.82, 2.2, 6), crystalMat, crystalMatrices);
  addInst(new THREE.SphereGeometry(1.0, 10, 7), snowBankMat, snowMatrices);

  g.add(buildCheckerStartLine(track));
  return g;
}
