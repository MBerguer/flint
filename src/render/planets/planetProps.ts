// src/render/planets/planetProps.ts - Sculpted multi-part PBR props for Drakonis, Bogmire, New Mojave, N.H.O., Inferno

import * as THREE from 'three';
import { createPlanetGroundPbr, createPlanetWallPbr } from '../planetSurfacePbr';

function tube(pts: [number, number, number][], r: number, mat: THREE.Material, segs = 12): THREE.Mesh {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, y, z]) => new THREE.Vector3(x, y, z)));
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segs, r, 7, false), mat);
}

/** Drakonis (RESEARCH 2.4): alien tentacled bio-pods & skeletal twisted alien trees (no cone mushrooms or floating cubes). */
export function buildDrakonisPbrProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const wallPbr = createPlanetWallPbr('drakonis');
  const chitin = new THREE.MeshStandardMaterial({
    color: 0x3b4468, map: wallPbr.map, normalMap: wallPbr.normalMap, roughness: 0.42, metalness: 0.45,
  });
  const tendril = new THREE.MeshStandardMaterial({ color: 0x4c1d95, roughness: 0.35, metalness: 0.25 });
  const bioGreen = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 2.2, roughness: 0.18 });
  const bioCyan = new THREE.MeshStandardMaterial({ color: 0x22d3ee, emissive: 0x06b6d4, emissiveIntensity: 2.0, roughness: 0.18 });

  if (variant % 2 === 0) {
    // Sculpted Lathe alien bio-pod with 5 curved tentacles & bioluminescent core
    const lathePts = [
      new THREE.Vector2(2.6, 0), new THREE.Vector2(2.2, 6), new THREE.Vector2(2.8, 12),
      new THREE.Vector2(1.9, 16.5), new THREE.Vector2(2.4, 18.2), new THREE.Vector2(1.2, 19.2),
    ];
    const pod = new THREE.Mesh(new THREE.LatheGeometry(lathePts, 14), chitin);
    g.add(pod);
    const core = new THREE.Mesh(new THREE.SphereGeometry(1.15, 12, 10), bioGreen);
    core.position.y = 18.4;
    g.add(core);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      g.add(tube([[ca * 1.6, 15.5, sa * 1.6], [ca * 3.1, 18.5, sa * 3.1], [ca * 2.4, 21.2, sa * 2.4]], 0.28, tendril));
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.32, 8, 6), bioCyan);
      tip.position.set(ca * 2.4, 21.3, sa * 2.4);
      g.add(tip);
    }
  } else {
    // Skeletal twisted alien tree with gnarled bifurcated limbs & glowing cyan/violet spore nodes
    g.add(tube([[0, 0, 0], [0.4, 8, -0.3], [-0.5, 16, 0.4], [0.2, 20.5, -0.2]], 0.85, chitin, 14));
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + 0.4;
      const ca = Math.cos(a), sa = Math.sin(a);
      g.add(tube([[0, 14.5 + k * 0.8, 0], [ca * 2.2, 17.8 + k * 0.5, sa * 2.2], [ca * 3.6, 19.6 + k * 0.4, sa * 3.6]], 0.32, tendril, 10));
      const node = new THREE.Mesh(new THREE.SphereGeometry(0.38, 8, 8), k % 2 === 0 ? bioCyan : bioGreen);
      node.position.set(ca * 3.6, 19.7 + k * 0.4, sa * 3.6);
      g.add(node);
    }
  }
  return g;
}

