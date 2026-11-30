import * as THREE from 'three';
import { PLATEAU_BASE } from '../data/tuning';
import { TILE, type TrackGeometry, type TrackSample } from '../sim/track';
import { toThree } from './coords';
import type { TrackKitStyle } from './trackStyles';
import { createGroundPBR, createMetalPanelPBR } from './textures';
import { createChem6RoadPbr2K, createChem6MetalPbr2K, createChem6SilverCylinderPbr2K, createChem6GroundPbr2K } from './chem6Pbr';
import { createPlanetRoadPbr, type OtherPlanet } from './planetPbr';
import { createPlanetGroundMaterial, createPlanetWallMaterial } from './planetSurfacePbr';
import { buildNhoTrackKit, createNhoSnowGroundMaterial } from './kits/nhoKit';
import { CHEM6_KIT, DRAKONIS_KIT, BOGMIRE_KIT, NEW_MOJAVE_KIT, NHO_KIT, INFERNO_KIT } from './trackStyles';

function planetOfStyle(style: TrackKitStyle): OtherPlanet | null {
  if (style === DRAKONIS_KIT) return 'drakonis';
  if (style === BOGMIRE_KIT) return 'bogmire';
  if (style === NEW_MOJAVE_KIT) return 'newMojave';
  if (style === NHO_KIT) return 'nho';
  if (style === INFERNO_KIT) return 'inferno';
  return null;
}

export type { TrackKitStyle } from './trackStyles';
export {
  CHEM6_KIT,
  DRAKONIS_KIT,
  BOGMIRE_KIT,
  NEW_MOJAVE_KIT,
  NHO_KIT,
  INFERNO_KIT,
  getTrackKitStyle,
} from './trackStyles';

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
  const isChem6 = style === CHEM6_KIT;
  const otherPlanet = planetOfStyle(style);
  const pbr = isChem6 ? createChem6RoadPbr2K() : createPlanetRoadPbr(otherPlanet ?? 'drakonis');
  const emissiveMap = 'emissiveMap' in pbr ? (pbr.emissiveMap as THREE.CanvasTexture | undefined) : undefined;
  const mat = new THREE.MeshStandardMaterial({
    map: pbr.map,
    normalMap: pbr.normalMap,
    normalScale: new THREE.Vector2(otherPlanet === 'nho' ? 0.9 : 1.25, otherPlanet === 'nho' ? 0.9 : 1.25),
    roughnessMap: pbr.roughnessMap,
    metalnessMap: pbr.metalnessMap,
    aoMap: pbr.aoMap,
    aoMapIntensity: 0.85,
    ...(emissiveMap ? { emissive: 0xffffff, emissiveMap, emissiveIntensity: otherPlanet === 'inferno' ? 2.1 : 1.35 } : {}),
    roughness: otherPlanet === 'nho' ? 0.72 : 0.92,
    metalness: otherPlanet === 'nho' ? 0.35 : isChem6 ? 0.65 : 0.45,
    envMapIntensity: otherPlanet === 'nho' ? 1.45 : 1.15,
  });
  const m = mesh(pos, mat, uv);
  m.name = 'road';
  return m;
}

