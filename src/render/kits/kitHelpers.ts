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

  for (let i = 0; i < n; i++) {
    const sa = track.samples[i]!;
    const sb = track.samples[(i + 1) % n]!;
    if (sa.gap || sb.gap) continue;
    const a = kitFrameOf(sa);
    const b = kitFrameOf(sb);
    const hwA = a.s.width / 2 - curbWidth;
    const hwB = b.s.width / 2 - curbWidth;
    kitAt(a, hwA, a.z, v[0]); kitAt(a, -hwA, a.z, v[1]);
    kitAt(b, -hwB, b.z, v[2]); kitAt(b, hwB, b.z, v[3]);
    kitQuad(roadPos, v[0]!, v[1]!, v[2]!, v[3]!);
    for (const pt of [v[0]!, v[1]!, v[2]!, v[0]!, v[2]!, v[3]!]) roadUv.push(pt.x / roadUvScale, -pt.z / roadUvScale);

    const u0 = a.s.s / wallUvScale, u1 = b.s.s / wallUvScale;
    for (const side of [1, -1]) {
      const outA = side * (a.s.width / 2), inA = side * (a.s.width / 2 - curbWidth);
      const outB = side * (b.s.width / 2), inB = side * (b.s.width / 2 - curbWidth);
      kitQuad(curbPos, kitAt(a, inA, a.z + curbHeight, v[0]), kitAt(a, outA, a.z + curbHeight, v[1]),
        kitAt(b, outB, b.z + curbHeight, v[2]), kitAt(b, inB, b.z + curbHeight, v[3]));
      kitUvQuad(curbUv, u0, u1, 0, 0.5);
      kitQuad(curbPos, kitAt(a, inA, a.z, v[0]), kitAt(a, inA, a.z + curbHeight, v[1]),
        kitAt(b, inB, b.z + curbHeight, v[2]), kitAt(b, inB, b.z, v[3]));
      kitUvQuad(curbUv, u0, u1, 0.5, 1);

      const isOverpass = a.s.z > 2.5 && b.s.z > 2.5;
      const botA = isOverpass ? a.z - 2.0 : 0;
      const botB = isOverpass ? b.z - 2.0 : 0;
      kitQuad(wallPos, kitAt(a, outA, a.z + curbHeight, v[0]), kitAt(a, outA, botA, v[1]),
        kitAt(b, outB, botB, v[2]), kitAt(b, outB, b.z + curbHeight, v[3]));
      kitUvQuad(wallUv, u0, u1, 0, (a.z + curbHeight - botA) / wallUvScale);
    }
  }

  const road = kitMesh(roadPos, roadUv, roadMat, true);
  road.name = 'road';
  return { road, curb: kitMesh(curbPos, curbUv, curbMat, false), wall: kitMesh(wallPos, wallUv, wallMat, false) };
}
