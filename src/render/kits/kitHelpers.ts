// src/render/kits/kitHelpers.ts - Shared pure geometry helpers for dedicated per-planet track kits

import * as THREE from 'three';
import { PLATEAU_BASE } from '../../data/tuning';
import { type TrackGeometry, type TrackSample } from '../../sim/track';
import { toThree } from '../coords';

export const KIT_ROAD_LIFT = 0.02;

export interface KitFrame {
  s: TrackSample;
  nx: number;
  ny: number;
  z: number;
}

export const kitFrameOf = (s: TrackSample): KitFrame => ({
  s,
  nx: -Math.sin(s.heading),
  ny: Math.cos(s.heading),
  z: PLATEAU_BASE + s.z + KIT_ROAD_LIFT,
});

export const kitAt = (f: KitFrame, d: number, z: number, out = new THREE.Vector3()): THREE.Vector3 =>
  toThree(f.s.pos.x + f.nx * d, f.s.pos.y + f.ny * d, z, out);

export function kitQuad(out: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): void {
  out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
}

export function kitUvQuad(out: number[], u0: number, u1: number, v0: number, v1: number): void {
  out.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
}

export function kitMesh(positions: number[], uvs: number[], mat: THREE.Material, receiveShadow: boolean): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, mat);
  m.castShadow = false;
  m.receiveShadow = receiveShadow;
  return m;
}

export function kitAddInstanced(
  parent: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  matrices: THREE.Matrix4[],
): void {
  if (matrices.length === 0) return;
  const im = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  im.castShadow = false;
  im.receiveShadow = false;
  parent.add(im);
}

export function kitBuildStartLine(track: TrackGeometry, curbWidth: number): THREE.Mesh {
  const f = kitFrameOf(track.samples[0]!);
  const width = f.s.width - curbWidth * 2;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const g = c.getContext('2d')!;
  for (let y = 0; y < 2; y++) {
    for (let x = 0; x < 2; x++) {
      g.fillStyle = (x + y) % 2 === 0 ? '#f2f2f2' : '#101010';
      g.fillRect(x * 32, y * 32, 32, 32);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.repeat.set(2, width);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(2, width),
    new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, envMapIntensity: 0.2 }),
  );
  m.rotation.order = 'YXZ';
  m.rotation.y = f.s.heading;
  m.rotation.x = -Math.PI / 2;
  m.position.copy(toThree(f.s.pos.x, f.s.pos.y, f.z + 0.02));
  m.receiveShadow = true;
  m.name = 'start-line';
  return m;
}

/**
 * Returns a per-sample mask (1 = true overpass bridge crossing over another road segment, 0 = solid ground/hill).
 * Prevents hills and mountain bumps (z > 2.5) from getting hollow windows underneath them!
 */
export function kitComputeOverpassMask(track: TrackGeometry): Uint8Array {
  const n = track.samples.length;
  const raw = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = track.samples[i]!;
    if (a.z <= 2.5 || a.gap) continue;
    for (let j = 0; j < n; j += 3) {
      const dIdx = Math.min(Math.abs(i - j), n - Math.abs(i - j));
      if (dIdx < 48) continue;
      const b = track.samples[j]!;
      if (b.z >= a.z - 2.0) continue;
      if (Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y) < 18) {
        raw[i] = 1;
        break;
      }
    }
  }
  // Dilate by ±6 samples for clean bridge clearance
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    if (!raw[i]) continue;
    for (let k = -6; k <= 6; k++) mask[(i + k + n) % n] = 1;
  }
  return mask;
}

/**
 * Returns a per-sample bitmask for SNES-authentic flat 4-way X-intersections:
 *  - bit 1: left side (+nx,+ny) opens into a crossing road arm (suppress left curb/wall/rail)
 *  - bit 2: right side (-nx,-ny) opens into a crossing road arm (suppress right curb/wall/rail)
 *  - bit 4: second pass through the crossing (i > j) -> micro-lift road by +0.015 to prevent Z-fighting
 */