function buildCurbsAndWalls(track: TrackGeometry, style: TrackKitStyle): THREE.Group {
  const curb: number[] = [];
  const curbUv: number[] = [];
  const wall: number[] = [];
  const wallUv: number[] = [];
  const v = Array.from({ length: 4 }, () => new THREE.Vector3());
  const pushUvQuad = (out: number[], u0: number, u1: number, v0: number, v1: number) => {
    out.push(u0, v0, u0, v1, u1, v1, u0, v0, u1, v1, u1, v0);
  };
  eachSpan(track, (a, b) => {
    const u0 = a.s.s / 4;
    const u1 = b.s.s / 4;
    for (const side of [1, -1]) {
      const outer = (f: Frame) => side * (f.s.width / 2);
      const inner = (f: Frame) => side * (f.s.width / 2 - CURB_WIDTH);
      // curb top
      quad(curb, at(a, inner(a), a.z + CURB_HEIGHT, v[0]), at(a, outer(a), a.z + CURB_HEIGHT, v[1]),
        at(b, outer(b), b.z + CURB_HEIGHT, v[2]), at(b, inner(b), b.z + CURB_HEIGHT, v[3]));
      pushUvQuad(curbUv, u0, u1, 0, 0.5);
      // curb inner face
      quad(curb, at(a, inner(a), a.z, v[0]), at(a, inner(a), a.z + CURB_HEIGHT, v[1]),
        at(b, inner(b), b.z + CURB_HEIGHT, v[2]), at(b, inner(b), b.z, v[3]));
      pushUvQuad(curbUv, u0, u1, 0.5, 1);
      // cliff wall: solid cliff down to ground on normal road, sleek 1.8-unit steel bridge deck on elevated overpasses
      const isOverpass = a.s.z > 2.5 && b.s.z > 2.5;
      const wallBottomA = isOverpass ? a.z - 1.8 : 0;
      const wallBottomB = isOverpass ? b.z - 1.8 : 0;
      quad(wall, at(a, outer(a), a.z + CURB_HEIGHT, v[0]), at(a, outer(a), wallBottomA, v[1]),
        at(b, outer(b), wallBottomB, v[2]), at(b, outer(b), b.z + CURB_HEIGHT, v[3]));
      pushUvQuad(wallUv, u0, u1, 0, (a.z + CURB_HEIGHT - wallBottomA) / 4);
    }
  });
  const g = new THREE.Group();
  const isChem6 = style === CHEM6_KIT;
  const otherPlanet = planetOfStyle(style);
  const curbPbr = isChem6 ? createChem6MetalPbr2K() : createMetalPanelPBR(style.curb, 17);
  const curbMat = 'normalMap' in curbPbr
    ? new THREE.MeshStandardMaterial({ map: curbPbr.map, normalMap: curbPbr.normalMap, roughnessMap: curbPbr.roughnessMap, metalnessMap: curbPbr.metalnessMap, aoMap: curbPbr.aoMap, roughness: 0.65, metalness: 0.88, side: THREE.DoubleSide })
    : new THREE.MeshStandardMaterial({ map: curbPbr.map, bumpMap: curbPbr.bumpMap, bumpScale: 0.06, roughnessMap: curbPbr.roughnessMap, roughness: 0.38, metalness: 0.72, side: THREE.DoubleSide });
  const wallMat = isChem6
    ? (() => { const w = createChem6MetalPbr2K(); return new THREE.MeshStandardMaterial({ map: w.map, normalMap: w.normalMap, roughnessMap: w.roughnessMap, metalnessMap: w.metalnessMap, aoMap: w.aoMap, roughness: 0.8, metalness: 0.6, side: THREE.DoubleSide }); })()
    : createPlanetWallMaterial(otherPlanet ?? 'drakonis', THREE.DoubleSide);
  const curbMesh = mesh(curb, curbMat, curbUv);
  const wallMesh = mesh(wall, wallMat, wallUv);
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
  const isChem6 = style === CHEM6_KIT;
  const step = isChem6 ? 3.2 : COLUMN_EVERY;
  const cans: THREE.Matrix4[] = [];
  const caps: THREE.Matrix4[] = [];
  const lights: THREE.Matrix4[] = [];
  const pillars: THREE.Matrix4[] = [];
  const p = new THREE.Vector3();
  const lastCanPos: [THREE.Vector3 | null, THREE.Vector3 | null] = [null, null];
  let colIdx = 0;
  everyStep(track, step, (f) => {
    if (f.s.z > 2.5) return; // keep overpass bridges clear underneath for the lower road
    colIdx++;
    for (const side of [1, -1]) {
      const sideIdx = side === 1 ? 0 : 1;
      const edge = side * (f.s.width / 2);
      const top = f.z - 0.35;
      if (isChem6) {
        // 1:1 snes-start-grid.png: giant brushed silver-chrome riveted steel cylinders + interleaved bronze vertical pillars + 3 vertical glowing red lights!
        const cylH = Math.max(top, 1);
        at(f, edge + side * (COLUMN_RADIUS * 0.65), cylH / 2, p);
        const prev = lastCanPos[sideIdx];
        // Prevent inner-corner overlap & coplanar top-cap z-fighting on tight turns
        if (prev && Math.hypot(p.x - prev.x, p.z - prev.z) < 2.1) continue;
        lastCanPos[sideIdx] = p.clone();
        cans.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeScale(1, cylH, 1)));
        // Riveted collar rings on each giant silver cylinder
        for (const ringZ of [top - 1.2, top - 4.8, top - 8.4]) {
          if (ringZ < 0.5) continue;
          at(f, edge + side * (COLUMN_RADIUS * 0.65), ringZ, p);
          caps.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
        }
        // Every 3rd cylinder has the iconic 3 vertical glowing red dome lights (snes-start-grid.png!)
        if (colIdx % 3 === 0) {
          for (const lz of [top - 1.8, top - 3.3, top - 4.8]) {
            if (lz < 0.8) continue;
            at(f, edge + side * (COLUMN_RADIUS * 1.66), lz, p);
            lights.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
          }
        }
        // Interleaved vertical golden-bronze pillar slightly below cylinder cap (zero coplanar z-fighting)
        const pillarH = Math.max(cylH - 0.16, 0.8);
        const tangent = toThree(-f.ny, f.nx, 0, new THREE.Vector3()).multiplyScalar(step * 0.5);
        at(f, edge + side * (COLUMN_RADIUS * 0.68), pillarH / 2, p);
        pillars.push(new THREE.Matrix4().makeTranslation(p.x + tangent.x, p.y, p.z + tangent.z).multiply(new THREE.Matrix4().makeScale(1, pillarH, 1)));
        continue;
      }
      for (let tier = 0; top - (tier + 1) * TIER_HEIGHT > -TIER_HEIGHT * 0.5; tier++) {
        const cz = top - tier * TIER_HEIGHT - TIER_HEIGHT / 2;
        at(f, edge + side * (COLUMN_RADIUS * 0.55), cz, p);
        cans.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
        at(f, edge + side * (COLUMN_RADIUS * 0.55), cz + TIER_HEIGHT / 2 - 0.2, p);
        caps.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z));
        for (const dz of [0.45, -0.45]) {
          at(f, edge + side * (COLUMN_RADIUS * 1.5), cz + 0.7, p);
          const along = toThree(-f.ny, f.nx, 0, new THREE.Vector3()).multiplyScalar(dz);
          lights.push(new THREE.Matrix4().makeTranslation(p.x + along.x, p.y, p.z + along.z));
        }
      }
      const pillarTop = f.z - 0.6;
      at(f, edge + side * 0.25, pillarTop / 2, p);
      pillars.push(new THREE.Matrix4().makeTranslation(p.x, p.y, p.z).multiply(new THREE.Matrix4().makeScale(1, Math.max(pillarTop, 0.1), 1)));
    }
  });
  const g = new THREE.Group();
  if (isChem6) {
    const silverPbr = createChem6SilverCylinderPbr2K();
    const silverMat = new THREE.MeshStandardMaterial({
      color: 0xf4f7fa,
      map: silverPbr.map, normalMap: silverPbr.normalMap, normalScale: new THREE.Vector2(1.1, 1.1),
      roughnessMap: silverPbr.roughnessMap, metalnessMap: silverPbr.metalnessMap, aoMap: silverPbr.aoMap,
      roughness: 0.24, metalness: 0.84, envMapIntensity: 1.65,
    });
    const ringMat = new THREE.MeshStandardMaterial({ color: 0x7a8592, roughness: 0.32, metalness: 0.88 });
    const redOrbMat = new THREE.MeshStandardMaterial({ color: 0x880000, emissive: 0xff1414, emissiveIntensity: 3.0, roughness: 0.16 });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: 0xa46c1a, roughness: 0.42, metalness: 0.62 });
    g.add(instanced(new THREE.CylinderGeometry(COLUMN_RADIUS * 1.02, COLUMN_RADIUS * 1.02, 1, 16), silverMat, cans));
    g.add(instanced(new THREE.CylinderGeometry(COLUMN_RADIUS * 1.1, COLUMN_RADIUS * 1.1, 0.32, 16), ringMat, caps));
    g.add(instanced(new THREE.SphereGeometry(0.36, 10, 8), redOrbMat, lights));
    g.add(instanced(new THREE.BoxGeometry(1.15, 1, 1.15), bronzeMat, pillars));
    return g;
  }
  const otherPlanet = planetOfStyle(style);
  const canMat = otherPlanet
    ? createPlanetWallMaterial(otherPlanet)
    : (() => { const c = createMetalPanelPBR(style.column, 53); return new THREE.MeshStandardMaterial({ map: c.map, bumpMap: c.bumpMap, bumpScale: 0.08, roughnessMap: c.roughnessMap, roughness: 0.32, metalness: 0.85 }); })();
  const capMat = new THREE.MeshStandardMaterial({ color: style.wall, roughness: 0.45, metalness: 0.7 });
  const lightMat = new THREE.MeshStandardMaterial({ color: style.columnLight, emissive: style.columnLight, emissiveIntensity: 2.2 });
  const pillarMat = new THREE.MeshStandardMaterial({ color: style.pillar, roughness: 0.75, metalness: 0.3 });
  g.add(instanced(new THREE.CylinderGeometry(COLUMN_RADIUS, COLUMN_RADIUS, TIER_HEIGHT - 0.5, 12), canMat, cans));
  g.add(instanced(new THREE.CylinderGeometry(COLUMN_RADIUS * 1.05, COLUMN_RADIUS * 1.05, 0.35, 12, 1, true), capMat, caps));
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
  if (style === NHO_KIT) return buildNhoTrackKit(track);
  const g = new THREE.Group();
  g.name = 'track-kit';
  g.add(buildRoad(track, style));
  g.add(buildCurbsAndWalls(track, style));
  g.add(buildStudsAndSpikes(track, style));
  g.add(buildColumns(track, style));
  g.add(buildStartLine(track));
  return g;
}