/** Bogmire (RESEARCH 2.5): gnarled swamp cypress trees with arched roots, moss ferns, hollow stumps & floating logs. */
export function buildBogmirePbrProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const wallPbr = createPlanetWallPbr('bogmire');
  const bark = new THREE.MeshStandardMaterial({
    color: 0x452d1c, map: wallPbr.map, normalMap: wallPbr.normalMap, roughness: 0.92, metalness: 0.05,
  });
  const moss = new THREE.MeshStandardMaterial({ color: 0x3f6b1e, roughness: 0.85, metalness: 0.04 });
  const fern = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.78, side: THREE.DoubleSide });

  if (variant % 2 === 0) {
    // Gnarled curved swamp cypress with buttress roots & layered weeping moss boughs
    g.add(tube([[0, 0, 0], [0.5, 7, 0.3], [-0.4, 14.5, -0.2], [0.6, 19.5, 0.4]], 0.95, bark, 14));
    for (let r = 0; r < 4; r++) {
      const a = (r / 4) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      g.add(tube([[ca * 0.6, 5.5, sa * 0.6], [ca * 1.9, 2.2, sa * 1.9], [ca * 2.8, 0, sa * 2.8]], 0.42, bark, 8));
      g.add(tube([[0.2, 16.5 + (r % 2), 0], [ca * 2.4, 18.2, sa * 2.4], [ca * 3.5, 17.0, sa * 3.5]], 0.3, bark, 8));
      // Layered drooping swamp fern fronds instead of flat icosahedron
      const frond = new THREE.Mesh(new THREE.ConeGeometry(1.5, 2.1, 7), moss);
      frond.position.set(ca * 2.6, 18.3, sa * 2.6);
      frond.scale.set(1.2, 0.55, 1.2);
      g.add(frond);
    }
  } else {
    // Broken hollow mossy swamp stump + floating half-submerged log + fern cluster
    const stumpPts = [
      new THREE.Vector2(2.8, 0), new THREE.Vector2(2.2, 5), new THREE.Vector2(1.9, 13.5), new THREE.Vector2(2.1, 15.8),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(stumpPts, 12), bark));
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.85, 7.2, 10), bark);
    log.rotation.z = Math.PI / 2;
    log.rotation.y = 0.4;
    log.position.set(2.4, 1.1, 2.2);
    g.add(log);
    for (let f = 0; f < 6; f++) {
      const a = (f / 6) * Math.PI * 2;
      const leaf = new THREE.Mesh(new THREE.ConeGeometry(0.55, 2.8, 5), fern);
      leaf.scale.set(1.0, 1.0, 0.22);
      leaf.position.set(Math.cos(a) * 1.9, 15.8, Math.sin(a) * 1.9);
      leaf.rotation.y = -a;
      leaf.rotation.x = 0.65;
      g.add(leaf);
    }
  }
  return g;
}

