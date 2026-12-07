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

/** 2. Bogmire: chunky wide silver clamp sleeve with 5 sharp radial barbed-wire spikes (zoom_snes_bogmire.png). */
export function createBogmireSpikedClampGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Thick metallic collar hugging the heavy black rail pipe (aligned along +X)
  const sleeve = new THREE.CylinderGeometry(0.58, 0.58, 1.12, 12);
  sleeve.rotateZ(Math.PI / 2);
  parts.push(prep(sleeve));

  // Raised bolted center rib
  const band = new THREE.TorusGeometry(0.6, 0.08, 6, 12);
  band.rotateY(Math.PI / 2);
  parts.push(prep(band));

  // 5 sharp metallic barbs jutting upward & outward like heavy barbed-wire spikes
  const spikeAngles = [-0.78, -0.32, 0.05, 0.45, 0.9];
  const spikeX = [-0.28, 0.24, -0.02, -0.24, 0.26];
  for (let i = 0; i < spikeAngles.length; i++) {
    const ang = spikeAngles[i]!;
    const sp = new THREE.ConeGeometry(0.13, 0.72, 6);
    sp.translate(0, 0.78, 0);
    sp.rotateX(ang);
    sp.translate(spikeX[i]!, 0, 0);
    parts.push(prep(sp));
  }

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** 3. New Mojave: large bold lime-yellow/olive beveled armored "U" pincer clamp (zoom_snes_mojave.png). */
export function createMojaveArmoredClampGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  // Bold lime-yellow armored shield plate with 2 long inward-facing notched pincer teeth
  const shape = new THREE.Shape();
  shape.moveTo(-1.05, -0.52);
  shape.lineTo(1.05, -0.52);
  shape.lineTo(1.12, 0.44);
  shape.lineTo(0.56, 0.72);  // right pincer tooth
  shape.lineTo(0.28, 0.22);  // deep inner notch
  shape.lineTo(-0.28, 0.22);
  shape.lineTo(-0.56, 0.72); // left pincer tooth
  shape.lineTo(-1.12, 0.44);
  shape.closePath();

  const topPlate = new THREE.ExtrudeGeometry(shape, {
    depth: 0.28,
    bevelEnabled: true,
    bevelThickness: 0.08,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  topPlate.rotateX(-Math.PI / 2);
  topPlate.translate(0, 0.2, 0);
  parts.push(prep(topPlate, 0xe4f224)); // bold SNES Mojave bright lime-yellow!

  // Heavy olive-green armored base block underneath
  const base = new THREE.BoxGeometry(2.15, 0.44, 1.04);
  base.translate(0, -0.04, -0.05);
  parts.push(prep(base, 0x455410));

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** 4. Nho: sleek curved glacial blue ice cornice with rounded concave arches & curved hanging fangs (zoom_snes_nho.png). */
export function createNhoIceArchGeo(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];
  const shape = new THREE.Shape();
  // Smooth scalloped ice wave arch spanning X in [-1.2, +1.2] with sharp curved icicle fang at +1.05
  shape.moveTo(-1.2, 0.24);
  shape.lineTo(1.2, 0.24);
  shape.lineTo(1.2, -0.06);
  shape.quadraticCurveTo(1.02, -0.68, 0.62, -1.08); // sleek curved icicle fang
  shape.quadraticCurveTo(0.68, -0.34, 0.28, -0.08);
  shape.quadraticCurveTo(-0.22, 0.06, -0.78, -0.14);
  shape.quadraticCurveTo(-1.05, -0.36, -1.2, -0.64);
  shape.closePath();

  const arch = new THREE.ExtrudeGeometry(shape, {
    depth: 0.68,
    bevelEnabled: true,
    bevelThickness: 0.1,
    bevelSize: 0.08,
    bevelSegments: 2,
  });
  arch.translate(0, 0, -0.34);
  parts.push(prep(arch, 0x1668e6));

  // Bright icy-cyan specular lip along the top rim edge
  const lip = new THREE.BoxGeometry(2.42, 0.14, 0.64);
  lip.translate(0, 0.26, 0);
  parts.push(prep(lip, 0x7dd3fc));

  const merged = mergeGeometries(parts, false);
  parts.forEach((p) => p.dispose());
  return merged;
}

/** 5. Inferno: massive wide curved forged-iron demonic horn on stepped dark-steel cornice with lava rim-light (zoom_snes_inferno.png). */
export function createInfernoCurvedHornGeo(): THREE.BufferGeometry {
  const cBase = new THREE.Color(0xdc2626);  // blood-red molten lava under-glow
  const cMid = new THREE.Color(0x1f2229);   // forged black-iron body
  const cTip = new THREE.Color(0xf1f5f9);   // razor-bright silver tip

  const horn = buildTaperedCurvedHorn(
    [
      new THREE.Vector3(0, -0.15, 0.36),
      new THREE.Vector3(0.06, 0.36, 0.18),
      new THREE.Vector3(0.1, 0.96, -0.08),
      new THREE.Vector3(0.12, 1.48, -0.44),
    ],
    0.66,
    0.05,
    10,
    9,
    (t) => {
      if (t < 0.45) return cBase.clone().lerp(cMid, t / 0.45);
      return cMid.clone().lerp(cTip, (t - 0.45) / 0.55);
    },
  );
  // Heavy stepped black-steel demonic cornice plinth with red lava bounce on underside
  const plinthTop = prep(new THREE.BoxGeometry(2.35, 0.36, 0.98), 0x1a1c22);
  plinthTop.translate(0, -0.14, 0.18);
  const plinthUnder = prep(new THREE.BoxGeometry(2.35, 0.28, 1.15), 0x7f1d1d);
  plinthUnder.translate(0, -0.44, 0.28);

  const merged = mergeGeometries([horn, plinthTop, plinthUnder], false);
  horn.dispose();
  plinthTop.dispose();
  plinthUnder.dispose();
  return merged;
}
