// src/render/kits/railMeshes.ts - Sculpted composite 3D rail geometries matching 2x SNES close-ups (1 draw call each)
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/** Normalizes a geometry to non-indexed with position+normal (+ optional vertex color) for safe merging. */
function prep(geo: THREE.BufferGeometry, colorHex?: number): THREE.BufferGeometry {
  const g = geo.index ? geo.toNonIndexed() : geo.clone();
  g.deleteAttribute('uv');
  if (!g.getAttribute('normal')) g.computeVertexNormals();
  if (colorHex !== undefined) {
    const count = g.getAttribute('position').count;
    const col = new THREE.Color(colorHex);
    const arr = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      arr[i * 3] = col.r;
      arr[i * 3 + 1] = col.g;
      arr[i * 3 + 2] = col.b;
    }
    g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  }
  return g;
}

/** Builds a tapered curved organic horn/claw tube along a 3D CatmullRomCurve3 with optional gradient vertex colors. */
function buildTaperedCurvedHorn(
  pts: THREE.Vector3[],
  rStart: number,
  rEnd: number,
  tubularSegs: number,
  radialSegs: number,
  colorFn?: (t: number) => THREE.Color,
): THREE.BufferGeometry {
  const curve = new THREE.CatmullRomCurve3(pts);
  const frames = curve.computeFrenetFrames(tubularSegs, false);
  const positions: number[] = [];
  const colors: number[] = [];
  const ringPts: THREE.Vector3[][] = [];

  for (let i = 0; i <= tubularSegs; i++) {
    const t = i / tubularSegs;
    const center = curve.getPointAt(t);
    const N = frames.normals[i]!;
    const B = frames.binormals[i]!;
    // Smooth tapered radius profile (thick at root, sharp claw tip)
    const r = rStart * (1 - t) ** 0.72 + rEnd * t;
    const ring: THREE.Vector3[] = [];
    for (let j = 0; j < radialSegs; j++) {
      const a = (j / radialSegs) * Math.PI * 2;
      const cos = Math.cos(a);
      const sin = Math.sin(a);
      ring.push(
        new THREE.Vector3(
          center.x + r * (cos * N.x + sin * B.x),
          center.y + r * (cos * N.y + sin * B.y),
          center.z + r * (cos * N.z + sin * B.z),
        ),
      );
    }
    ringPts.push(ring);
  }

  const pushTri = (a: THREE.Vector3, b: THREE.Vector3, c: THREE.Vector3, ca?: THREE.Color, cb?: THREE.Color, cc?: THREE.Color) => {
    positions.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    if (ca && cb && cc) colors.push(ca.r, ca.g, ca.b, cb.r, cb.g, cb.b, cc.r, cc.g, cc.b);
  };

  for (let i = 0; i < tubularSegs; i++) {
    const r0 = ringPts[i]!;
    const r1 = ringPts[i + 1]!;
    const c0 = colorFn ? colorFn(i / tubularSegs) : undefined;
    const c1 = colorFn ? colorFn((i + 1) / tubularSegs) : undefined;
    for (let j = 0; j < radialSegs; j++) {
      const jn = (j + 1) % radialSegs;
      pushTri(r0[j]!, r1[j]!, r1[jn]!, c0, c1, c1);
      pushTri(r0[j]!, r1[jn]!, r0[jn]!, c0, c1, c0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  if (colorFn) geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.computeVertexNormals();
  return geo;
}

/** 1. Drakonis: chunky segmented biomechanical vertebra tube + GIANT hanging curved dragon claw (zoom_snes_drakonis.png). */
export function createDrakonisRailGeo(withClaw: boolean): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Thick chunky organic spine tube (aligned along +X) with dark base & bright lavender-purple dorsal ridge
  const spine = new THREE.CylinderGeometry(0.56, 0.52, 2.5, 10);
  spine.rotateZ(Math.PI / 2);
  parts.push(prep(spine, 0x4c1d7a));

  // 3 bulky organic vertebra rings wrapping the spine
  for (const x of [-0.78, 0, 0.78]) {
    const ring = new THREE.TorusGeometry(0.58, 0.17, 7, 12);
    ring.rotateY(Math.PI / 2);
    ring.translate(x, 0.04, 0);
    parts.push(prep(ring, 0x9333ea));
  }

  // GIANT curved dragon claw / fang hooking outward (+Z) & downward (-Y) with dramatic SNES specular gradient
  if (withClaw) {
    const cRoot = new THREE.Color(0xc084fc); // bright lilac specular shoulder
    const cMid = new THREE.Color(0x581c87);  // deep visceral purple body
    const cTip = new THREE.Color(0x160728);  // dark shadowed claw tip
    const claw = buildTaperedCurvedHorn(
      [
        new THREE.Vector3(0, 0.24, 0.16),
        new THREE.Vector3(0.12, 0.58, 0.72),
        new THREE.Vector3(0.22, -0.05, 1.38),
        new THREE.Vector3(0.24, -1.25, 1.24),
      ],
      0.56,
      0.06,
      10,
      9,
      (t) => (t < 0.35 ? cRoot.clone().lerp(cMid, t / 0.35) : cMid.clone().lerp(cTip, (t - 0.35) / 0.65)),
    );
    parts.push(prep(claw));
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** 2. Bogmire: wide silver cylindrical clamp sleeve with 4 radial barbed-wire metal spikes (zoom_snes_bogmire.png). */
export function createBogmireSpikedClampGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Wide metallic collar hugging the black rail pipe (aligned along +X)
  const sleeve = new THREE.CylinderGeometry(0.46, 0.46, 0.92, 12);
  sleeve.rotateZ(Math.PI / 2);
  parts.push(prep(sleeve));

  // Raised center bolt band
  const band = new THREE.TorusGeometry(0.47, 0.07, 6, 12);
  band.rotateY(Math.PI / 2);
  parts.push(prep(band));

  // 4 sharp metallic barbs jutting upward & outward in a barbed-wire crown
  const spikeAngles = [-0.65, -0.15, 0.35, 0.85];
  const spikeX = [-0.22, 0.18, -0.16, 0.24];
  for (let i = 0; i < spikeAngles.length; i++) {
    const ang = spikeAngles[i]!;
    const sp = new THREE.ConeGeometry(0.11, 0.58, 6);
    sp.translate(0, 0.62, 0);
    sp.rotateX(ang);
    sp.translate(spikeX[i]!, 0, 0);
    parts.push(prep(sp));
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** 3. New Mojave: lime-yellow/olive beveled armored "U" pincer clamp with inner teeth (zoom_snes_mojave.png). */
export function createMojaveArmoredClampGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Top lime-yellow armored shield plate with 2 inward-facing notched pincer teeth
  const shape = new THREE.Shape();
  shape.moveTo(-0.78, -0.42);
  shape.lineTo(0.78, -0.42);
  shape.lineTo(0.86, 0.36);
  shape.lineTo(0.42, 0.52);  // right pincer tooth
  shape.lineTo(0.24, 0.18);  // inner notch
  shape.lineTo(-0.24, 0.18);
  shape.lineTo(-0.42, 0.52); // left pincer tooth
  shape.lineTo(-0.86, 0.36);
  shape.closePath();

  const topPlate = new THREE.ExtrudeGeometry(shape, {
    depth: 0.22,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 2,
  });
  topPlate.rotateX(-Math.PI / 2);
  topPlate.translate(0, 0.16, 0);
  parts.push(prep(topPlate, 0xd9e824)); // iconic SNES Mojave lime-yellow top!

  // Darker olive-green armored base block underneath
  const base = new THREE.BoxGeometry(1.66, 0.34, 0.84);
  base.translate(0, -0.02, -0.04);
  parts.push(prep(base, 0x556414));

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** 4. Nho: scalloped glacial ice arch cornice with hanging curved icicle fang (zoom_snes_nho.png). */
export function createNhoIceArchGeo(): THREE.BufferGeometry {
  const shape = new THREE.Shape();
  // Scalloped icy arch spanning X in [-1.15, +1.15], with downward-curving icicle fang at +1.15
  shape.moveTo(-1.15, 0.35);
  shape.lineTo(1.15, 0.35);
  shape.lineTo(1.15, -0.15);
  shape.quadraticCurveTo(0.95, -0.95, 0.55, -1.35); // sharp curved icicle fang hanging down!
  shape.quadraticCurveTo(0.65, -0.55, 0.35, -0.15);
  shape.quadraticCurveTo(0.0, 0.05, -0.45, -0.15);
  shape.quadraticCurveTo(-0.85, -0.45, -1.15, -0.85);
  shape.closePath();

  const arch = new THREE.ExtrudeGeometry(shape, {
    depth: 0.58,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.07,
    bevelSegments: 2,
  });
  arch.translate(0, 0, -0.29);
  return prep(arch);
}

/** 5. Inferno: wide curved iron claw/horn with vertex-colored red lava under-glow & silver tip (zoom_snes_inferno.png). */
export function createInfernoCurvedHornGeo(): THREE.BufferGeometry {
  const cBase = new THREE.Color(0xc81e1e);  // blood-red lava rim light at root
  const cMid = new THREE.Color(0x23252c);   // forged dark iron body
  const cTip = new THREE.Color(0xe5e7eb);   // bright metallic silver razor tip

  const horn = buildTaperedCurvedHorn(
    [
      new THREE.Vector3(0, -0.18, 0.25),
      new THREE.Vector3(0.05, 0.22, 0.14),
      new THREE.Vector3(0.08, 0.68, -0.05),
      new THREE.Vector3(0.1, 1.06, -0.32),
    ],
    0.46,
    0.04,
    10,
    8,
    (t) => {
      if (t < 0.42) return cBase.clone().lerp(cMid, t / 0.42);
      return cMid.clone().lerp(cTip, (t - 0.42) / 0.58);
    },
  );
  // Dark iron mounting base plate under the horn
  const plinth = prep(new THREE.BoxGeometry(1.15, 0.32, 0.72), 0x3b1212);
  plinth.translate(0, -0.18, 0.12);

  const merged = mergeGeometries([horn, plinth], false);
  horn.dispose();
  plinth.dispose();
  return merged;
}