/** New Mojave (RESEARCH 2.6): stratified sandstone mesas, curved ribbed Saguaro cacti, and sculpted desert beast skulls. */
export function buildNewMojavePbrProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const sandPbr = createPlanetGroundPbr('newMojave');
  const rock = new THREE.MeshStandardMaterial({
    color: 0xb4531b, normalMap: sandPbr.normalMap, normalScale: new THREE.Vector2(1.4, 1.4), roughness: 0.92, metalness: 0.06,
  });
  const strata = new THREE.MeshStandardMaterial({
    color: 0x8c3b14, normalMap: sandPbr.normalMap, normalScale: new THREE.Vector2(1.6, 1.6), roughness: 0.95, metalness: 0.05,
  });
  const cactusMat = new THREE.MeshStandardMaterial({ color: 0x1f6e34, roughness: 0.78, metalness: 0.04 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xe7dfd1, roughness: 0.68, metalness: 0.05 });
  const darkSocket = new THREE.MeshStandardMaterial({ color: 0x1e1410, roughness: 0.95 });

  if (variant % 3 === 0) {
    // Stratified sandstone mesa butte (LatheGeometry stepped canyon formation)
    const mesaPts = [
      new THREE.Vector2(4.8, 0), new THREE.Vector2(4.2, 6), new THREE.Vector2(3.6, 6.6),
      new THREE.Vector2(3.5, 13), new THREE.Vector2(2.8, 14.2), new THREE.Vector2(2.6, 18.2), new THREE.Vector2(0.1, 18.5),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(mesaPts, 9), rock));
    const band = new THREE.Mesh(new THREE.CylinderGeometry(3.55, 3.65, 1.4, 9), strata);
    band.position.y = 10.5;
    g.add(band);
  } else if (variant % 3 === 1) {
    // Curved ribbed Saguaro cactus on a rocky desert outcrop (TubeGeometry arms)
    const base = new THREE.Mesh(new THREE.DodecahedronGeometry(3.1, 1), rock);
    base.scale.set(1.1, 3.2, 1.0);
    base.position.y = 7.2;
    g.add(base);
    g.add(tube([[0, 14.2, 0], [0.1, 17.8, 0], [0, 21.8, 0]], 0.62, cactusMat, 10));
    g.add(tube([[0, 16.6, 0], [-1.5, 16.9, 0.1], [-1.7, 18.6, 0.1], [-1.6, 20.2, 0.1]], 0.42, cactusMat, 10));
    g.add(tube([[0, 17.5, 0], [1.4, 17.9, -0.1], [1.6, 19.6, -0.1], [1.5, 21.0, -0.1]], 0.4, cactusMat, 10));
  } else {
    // Sculpted bleached desert beast skull (rounded cranium, snout, eye sockets, curved TubeGeometry horns — zero cubes!)
    const mound = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 1), strata);
    mound.scale.set(1.2, 3.1, 1.1);
    mound.position.y = 7.2;
    g.add(mound);
    const cranium = new THREE.Mesh(new THREE.SphereGeometry(1.55, 14, 12), bone);
    cranium.scale.set(1.05, 0.85, 1.15);
    cranium.position.set(0, 16.0, -0.2);
    g.add(cranium);
    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.15, 2.2, 10), bone);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, 15.6, 1.35);
    g.add(snout);
    for (const s of [-1, 1]) {
      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.36, 8, 8), darkSocket);
      eye.position.set(s * 0.78, 16.1, 0.85);
      g.add(eye);
      g.add(tube([[s * 1.1, 16.4, -0.2], [s * 2.5, 17.1, 0.2], [s * 3.1, 18.6, 0.7]], 0.28, bone, 10));
    }
  }
  return g;
}

/** N.H.O. (1:1 race_nho.png): detailed multi-bough snow-draped alpine pines & faceted blue-ice crystal spires on snowbanks. */
export function buildNhoPbrProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const ice = new THREE.MeshPhysicalMaterial({
    color: 0x3b9eff, emissive: 0x0c4a6e, emissiveIntensity: 0.28,
    roughness: 0.08, metalness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.06, flatShading: true,
  });
  const snowMound = new THREE.MeshStandardMaterial({ color: 0xebf5fd, roughness: 0.88, metalness: 0.03 });
  const bark = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.94 });
  const pineDark = new THREE.MeshStandardMaterial({ color: 0x14532d, roughness: 0.84, flatShading: true });
  const pineMid = new THREE.MeshStandardMaterial({ color: 0x166534, roughness: 0.82, flatShading: true });

  // Soft sculpted snowdrift mound base (never a dark grey pillar)
  const drift = new THREE.Mesh(new THREE.SphereGeometry(3.4, 12, 8), snowMound);
  drift.scale.set(1.25, 0.75, 1.15);
  drift.position.y = 1.6;
  g.add(drift);

  if (variant % 2 === 0) {
    // Detailed snow-covered evergreen pine: irregular layered drooping boughs with fluffy snow caps (matches race_nho.png!)
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.58, 12.5, 8), bark);
    trunk.position.y = 7.8;
    g.add(trunk);

    const boughGeo = new THREE.DodecahedronGeometry(1.0, 0);
    for (let layer = 0; layer < 5; layer++) {
      const y = 6.2 + layer * 2.1;
      const ringR = 2.6 - layer * 0.42;
      const boughs = Math.max(4, 7 - layer);
      for (let b = 0; b < boughs; b++) {
        const a = (b / boughs) * Math.PI * 2 + layer * 0.55;
        const ca = Math.cos(a), sa = Math.sin(a);
        // Dark green pine foliage cluster
        const leaf = new THREE.Mesh(boughGeo, b % 2 === 0 ? pineDark : pineMid);
        leaf.position.set(ca * ringR * 0.72, y, sa * ringR * 0.72);
        leaf.scale.set(1.25 - layer * 0.14, 0.58, 1.15 - layer * 0.12);
        leaf.rotation.set(0.32 * sa, a, -0.32 * ca);
        g.add(leaf);
        // Fluffy white snow cap resting on top of each pine bough
        const snowCap = new THREE.Mesh(boughGeo, snowMound);
        snowCap.position.set(ca * ringR * 0.68, y + 0.48, sa * ringR * 0.68);
        snowCap.scale.set(1.02 - layer * 0.12, 0.36, 0.94 - layer * 0.1);
        snowCap.rotation.set(0.24 * sa, a, -0.24 * ca);
        g.add(snowCap);
      }
    }
    const crown = new THREE.Mesh(boughGeo, snowMound);
    crown.position.y = 16.4;
    crown.scale.set(0.65, 1.15, 0.65);
    g.add(crown);
  } else {
    // Faceted translucent glacial blue-ice crystal spires erupting from a sculpted snowdrift (matches race_nho.png!)
    const specs: [number, number, number, number, number, number][] = [
      [0, 8.8, 0, 1.55, 14.5, -0.1],
      [-1.7, 6.8, 0.9, 1.1, 10.5, 0.24],
      [1.6, 6.5, -0.8, 0.98, 9.6, -0.28],
      [0.4, 5.4, 1.4, 0.82, 7.8, 0.16],
    ];
    for (const [x, y, z, r, h, tilt] of specs) {
      const prism = new THREE.Mesh(new THREE.CylinderGeometry(r * 0.16, r, h, 6), ice);
      prism.position.set(x, y, z);
      prism.rotation.z = tilt;
      g.add(prism);
    }
  }
  return g;
}