export function kitComputeFlatCrossingMask(track: TrackGeometry): Uint8Array {
  const n = track.samples.length;
  const mask = new Uint8Array(n);
  for (let i = 0; i < n; i++) {
    const a = track.samples[i]!;
    if (a.gap) continue;
    const nx = -Math.sin(a.heading);
    const ny = Math.cos(a.heading);
    const hw = a.width / 2;
    const lx = a.pos.x + nx * hw, ly = a.pos.y + ny * hw;
    const rx = a.pos.x - nx * hw, ry = a.pos.y - ny * hw;
    let bits = 0;
    for (let j = 0; j < n; j += 2) {
      const dIdx = Math.min(Math.abs(i - j), n - Math.abs(i - j));
      if (dIdx < 40) continue;
      const b = track.samples[j]!;
      if (b.gap || b.cliffVoid || Math.abs(a.z - b.z) > 1.8) continue;
      const thr = b.width / 2 + 1.5;
      // If perpendicular road `b` arrives from a one-way cliffDrop, keep the cliff-facing curb of road `a` 100% unbroken!
      const isCliffSide = (px: number, py: number): boolean => {
        for (let k = -38; k <= -1; k++) {
          const prev = track.samples[(j + k + n) % n]!;
          if (prev.cliffDrop) {
            const toCliffX = prev.pos.x - a.pos.x;
            const toCliffY = prev.pos.y - a.pos.y;
            const toSideX = px - a.pos.x;
            const toSideY = py - a.pos.y;
            if (toCliffX * toSideX + toCliffY * toSideY > 0) return true;
            break;
          }
        }
        return false;
      };
      if (Math.hypot(lx - b.pos.x, ly - b.pos.y) < thr && !isCliffSide(lx, ly)) bits |= 1;
      if (Math.hypot(rx - b.pos.x, ry - b.pos.y) < thr && !isCliffSide(rx, ry)) bits |= 2;
      if (i > j && Math.hypot(a.pos.x - b.pos.x, a.pos.y - b.pos.y) < b.width / 2 + 2.5) bits |= 4;
      if (bits === 7) break;
    }
    if (track.altBranches) {
      for (const br of track.altBranches) {
        for (const endIdx of [0, br.length - 1]) {
          const ep = br[endIdx];
          if (!ep) continue;
          const thr = ep.width / 2 + 3.0;
          if (Math.hypot(lx - ep.pos.x, ly - ep.pos.y) < thr) bits |= 1;
          if (Math.hypot(rx - ep.pos.x, ry - ep.pos.y) < thr) bits |= 2;
        }
      }
    }
    mask[i] = bits;
  }
  return mask;
}

export function kitIsSideInFlatCrossing(flatMask: Uint8Array, idx: number, side: number): boolean {
  return Boolean(flatMask[idx]! & (side === 1 ? 1 : 2));
}

/**
 * Emits a solid transverse vertical cliff wall + curb end-caps at a jump gap edge (takeoff or landing),
 * preventing the player from seeing inside the hollow road box at gaps.
 */
export function kitPushGapEndCap(
  f: KitFrame,
  facingForward: boolean,
  curbWidth: number,
  curbHeight: number,
  wallUvScale: number,
  isOverpass: boolean,
  curbPos: number[],
  curbUv: number[],
  wallPos: number[],
  wallUv: number[],
): void {
  const hw = f.s.width / 2;
  const bot = isOverpass ? f.z - 2.0 : 0;
  const d0 = facingForward ? -hw : hw;
  const d1 = facingForward ? hw : -hw;
  const v0 = kitAt(f, d0, f.z);
  const v1 = kitAt(f, d0, bot);
  const v2 = kitAt(f, d1, bot);
  const v3 = kitAt(f, d1, f.z);
  kitQuad(wallPos, v0, v1, v2, v3);
  kitUvQuad(wallUv, 0, f.s.width / wallUvScale, 0, (f.z - bot) / wallUvScale);

  // Seal the two side curb ends flush with the gap lip
  for (const side of [1, -1]) {
    const aD = side * (hw - curbWidth);
    const bD = side * hw;
    const c0 = facingForward ? Math.min(aD, bD) : Math.max(aD, bD);
    const c1 = facingForward ? Math.max(aD, bD) : Math.min(aD, bD);
    kitQuad(
      curbPos,
      kitAt(f, c0, f.z + curbHeight),
      kitAt(f, c0, f.z),
      kitAt(f, c1, f.z),
      kitAt(f, c1, f.z + curbHeight),
    );
    kitUvQuad(curbUv, 0, curbWidth / wallUvScale, 0, 0.5);
  }
}

