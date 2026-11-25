// src/render/planets/worldScenery.ts - Distinct, tall road-level 3D planet landmarks for all 6 worlds (zero PointLights)

import * as THREE from 'three';
import { PLATEAU_BASE } from '../../data/tuning';
import type { TrackGeometry } from '../../sim/track';
import type { PlanetType } from '../../sim/championship';
import { toThree } from '../coords';

export interface WorldSceneryHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

/** Checks that a candidate prop position (x, y) is safely clear of every road sample (including overpasses). */
function isClearOfRoad(track: TrackGeometry, x: number, y: number, minDist = 11.5): boolean {
  const minSq = minDist * minDist;
  for (let i = 0; i < track.samples.length; i += 6) {
    const p = track.samples[i]!.pos;
    const dx = p.x - x;
    const dy = p.y - y;
    if (dx * dx + dy * dy < minSq) return false;
  }
  return true;
}

function buildChem6Prop(variant: number): THREE.Group {
  const g = new THREE.Group();
  const steel = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.75, roughness: 0.35 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.5 });
  const toxic = new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x16a34a, emissiveIntensity: 1.4, roughness: 0.2 });
  const warn = new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xca8a04, emissiveIntensity: 0.6 });

  if (variant % 2 === 0) {
    // Tall smoking refinery tower with glowing toxic pipe ring
    const tower = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 2.2, 18, 8), steel);
    tower.position.y = 9;
    const collar = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.1, 1.2, 8), warn);
    collar.position.y = 14.5;
    const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.9, 6, 8), dark);
    stack.position.set(0.6, 20, 0);
    const vat = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 1.8, 3.2, 10), toxic);
    vat.position.set(-2.0, 13.5, 0.8);
    g.add(tower, collar, stack, vat);
  } else {
    // Glowing green chemical tank silo on steel legs
    const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.3, 2.3, 14, 10), dark);
    tank.position.y = 7;
    const core = new THREE.Mesh(new THREE.CylinderGeometry(2.45, 2.45, 2.8, 10), toxic);
    core.position.y = 13.5;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(2.3, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), steel);
    cap.position.y = 14;
    g.add(tank, core, cap);
  }
  return g;
}

function buildDrakonisProp(variant: number, floaters: THREE.Object3D[]): THREE.Group {
  const g = new THREE.Group();
  const crystal = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0x7e22ce, emissiveIntensity: 1.3, roughness: 0.2, metalness: 0.5 });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xc026d3, emissive: 0x86198f, emissiveIntensity: 0.9, roughness: 0.35 });
  const stemMat = new THREE.MeshStandardMaterial({ color: 0x312e81, roughness: 0.6 });
  const slime = new THREE.MeshStandardMaterial({ color: 0x4ade80, emissive: 0x22c55e, emissiveIntensity: 1.5 });

  if (variant % 2 === 0) {
    // Giant alien bioluminescent mushroom
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 1.6, 17, 7), stemMat);
    stem.position.y = 8.5;
    const cap = new THREE.Mesh(new THREE.ConeGeometry(4.4, 3.6, 8), capMat);
    cap.position.y = 17.8;
    const glow1 = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 6), slime);
    glow1.position.set(1.6, 17.5, 1.0);
    const glow2 = new THREE.Mesh(new THREE.SphereGeometry(0.45, 6, 6), slime);
    glow2.position.set(-1.5, 17.8, -0.8);
    g.add(stem, cap, glow1, glow2);
  } else {
    // Towering alien crystal cluster + floating monolith
    const spire = new THREE.Mesh(new THREE.ConeGeometry(1.9, 21, 5), crystal);
    spire.position.y = 10.5;
    spire.rotation.z = 0.12;
    const sub = new THREE.Mesh(new THREE.ConeGeometry(1.2, 16, 5), crystal);
    sub.position.set(1.9, 8, 0.8);
    sub.rotation.z = -0.22;
    const orb = new THREE.Mesh(new THREE.OctahedronGeometry(1.3, 0), slime);
    orb.position.set(0, 22.5, 0);
    floaters.push(orb);
    g.add(spire, sub, orb);
  }
  return g;
}

function buildBogmireProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const bark = new THREE.MeshStandardMaterial({ color: 0x3f2e21, roughness: 0.95 });
  const moss = new THREE.MeshStandardMaterial({ color: 0x4d7c0f, roughness: 0.85 });
  const spore = new THREE.MeshStandardMaterial({ color: 0xa3e635, emissive: 0x65a30d, emissiveIntensity: 1.3 });

  if (variant % 2 === 0) {
    // Twisted deadwood swamp tree rising above the road
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.7, 1.8, 19, 6), bark);
    trunk.position.y = 9.5;
    trunk.rotation.z = 0.1;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.65, 7, 5), bark);
    b1.position.set(2.0, 17.5, 0);
    b1.rotation.z = -0.75;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.55, 6, 5), bark);
    b2.position.set(-1.8, 16.5, 0.8);
    b2.rotation.z = 0.68;
    const canopy = new THREE.Mesh(new THREE.DodecahedronGeometry(2.8, 0), moss);
    canopy.position.set(1.2, 20, 0);
    g.add(trunk, b1, b2, canopy);
  } else {
    // Giant glowing swamp spore reeds & mossy rock
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(3.2, 0), moss);
    rock.position.y = 13.5;
    rock.scale.set(1.2, 1.8, 1.1);
    const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.5, 19, 6), bark);
    stalk.position.set(1.2, 9.5, 0.5);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(1.1, 8, 8), spore);
    bulb.position.set(1.2, 19.2, 0.5);
    g.add(rock, stalk, bulb);
  }
  return g;
}

function buildNewMojaveProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const cactus = new THREE.MeshStandardMaterial({ color: 0x15803d, roughness: 0.8 });
  const mesa = new THREE.MeshStandardMaterial({ color: 0xc2410c, roughness: 0.92 });
  const sand = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.9 });
  const bone = new THREE.MeshStandardMaterial({ color: 0xf1f5f9, roughness: 0.6 });

  if (variant % 3 === 0) {
    // Tall desert Saguaro cactus with classic side arms
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 3.6, 14, 7), sand);
    base.position.y = 7;
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.75, 8.5, 7), cactus);
    stem.position.y = 17.5;
    const armL = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 3.2, 6), cactus);
    armL.position.set(-1.3, 18.2, 0);
    armL.rotation.z = 0.45;
    const armR = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 3.0, 6), cactus);
    armR.position.set(1.3, 19.2, 0);
    armR.rotation.z = -0.45;
    g.add(base, stem, armL, armR);
  } else if (variant % 3 === 1) {
    // Layered desert sandstone mesa butte
    const m1 = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 4.4, 17, 7), mesa);
    m1.position.y = 8.5;
    const m2 = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 3.1, 4.5, 7), sand);
    m2.position.y = 18.5;
    g.add(m1, m2);
  } else {
    // Bleached giant desert skull on rock mound
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(2.5, 3.5, 14.5, 7), mesa);
    mound.position.y = 7.25;
    const skull = new THREE.Mesh(new THREE.BoxGeometry(2.8, 2.2, 3.4), bone);
    skull.position.y = 15.6;
    const hornL = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.8, 5), bone);
    hornL.position.set(-2.0, 16.4, 0);
    hornL.rotation.z = 0.9;
    const hornR = new THREE.Mesh(new THREE.ConeGeometry(0.4, 2.8, 5), bone);
    hornR.position.set(2.0, 16.4, 0);
    hornR.rotation.z = -0.9;
    g.add(mound, skull, hornL, hornR);
  }
  return g;
}

function buildNhoProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const ice = new THREE.MeshStandardMaterial({ color: 0x38bdf8, emissive: 0x0284c7, emissiveIntensity: 0.75, roughness: 0.15, metalness: 0.35 });
  const snow = new THREE.MeshStandardMaterial({ color: 0xe0f2fe, roughness: 0.5 });
  const pine = new THREE.MeshStandardMaterial({ color: 0x1e3a5f, roughness: 0.8 });

  if (variant % 2 === 0) {
    // Jagged translucent cyan glacier crystal spire
    const main = new THREE.Mesh(new THREE.ConeGeometry(2.4, 22, 5), ice);
    main.position.y = 11;
    main.rotation.z = -0.1;
    const side = new THREE.Mesh(new THREE.ConeGeometry(1.5, 17, 5), snow);
    side.position.set(-1.8, 8.5, 0.7);
    side.rotation.z = 0.25;
    g.add(main, side);
  } else {
    // Snow-capped arctic pine & frozen dome
    const base = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 3.2, 14, 7), snow);
    base.position.y = 7;
    const tier1 = new THREE.Mesh(new THREE.ConeGeometry(2.6, 4.2, 7), pine);
    tier1.position.y = 16;
    const tier2 = new THREE.Mesh(new THREE.ConeGeometry(1.9, 3.8, 7), snow);
    tier2.position.y = 18.8;
    g.add(base, tier1, tier2);
  }
  return g;
}

function buildInfernoProp(variant: number): THREE.Group {
  const g = new THREE.Group();
  const basalt = new THREE.MeshStandardMaterial({ color: 0x1c1917, roughness: 0.9, metalness: 0.25 });
  const lava = new THREE.MeshStandardMaterial({ color: 0xff4500, emissive: 0xff3300, emissiveIntensity: 1.8, roughness: 0.2 });

  if (variant % 2 === 0) {
    // Obsidian volcano cone with glowing molten lava crater
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(1.8, 4.6, 20, 7), basalt);
    cone.position.y = 10;
    const crater = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.2, 1.2, 7), lava);
    crater.position.y = 20.1;
    g.add(cone, crater);
  } else {
    // Jagged charred basalt spires with glowing magma veins
    const p1 = new THREE.Mesh(new THREE.ConeGeometry(1.8, 21, 5), basalt);
    p1.position.y = 10.5;
    const ring = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.28, 6, 10), lava);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = PLATEAU_BASE + 2.5;
    g.add(p1, ring);
  }
  return g;
}

/** Builds dense, unmistakable road-level 3D scenery tailored to each of the 6 planets. */
export function buildPlanetWorldScenery(planet: PlanetType, track: TrackGeometry): WorldSceneryHandle {
  const group = new THREE.Group();
  group.name = `world-scenery-${planet}`;
  const floaters: THREE.Object3D[] = [];

  const step = Math.max(1, Math.floor(track.samples.length / 22));
  let variant = 0;

  for (let i = 0; i < track.samples.length; i += step) {
    const smp = track.samples[i]!;
    if (smp.gap) continue;
    const rightX = -Math.sin(smp.heading);
    const rightY = Math.cos(smp.heading);

    for (const side of [1, -1]) {
      const dist = 14.5 + ((variant * 3) % 5);
      const px = smp.pos.x + rightX * side * dist;
      const py = smp.pos.y + rightY * side * dist;
      if (!isClearOfRoad(track, px, py, 11.5)) continue;

      let prop: THREE.Group;
      if (planet === 'chem6') prop = buildChem6Prop(variant);
      else if (planet === 'drakonis') prop = buildDrakonisProp(variant, floaters);
      else if (planet === 'bogmire') prop = buildBogmireProp(variant);
      else if (planet === 'newMojave') prop = buildNewMojaveProp(variant);
      else if (planet === 'nho') prop = buildNhoProp(variant);
      else prop = buildInfernoProp(variant);

      const tPos = toThree(px, py, 0);
      prop.position.set(tPos.x, tPos.y, tPos.z);
      prop.rotation.y = (variant * 1.1) % (Math.PI * 2);
      group.add(prop);
      variant += 1;
    }
  }

  return {
    group,
    update(time: number): void {
      for (let i = 0; i < floaters.length; i++) {
        const obj = floaters[i]!;
        obj.position.y = 22.5 + Math.sin(time * 2.2 + i) * 0.9;
        obj.rotation.y = time * 1.1;
      }
    },
  };
}
