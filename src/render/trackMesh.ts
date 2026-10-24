import * as THREE from 'three';
import { PLATEAU_BASE, PLATEAU_STEP } from '../data/tuning';
import { type TrackGeometry, type TrackSample } from '../sim/track';
import { toThree } from './coords';

/** The road ribbon floats this far above the plateau top so it never z-fights with the top of the box. */
const ROAD_LIFT = 0.05;

/** D4.4: the road of a sample sits on the plateau top of its tile, lifted above the box to avoid z-fighting. */
function roadZ(s: TrackSample): number {
  return PLATEAU_BASE + Math.round(s.z / PLATEAU_STEP) * PLATEAU_STEP + ROAD_LIFT;
}

export interface TrackStyle {
  road: THREE.ColorRepresentation;
  edge: THREE.ColorRepresentation;
  /** height of the side rails in world units */
  railHeight: number;
}

/** Builds the road ribbon and its side rails from the centerline samples. Gap samples get no road. */
export function buildTrackMesh(track: TrackGeometry, style: TrackStyle): THREE.Group {
  const group = new THREE.Group();
  group.name = 'track';
  const road: number[] = [];
  const rails: number[] = [];
  const n = track.samples.length;
  const v = new THREE.Vector3();

  const edges = (i: number) => {
    const s = track.samples[i % n]!;
    const nx = -Math.sin(s.heading);
    const ny = Math.cos(s.heading);
    const hw = s.width / 2;
    return {
      l: { x: s.pos.x + nx * hw, y: s.pos.y + ny * hw },
      r: { x: s.pos.x - nx * hw, y: s.pos.y - ny * hw },
      z: s.z,
      gap: s.gap,
    };
  };
  const push = (arr: number[], x: number, y: number, z: number) => {
    toThree(x, y, z, v);
    arr.push(v.x, v.y, v.z);
  };

  for (let i = 0; i < n; i++) {
    const a = edges(i);
    const b = edges(i + 1);
    if (a.gap || b.gap) continue;
    const az = roadZ(track.samples[i % n]!);
    const bz = roadZ(track.samples[(i + 1) % n]!);
    // road quad (two triangles, counter-clockwise seen from above)
    push(road, a.l.x, a.l.y, az); push(road, a.r.x, a.r.y, az); push(road, b.r.x, b.r.y, bz);
    push(road, a.l.x, a.l.y, az); push(road, b.r.x, b.r.y, bz); push(road, b.l.x, a.l.y, bz);
    // rails on both sides
    for (const side of ['l', 'r'] as const) {
      const p = a[side];
      const q = b[side];
      const h = style.railHeight;
      push(rails, p.x, p.y, az); push(rails, q.x, q.y, bz); push(rails, q.x, q.y, bz + h);
      push(rails, p.x, p.y, az); push(rails, q.x, q.y, bz + h); push(rails, p.x, p.y, az + h);
    }
  }

  const mk = (arr: number[], color: THREE.ColorRepresentation, roughness: number) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    g.computeVertexNormals();
    const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness, side: THREE.DoubleSide }));
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  group.add(mk(road, style.road, 0.8));
  group.add(mk(rails, style.edge, 0.5));
  return group;
}