/** Builds road, curb, and cliff-backing meshes along the track spine using planet-specific dimensions & UV scales. */
export function kitBuildSpineMeshes(
  track: TrackGeometry,
  curbWidth: number,
  curbHeight: number,
  roadUvScale: number,
  wallUvScale: number,
  roadMat: THREE.Material,
  curbMat: THREE.Material,
  wallMat: THREE.Material,
): { road: THREE.Mesh; curb: THREE.Mesh; wall: THREE.Mesh } {
  const roadPos: number[] = [], roadUv: number[] = [];
  const curbPos: number[] = [], curbUv: number[] = [];
  const wallPos: number[] = [], wallUv: number[] = [];
  const v = Array.from({ length: 4 }, () => new THREE.Vector3());
  const n = track.samples.length;
  const overpassMask = kitComputeOverpassMask(track);
  const flatMask = kitComputeFlatCrossingMask(track);

  for (let i = 0; i < n; i++) {
    const nextI = (i + 1) % n;
    const sa = track.samples[i]!;
    const sb = track.samples[nextI]!;
    if (sa.gap || sb.gap) {
      if (!sa.gap && sb.gap) {
        kitPushGapEndCap(kitFrameOf(sa), true, curbWidth, curbHeight, wallUvScale, Boolean(overpassMask[i]), curbPos, curbUv, wallPos, wallUv);
      } else if (sa.gap && !sb.gap) {
        kitPushGapEndCap(kitFrameOf(sb), false, curbWidth, curbHeight, wallUvScale, Boolean(overpassMask[nextI]), curbPos, curbUv, wallPos, wallUv);
      }
      continue;
    }
    // Non-drivable drop strip between a one-way cliff lip and the lower road's continuous curb: emit sheer cliff face, no road deck!
    if (sa.cliffVoid || sb.cliffVoid) {
      if (sa.cliffDrop && sb.cliffVoid) {
        const fa = kitFrameOf(sa);
        const hw = fa.s.width / 2;
        const topZ = fa.z;
        const botZ = PLATEAU_BASE - 0.1;
        kitQuad(wallPos, kitAt(fa, -hw, topZ), kitAt(fa, -hw, botZ), kitAt(fa, hw, botZ), kitAt(fa, hw, topZ));
        kitUvQuad(wallUv, 0, fa.s.width / wallUvScale, 0, Math.max(0.5, (topZ - botZ) / wallUvScale));
        for (const side of [1, -1]) {
          const aD = side * (hw - curbWidth);
          const bD = side * hw;
          const c0 = Math.min(aD, bD);
          const c1 = Math.max(aD, bD);
          kitQuad(curbPos, kitAt(fa, c0, topZ + curbHeight), kitAt(fa, c0, topZ), kitAt(fa, c1, topZ), kitAt(fa, c1, topZ + curbHeight));
          kitUvQuad(curbUv, 0, curbWidth / wallUvScale, 0, 0.5);
        }
      }
      continue;
    }
    const a = kitFrameOf(sa);
    const b = kitFrameOf(sb);
    const liftA = (flatMask[i]! & 4) ? 0.015 : 0;
    const liftB = (flatMask[nextI]! & 4) ? 0.015 : 0;
    const lOpenA = Boolean(flatMask[i]! & 1), rOpenA = Boolean(flatMask[i]! & 2);
    const lOpenB = Boolean(flatMask[nextI]! & 1), rOpenB = Boolean(flatMask[nextI]! & 2);
    const lEdgeA = a.s.width / 2 - (lOpenA ? 0 : curbWidth);
    const rEdgeA = a.s.width / 2 - (rOpenA ? 0 : curbWidth);
    const lEdgeB = b.s.width / 2 - (lOpenB ? 0 : curbWidth);
    const rEdgeB = b.s.width / 2 - (rOpenB ? 0 : curbWidth);
    kitAt(a, lEdgeA, a.z + liftA, v[0]); kitAt(a, -rEdgeA, a.z + liftA, v[1]);
    kitAt(b, -rEdgeB, b.z + liftB, v[2]); kitAt(b, lEdgeB, b.z + liftB, v[3]);
    kitQuad(roadPos, v[0]!, v[1]!, v[2]!, v[3]!);
    for (const pt of [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!]) roadUv.push(pt.x / roadUvScale, -pt.z / roadUvScale);

    const u0 = a.s.s / wallUvScale, u1 = b.s.s / wallUvScale;
    const isOverpass = Boolean(overpassMask[i] && overpassMask[nextI]);
    for (const side of [1, -1]) {
      if (kitIsSideInFlatCrossing(flatMask, i, side) || kitIsSideInFlatCrossing(flatMask, nextI, side)) continue;
      const outA = side * (a.s.width / 2), inA = side * (a.s.width / 2 - curbWidth);
      const outB = side * (b.s.width / 2), inB = side * (b.s.width / 2 - curbWidth);
      kitQuad(curbPos, kitAt(a, inA, a.z + curbHeight, v[0]), kitAt(a, outA, a.z + curbHeight, v[1]),
        kitAt(b, outB, b.z + curbHeight, v[2]), kitAt(b, inB, b.z + curbHeight, v[3]));
      kitUvQuad(curbUv, u0, u1, 0, 0.5);
      kitQuad(curbPos, kitAt(a, inA, a.z, v[0]), kitAt(a, inA, a.z + curbHeight, v[1]),
        kitAt(b, inB, b.z + curbHeight, v[2]), kitAt(b, inB, b.z, v[3]));
      kitUvQuad(curbUv, u0, u1, 0.5, 1);

      const botA = isOverpass ? a.z - 2.0 : 0;
      const botB = isOverpass ? b.z - 2.0 : 0;
      kitQuad(wallPos, kitAt(a, outA, a.z + curbHeight, v[0]), kitAt(a, outA, botA, v[1]),
        kitAt(b, outB, botB, v[2]), kitAt(b, outB, b.z + curbHeight, v[3]));
      kitUvQuad(wallUv, u0, u1, 0, (a.z + curbHeight - botA) / wallUvScale);
    }
  }

  if (track.altBranches) {
    for (const br of track.altBranches) {
      for (let i = 0; i < br.length - 1; i++) {
        const a = kitFrameOf(br[i]!);
        const b = kitFrameOf(br[i + 1]!);
        const nearEnd = i < 10 || i > br.length - 12;
        const hwA = a.s.width / 2 - (nearEnd ? 0 : curbWidth);
        const hwB = b.s.width / 2 - (nearEnd ? 0 : curbWidth);
        kitAt(a, hwA, a.z + 0.01, v[0]); kitAt(a, -hwA, a.z + 0.01, v[1]);
        kitAt(b, -hwB, b.z + 0.01, v[2]); kitAt(b, hwB, b.z + 0.01, v[3]);
        kitQuad(roadPos, v[0]!, v[1]!, v[2]!, v[3]!);
        for (const pt of [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!]) roadUv.push(pt.x / roadUvScale, -pt.z / roadUvScale);
        if (nearEnd) continue;
        const u0 = a.s.s / wallUvScale, u1 = b.s.s / wallUvScale;
        for (const side of [1, -1]) {
          const outA = side * (a.s.width / 2), inA = side * (a.s.width / 2 - curbWidth);
          const outB = side * (b.s.width / 2), inB = side * (b.s.width / 2 - curbWidth);
          kitQuad(curbPos, kitAt(a, inA, a.z + curbHeight, v[0]), kitAt(a, outA, a.z + curbHeight, v[1]),
            kitAt(b, outB, b.z + curbHeight, v[2]), kitAt(b, inB, b.z + curbHeight, v[3]));
          kitUvQuad(curbUv, u0, u1, 0, 0.5);
          kitQuad(wallPos, kitAt(a, outA, a.z + curbHeight, v[0]), kitAt(a, outA, 0, v[1]),
            kitAt(b, outB, 0, v[2]), kitAt(b, outB, b.z + curbHeight, v[3]));
          kitUvQuad(wallUv, u0, u1, 0, (a.z + curbHeight) / wallUvScale);
        }
      }
    }
  }

  const road = kitMesh(roadPos, roadUv, roadMat, true);
  road.name = 'road';
  return { road, curb: kitMesh(curbPos, curbUv, curbMat, false), wall: kitMesh(wallPos, wallUv, wallMat, false) };
}
