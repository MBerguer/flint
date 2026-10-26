import * as THREE from 'three';
import { PLATEAU_BASE } from '../data/tuning';
import { type TrackGeometry, type TrackSample } from '../sim/track';
import { toThree } from './coords';

/** The road ribbon floats this far above the plateau top so it never z-fights with the top of the box. */
const ROAD_LIFT = 0.05;

/** D4.4: the road of a sample sits on the plateau top of its tile, lifted above the box to avoid z-fighting. */
function roadZ(s: TrackSample): number {
  return PLATEAU_BASE + s.z + ROAD_LIFT;
}

export interface TrackStyle {
  road: THREE.ColorRepresentation;
  edge: THREE.ColorRepresentation;
  /** height of the side rails in world units */
  railHeight: number;
  /** optional road surface texture map */
  roadMap?: THREE.Texture;
  /** optional rail accent color for studs/dots */
  railAccent?: THREE.ColorRepresentation;
}

/**
 * Builds the road ribbon and its side rails from the centerline samples. Gap samples get no road. The ribbon is not
 * indexed, so every triangle carries its own normal: the cross product of its edge vectors, which is the up normal
 * tilted with the slope of that triangle, instead of an averaged or flipped one.
 */
export function buildTrackMesh(track: TrackGeometry, style: TrackStyle): THREE.Group {
  const group = new THREE.Group();
  group.name = 'track';
  const road: number[] = [];
  const roadNormals: number[] = [];
  const rails: number[] = [];
  const n = track.samples.length;
  const v = new THREE.Vector3();
  const va = new THREE.Vector3();
  const vb = new THREE.Vector3();
  const vc = new THREE.Vector3();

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

  /** Pushes one ribbon triangle with the normal derived from that triangle's own edges, tilted with the slope. */
  const pushRoad = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number) => {
    toThree(ax, ay, az, va);
    toThree(bx, by, bz, vb);
    toThree(cx, cy, cz, vc);
    road.push(va.x, va.y, va.z, vb.x, vb.y, vb.z, vc.x, vc.y, vc.z);
    const normal = new THREE.Vector3().crossVectors(vb.sub(va), vc.sub(va));
    normal.normalize();
    roadNormals.push(normal.x, normal.y, normal.z, normal.x, normal.y, normal.z, normal.x, normal.y, normal.z);
  };

  for (let i = 0; i < n; i++) {
    const a = edges(i);
    const b = edges(i + 1);
    if (a.gap || b.gap) continue;
    const az = roadZ(track.samples[i % n]!);
    const bz = roadZ(track.samples[(i + 1) % n]!);
    // road quad (two triangles, counter-clockwise seen from above)
    pushRoad(a.l.x, a.l.y, az, a.r.x, a.r.y, az, b.r.x, b.r.y, bz);
    pushRoad(a.l.x, a.l.y, az, b.r.x, b.r.y, bz, b.l.x, a.l.y, bz);
    // rails on both sides
    for (const side of ['l', 'r'] as const) {
      const p = a[side];
      const q = b[side];
      const h = style.railHeight;
      push(rails, p.x, p.y, az); push(rails, q.x, q.y, bz); push(rails, q.x, q.y, bz + h);
      push(rails, p.x, p.y, az); push(rails, q.x, q.y, bz + h); push(rails, p.x, p.y, az + h);
    }
  }

  const mk = (
    arr: number[],
    normals: number[] | null,
    color: THREE.ColorRepresentation,
    roughness: number,
    map?: THREE.Texture,
  ) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(arr, 3));
    if (normals) g.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
    else g.computeVertexNormals();
    const m = new THREE.Mesh(
      g,
      new THREE.MeshStandardMaterial({
        color,
        roughness,
        side: THREE.DoubleSide,
        ...(map ? { map } : {}),
      }),
    );
    m.castShadow = true;
    m.receiveShadow = true;
    return m;
  };
  group.add(mk(road, roadNormals, style.road, 0.8, style.roadMap));
  group.add(mk(rails, null, style.edge, 0.5));

  // Red-dotted rail studs per RESEARCH 2.3
  if (style.railAccent) {
    const dotMat = new THREE.MeshStandardMaterial({
      color: style.railAccent,
      roughness: 0.4,
      emissive: style.railAccent,
      emissiveIntensity: 0.4,
    });
    const dotGeo = new THREE.BoxGeometry(0.3, 0.3, 0.3);
    for (let i = 0; i < n; i += 4) {
      const a = edges(i);
      if (a.gap) continue;
      const az = roadZ(track.samples[i % n]!);
      for (const side of ['l', 'r'] as const) {
        const p = a[side];
        const dot = new THREE.Mesh(dotGeo, dotMat);
        dot.position.copy(toThree(p.x, p.y, az + style.railHeight + 0.15));
        group.add(dot);
      }
    }
  }

  return group;
}