/** Inferno (RESEARCH 2.8): fractured hexagonal basalt volcanic pillars & glowing magma vents (ZERO floating orange torus donuts). */
export function buildInfernoPbrProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const wallPbr = createPlanetWallPbr('inferno');
  const basalt = new THREE.MeshStandardMaterial({
    color: 0x1d1716, map: wallPbr.map, normalMap: wallPbr.normalMap,
    emissive: 0xff3b00, emissiveMap: wallPbr.emissiveMap, emissiveIntensity: 1.5,
    roughness: 0.85, metalness: 0.22,
  });
  const magma = new THREE.MeshStandardMaterial({
    color: 0xff6a00, emissive: 0xff3d00, emissiveIntensity: 3.0, roughness: 0.2,
  });

  if (variant % 2 === 0) {
    // Clustered hexagonal columnar basalt pillars with molten magma fissures
    const cols: [number, number, number, number][] = [
      [0, 10.8, 0, 21.6], [-1.7, 8.8, 0.9, 17.6], [1.6, 9.4, -0.8, 18.8], [0.4, 7.6, 1.5, 15.2],
    ];
    for (const [x, y, z, h] of cols) {
      const col = new THREE.Mesh(new THREE.CylinderGeometry(1.15, 1.38, h, 6), basalt);
      col.position.set(x, y, z);
      g.add(col);
    }
    const emberCore = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.85, 1.2, 6), magma);
    emberCore.position.set(0, 21.7, 0);
    g.add(emberCore);
  } else {
    // Sculpted obsidian volcanic vent chimney with glowing lava caldera & fissure cracks
    const ventPts = [
      new THREE.Vector2(4.4, 0), new THREE.Vector2(3.4, 7), new THREE.Vector2(2.6, 14),
      new THREE.Vector2(2.1, 18.5), new THREE.Vector2(1.5, 19.6),
    ];
    g.add(new THREE.Mesh(new THREE.LatheGeometry(ventPts, 10), basalt));
    const caldera = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 8), magma);
    caldera.scale.set(1, 0.42, 1);
    caldera.position.y = 19.4;
    g.add(caldera);
    // Rising molten lava fissure veins along the chimney side
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const ca = Math.cos(a), sa = Math.sin(a);
      g.add(tube([[ca * 2.5, 13.2, sa * 2.5], [ca * 2.1, 16.4, sa * 2.1], [ca * 1.6, 19.2, sa * 1.6]], 0.16, magma, 8));
    }
  }
  return g;
}