const GRID_TILES = 8;
const MARGIN_TILES = 18;
const GROUND_COLOR = 0x6b5a3f;

/** Ground plane at z = 0 covering the track and extending well beyond the horizon in all directions. */
export function buildGround(color: THREE.ColorRepresentation = GROUND_COLOR, planet?: string): THREE.Mesh {
  const size = (GRID_TILES + MARGIN_TILES * 2) * TILE;
  const cx = (GRID_TILES / 2) * TILE;
  const isChem6 = planet === 'chem6';
  const other = (planet === 'drakonis' || planet === 'bogmire' || planet === 'newMojave' || planet === 'inferno') ? planet : null;
  const mat = isChem6
    ? (() => { const p = createChem6GroundPbr2K(); return new THREE.MeshStandardMaterial({ map: p.map, normalMap: p.normalMap, normalScale: new THREE.Vector2(1.1, 1.1), roughnessMap: p.roughnessMap, aoMap: p.aoMap, roughness: 0.92, metalness: 0.08 }); })()
    : planet === 'nho'
      ? createNhoSnowGroundMaterial()
      : other
        ? createPlanetGroundMaterial(other)
        : (() => { const g = createGroundPBR(color); return new THREE.MeshStandardMaterial({ map: g.map, bumpMap: g.bumpMap, bumpScale: 0.25, roughnessMap: g.roughnessMap, roughness: 0.92, metalness: 0.15 }); })();
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(size, size), mat);
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(cx, 0, -cx);
  ground.receiveShadow = true;
  return ground;
}
