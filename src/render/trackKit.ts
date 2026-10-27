import * as THREE from 'three';
import { PLATEAU_BASE } from '../data/tuning';
import type { TrackGeometry, TrackSample } from '../sim/track';
import { toThree } from './coords';

/**
 * The raised track of the original, built from the centerline (docs/ART-TARGET.md): a road ribbon with a
 * world-aligned grid texture, a metal curb with glowing studs and outward spikes on both edges, and a cliff wall
 * that drops from the road edge to the ground, dressed with tiers of canister columns and pillars.
 */
export interface TrackKitStyle {
  road: THREE.ColorRepresentation;
  /** grid line colour painted on the road, one line every `gridSpacing` world units */
  gridLine: THREE.ColorRepresentation;
  gridSpacing: number;
  curb: THREE.ColorRepresentation;
  stud: THREE.ColorRepresentation;
  spike: THREE.ColorRepresentation;
  wall: THREE.ColorRepresentation;
  column: THREE.ColorRepresentation;
  columnLight: THREE.ColorRepresentation;
  pillar: THREE.ColorRepresentation;
}

export const CURB_WIDTH = 0.6;
export const CURB_HEIGHT = 0.7;
const STUD_EVERY = 1.2;
const SPIKE_EVERY = 2;
const COLUMN_EVERY = 2.4;
const COLUMN_RADIUS = 0.95;
const TIER_HEIGHT = 4;
const ROAD_LIFT = 0.02;

interface Frame {
  /** centerline sample */
  s: TrackSample;
  /** unit vector to the left of travel, in sim space */
  nx: number;
  ny: number;
  /** road surface height */
  z: number;
}

const frameOf = (s: TrackSample): Frame => ({
  s,
  nx: -Math.sin(s.heading),
  ny: Math.cos(s.heading),
  z: PLATEAU_BASE + s.z + ROAD_LIFT,
});

/** Point at signed lateral offset `d` from the centerline (positive = left), at height `z`. */
const at = (f: Frame, d: number, z: number, out = new THREE.Vector3()) =>
  toThree(f.s.pos.x + f.nx * d, f.s.pos.y + f.ny * d, z, out);

function roadTexture(style: TrackKitStyle): THREE.CanvasTexture {
  const size = 256;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = `#${new THREE.Color(style.road).getHexString()}`;
  g.fillRect(0, 0, size, size);
  // subtle speckle so the asphalt is not a flat colour
  for (let i = 0; i < 1400; i++) {
    const v = Math.random() * 18;
    g.fillStyle = `rgba(${v},${v},${v},0.5)`;
    g.fillRect(Math.random() * size, Math.random() * size, 2, 2);
  }
  g.strokeStyle = `#${new THREE.Color(style.gridLine).getHexString()}`;
  g.lineWidth = 5;
  g.strokeRect(0, 0, size, size);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return tex;
}

function checkerTexture(): THREE.CanvasTexture {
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
  return tex;
}

function mesh(
  positions: number[],
  material: THREE.Material,
  uvs?: number[],
): THREE.Mesh {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (uvs) geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  geo.computeVertexNormals();
  const m = new THREE.Mesh(geo, material);
  // the track only receives shadows (from cars); casting from walls and curbs costs a full extra pass
  m.castShadow = false;
  m.receiveShadow = true;
  return m;
}

/** Pushes the quad a-b-c-d (two triangles) into `out`, with optional per-vertex uvs. */
function quad(out: number[], a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, d: THREE.Vector3): void {
  out.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z, a.x, a.y, a.z, c.x, c.y, c.z, d.x, d.y, d.z);
}

/** Calls `fn` for consecutive non-gap sample pairs. */
function eachSpan(track: TrackGeometry, fn: (a: Frame, b: Frame) => void): void {
  const n = track.samples.length;
  for (let i = 0; i < n; i++) {
    const sa = track.samples[i]!;
    const sb = track.samples[(i + 1) % n]!;
    if (sa.gap || sb.gap) continue;
    fn(frameOf(sa), frameOf(sb));
  }
}

/** Calls `fn` every `step` world units along the track, skipping gaps. */
function everyStep(track: TrackGeometry, step: number, fn: (f: Frame, k: number) => void): void {
  let next = 0;
  let k = 0;
  for (const s of track.samples) {
    if (s.s < next) continue;
    next = s.s + step;
    if (!s.gap) fn(frameOf(s), k++);
  }
}

