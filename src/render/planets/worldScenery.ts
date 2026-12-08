// src/render/planets/worldScenery.ts - Authentic 1:1 PBR road-level 3D planet landmarks (zero PointLights, zero primitive cones/donuts)

import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import type { PlanetType } from '../../sim/championship';
import { toThree } from '../coords';
import {
  buildBogmirePbrProp,
  buildDrakonisPbrProp,
  buildInfernoPbrProp,
  buildNewMojavePbrProp,
  buildNhoPbrProp,
} from './planetProps';
import { buildWideFieldScenery } from './wideFieldProps';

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

/** Builds dense, unmistakable road-level 3D PBR scenery tailored to each of the 6 planets (RESEARCH.md 2.3-2.8). */
export function buildPlanetWorldScenery(planet: PlanetType, track: TrackGeometry): WorldSceneryHandle {
  const group = new THREE.Group();
  group.name = `world-scenery-${planet}`;

  // T2: Populate wide-field instanced SNES background scenery across ALL 6 planets (including Chem VI!)
  group.add(buildWideFieldScenery(planet, track));

  if (planet === 'chem6') {
    return { group, update(): void {} };
  }

  const step = Math.max(1, Math.floor(track.samples.length / 36));
  let variant = 0;

  for (let i = 0; i < track.samples.length; i += step) {
    const smp = track.samples[i]!;
    if (smp.gap) continue;
    const rightX = -Math.sin(smp.heading);
    const rightY = Math.cos(smp.heading);

    for (const side of [1, -1]) {
      const dist = 12.2 + ((variant * 2.3) % 5.5);
      const px = smp.pos.x + rightX * side * dist;
      const py = smp.pos.y + rightY * side * dist;
      if (!isClearOfRoad(track, px, py, 10.0)) continue;

      let prop: THREE.Group;
      if (planet === 'drakonis') prop = buildDrakonisPbrProp(variant);
      else if (planet === 'bogmire') prop = buildBogmirePbrProp(variant);
      else if (planet === 'newMojave') prop = buildNewMojavePbrProp(variant);
      else if (planet === 'nho') prop = buildNhoPbrProp(variant);
      else prop = buildInfernoPbrProp(variant);

      const tPos = toThree(px, py, 0);
      prop.position.set(tPos.x, tPos.y, tPos.z);
      prop.rotation.y = (variant * 1.1) % (Math.PI * 2);
      group.add(prop);
      variant += 1;
    }
  }

  return { group, update(): void {} };
}