function buildRoad(track: TrackGeometry, style: TrackKitStyle): THREE.Mesh {
  const pos: number[] = [];
  const uv: number[] = [];
  const hw = (f: Frame) => f.s.width / 2 - CURB_WIDTH;
  const v = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()] as const;
  // texture coordinates follow world x / y so the grid stays aligned to the world axes (diamonds on screen)
  const uvOf = (p: THREE.Vector3) => [p.x / style.gridSpacing, -p.z / style.gridSpacing] as const;
  eachSpan(track, (a, b) => {
    at(a, hw(a), a.z, v[0]);
    at(a, -hw(a), a.z, v[1]);
    at(b, -hw(b), b.z, v[2]);
    at(b, hw(b), b.z, v[3]);
    quad(pos, v[0], v[1], v[2], v[3]);
    for (const p of [v[0], v[1], v[2], v[0], v[2], v[3]]) uv.push(...uvOf(p));
  });
  const mat = new THREE.MeshStandardMaterial({ map: roadTexture(style), roughness: 0.25, metalness: 0, envMapIntensity: 0.2 });
  const m = mesh(pos, mat, uv);
  m.name = 'road';
  return m;
}

function buildCurbsAndWalls(track: TrackGeometry, style: TrackKitStyle): THREE.Group {
  const curb: number[] = [];
  const wall: number[] = [];
  const v = Array.from({ length: 4 }, () => new THREE.Vector3());
  eachSpan(track, (a, b) => {
    for (const side of [1, -1]) {
      const outer = (f: Frame) => side * (f.s.width / 2);
      const inner = (f: Frame) => side * (f.s.width / 2 - CURB_WIDTH);
      // curb top
      quad(curb, at(a, inner(a), a.z + CURB_HEIGHT, v[0]), at(a, outer(a), a.z + CURB_HEIGHT, v[1]),
        at(b, outer(b), b.z + CURB_HEIGHT, v[2]), at(b, inner(b), b.z + CURB_HEIGHT, v[3]));
      // curb inner face
      quad(curb, at(a, inner(a), a.z, v[0]), at(a, inner(a), a.z + CURB_HEIGHT, v[1]),
        at(b, inner(b), b.z + CURB_HEIGHT, v[2]), at(b, inner(b), b.z, v[3]));
      // cliff wall: from the curb top straight down to the ground
      quad(wall, at(a, outer(a), a.z + CURB_HEIGHT, v[0]), at(a, outer(a), 0, v[1]),
        at(b, outer(b), 0, v[2]), at(b, outer(b), b.z + CURB_HEIGHT, v[3]));
    }
  });
  const g = new THREE.Group();
  const curbMat = new THREE.MeshStandardMaterial({ color: style.curb, roughness: 0.35, metalness: 0.8, side: THREE.DoubleSide });
  const wallMat = new THREE.MeshStandardMaterial({ color: style.wall, roughness: 0.8, metalness: 0.3, side: THREE.DoubleSide });
  const curbMesh = mesh(curb, curbMat);
  const wallMesh = mesh(wall, wallMat);
  // only the road shows car shadows; shadow lookups on the tall walls are pure cost
  curbMesh.receiveShadow = false;
  wallMesh.receiveShadow = false;
  g.add(curbMesh, wallMesh);
  return g;
}

function instanced(geo: THREE.BufferGeometry, mat: THREE.Material, matrices: THREE.Matrix4[]): THREE.InstancedMesh {
  const im = new THREE.InstancedMesh(geo, mat, matrices.length);
  matrices.forEach((m, i) => im.setMatrixAt(i, m));
  im.instanceMatrix.needsUpdate = true;
  // thousands of wall decorations: they receive light but casting shadows from them costs too much per frame
  im.castShadow = false;
  im.receiveShadow = false;
  return im;
}

function buildStudsAndSpikes(track: TrackGeometry, style: TrackKitStyle): THREE.Group {
  const studs: THREE.Matrix4[] = [];
  const spikes: THREE.Matrix4[] = [];
  const p = new THREE.Vector3();
  const q = new THREE.Quaternion();
  const up = new THREE.Vector3(0, 1, 0);
  everyStep(track, STUD_EVERY, (f) => {
    for (const side of [1, -1]) {
      at(f, side * (f.s.width / 2 - CURB_WIDTH / 2), f.z + CURB_HEIGHT, p);
      studs.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
    }
  });
  everyStep(track, SPIKE_EVERY, (f) => {
    for (const side of [1, -1]) {
      at(f, side * (f.s.width / 2 + 0.45), f.z + CURB_HEIGHT * 0.5, p);
      // cone points outwards and a little down
      const dir = toThree(f.nx * side, f.ny * side, -0.35, new THREE.Vector3()).normalize();
      q.setFromUnitVectors(up, dir);
      spikes.push(new THREE.Matrix4().compose(p.clone(), q.clone(), new THREE.Vector3(1, 1, 1)));
    }
  });
  const g = new THREE.Group();
  const studMat = new THREE.MeshStandardMaterial({ color: 0x660000, emissive: style.stud, emissiveIntensity: 1.1, roughness: 0.35 });
  const spikeMat = new THREE.MeshStandardMaterial({ color: style.spike, roughness: 0.2, metalness: 1 });
  g.add(instanced(new THREE.OctahedronGeometry(0.19, 1), studMat, studs));
  g.add(instanced(new THREE.ConeGeometry(0.24, 1.0, 6), spikeMat, spikes));
  return g;
}

function buildColumns(track: TrackGeometry, style: TrackKitStyle): THREE.Group {
  const cans: THREE.Matrix4[] = [];
  const caps: THREE.Matrix4[] = [];
  const lights: THREE.Matrix4[] = [];
  const pillars: THREE.Matrix4[] = [];
  const p = new THREE.Vector3();
  everyStep(track, COLUMN_EVERY, (f) => {
    for (const side of [1, -1]) {
      const edge = side * (f.s.width / 2);
      const top = f.z - 0.4;
      for (let tier = 0; top - (tier + 1) * TIER_HEIGHT > -TIER_HEIGHT * 0.5; tier++) {
        const cz = top - tier * TIER_HEIGHT - TIER_HEIGHT / 2;
        at(f, edge + side * (COLUMN_RADIUS * 0.55), cz, p);
        cans.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
        at(f, edge + side * (COLUMN_RADIUS * 0.55), cz + TIER_HEIGHT / 2 - 0.2, p);
        caps.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
        // two red lights on the outward face of the canister
        for (const dz of [0.45, -0.45]) {
          at(f, edge + side * (COLUMN_RADIUS * 1.5), cz + 0.7, p);
          const along = toThree(-f.ny, f.nx, 0, new THREE.Vector3()).multiplyScalar(dz);
          lights.push(new THREE.Matrix4().makeTranslation(p.x + along.x, p.y, p.z + along.z));
        }
      }
      // a full-height mustard pillar just behind the canisters, showing in the gaps between them
      const pillarTop = f.z - 0.6;
      at(f, edge + side * 0.25, pillarTop / 2, p);
      pillars.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeScale(1, Math.max(pillarTop, 0.1), 1)));
    }
  });
  const g = new THREE.Group();
  const canMat = new THREE.MeshStandardMaterial({ color: style.column, roughness: 0.25, metalness: 0.9 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0x3a3a40, roughness: 0.5, metalness: 0.8 });
  const lightMat = new THREE.MeshStandardMaterial({ color: 0x550000, emissive: style.columnLight, emissiveIntensity: 1.2 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: style.pillar, roughness: 0.7, metalness: 0.2 });
  g.add(instanced(new THREE.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, TIER_HEIGHT - 0.5, 10), canMat, cans));
  g.add(instanced(new THREE.CylinderGeometry(COLUMN_RADIUS * 1.05, COLUMN_RADIUS * 1.05, 0.35, 10, 1, true), capMat, caps));
  g.add(instanced(new THREE.BoxGeometry(0.3, 0.3, 0.3), lightMat, lights));
  g.add(instanced(new THREE.BoxGeometry(0.9, 1, 0.9), pillarMat, pillars));
  return g;
}

function buildStartLine(track: TrackGeometry): THREE.Mesh {
  const f = frameOf(track.samples[0]!);
  const width = f.s.width - CURB_WIDTH * 2;
  const geo = new THREE.PlaneGeometry(2, width);
  const tex = checkerTexture();
  tex.repeat.set(2, width);
  const m = new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.3, envMapIntensity: 0.2 }));
  m.rotation.order = 'YXZ';
  m.rotation.y = f.s.heading;
  m.rotation.x = -Math.PI / 2;
  m.position.copy(toThree(f.s.pos.x, f.s.pos.y, f.z + 0.02));
  m.receiveShadow = true;
  m.name = 'start-line';
  return m;
}

export function buildTrackKit(track: TrackGeometry, style: TrackKitStyle): THREE.Group {
  const g = new THREE.Group();
  g.name = 'track-kit';
  g.add(buildRoad(track, style));
  g.add(buildCurbsAndWalls(track, style));
  g.add(buildStudsAndSpikes(track, style));
  g.add(buildColumns(track, style));
  g.add(buildStartLine(track));
  return g;
}

export const CHEM6_KIT: TrackKitStyle = {
  road: 0x0b0607,
  gridLine: 0x7a0d12,
  gridSpacing: 3,
  curb: 0x8c8f96,
  stud: 0xd90015,
  spike: 0xe6e6ea,
  wall: 0x1a1a1f,
  column: 0xb9bcc4,
  columnLight: 0xd90015,
  pillar: 0x8a6a1c,
};
