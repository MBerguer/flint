import * as THREE from 'three';
import type { TrackGeometry } from '../sim/track';
import { buildTrackFromSpec } from '../sim/trackGrid';
import { CHEM6_1 } from '../data/tracks/chem6-1';
import { buildDrakonisTrack1, createDrakonis1Hazards } from '../data/tracks/drakonis-1';
import { buildBogmireTrack1, createBogmire1Hazards } from '../data/tracks/bogmire-1';
import { buildNewMojaveTrack1, createNewMojave1Hazards } from '../data/tracks/newMojave-1';
import { buildNhoTrack1, createNho1Hazards } from '../data/tracks/nho-1';
import { buildInfernoTrack1, createInferno1Hazards } from '../data/tracks/inferno-1';
import { type SurfaceHazard } from '../sim/hazards';
import type { CarModelType } from './carMesh';
import type { PlateauStyle } from './plateauMesh';

import {
  CHEM6_PALETTE,
  buildChem6Props,
  createChem6RoadTexture,
} from './planets/chem6';
import {
  DRAKONIS_PALETTE,
  buildDrakonisProps,
  createDrakonisRoadTexture,
} from './planets/drakonis';
import {
  BOGMIRE_PALETTE,
  buildBogmireProps,
  createBogmireRoadTexture,
} from './planets/bogmire';
import {
  NEW_MOJAVE_PALETTE,
  buildNewMojaveProps,
  createNewMojaveRoadTexture,
} from './planets/newMojave';
import {
  NHO_PALETTE,
  buildNhoProps,
  createNhoRoadTexture,
} from './planets/nho';
import {
  INFERNO_PALETTE,
  buildInfernoProps,
  createInfernoRoadTexture,
} from './planets/inferno';

export interface PlanetSetup {
  activePlanet: string;
  track: TrackGeometry;
  hazards: SurfaceHazard[];
  carModels: CarModelType[];
  sky: number;
  ground: number;
  plateau: PlateauStyle;
  props?: { group: THREE.Group; update(time: number, dt: number): void };
}

export function getPlanetSetup(search: string): PlanetSetup {
  const isInferno = search.includes('planet=inferno');
  const isNho = search.includes('planet=nho');
  const isMojave = search.includes('planet=mojave') || search.includes('planet=new-mojave');
  const isBogmire = search.includes('planet=bogmire');
  const isDrakonis = search.includes('planet=drakonis');

  let activePlanet = 'chem6';
  let track: TrackGeometry = buildTrackFromSpec(CHEM6_1);
  let hazards: SurfaceHazard[] = [];
  let carModels: CarModelType[] = ['dirtDevil', 'dirtDevil', 'dirtDevil', 'marauder'];
  let palette: { sky: number; ground: number; road: number; edge: number; cliff: number; railAccent: number } = CHEM6_PALETTE;
  let roadMap: THREE.CanvasTexture = createChem6RoadTexture();
  let props: { group: THREE.Group; update(time: number, dt: number): void } | undefined;

  if (isInferno) {
    activePlanet = 'inferno';
    track = buildInfernoTrack1();
    hazards = createInferno1Hazards(track);
    carModels = ['havac', 'havac', 'havac', 'havac'];
    palette = INFERNO_PALETTE;
    roadMap = createInfernoRoadTexture();
    props = buildInfernoProps(track);
  } else if (isNho) {
    activePlanet = 'nho';
    track = buildNhoTrack1();
    hazards = createNho1Hazards(track);
    carModels = ['havac', 'havac', 'battleTrak', 'airBlade'];
    palette = NHO_PALETTE;
    roadMap = createNhoRoadTexture();
    props = buildNhoProps(track);
  } else if (isMojave) {
    activePlanet = 'newMojave';
    track = buildNewMojaveTrack1();
    hazards = createNewMojave1Hazards(track);
    carModels = ['battleTrak', 'battleTrak', 'airBlade', 'marauder'];
    palette = NEW_MOJAVE_PALETTE;
    roadMap = createNewMojaveRoadTexture();
    props = buildNewMojaveProps(track);
  } else if (isBogmire) {
    activePlanet = 'bogmire';
    track = buildBogmireTrack1();
    hazards = createBogmire1Hazards(track);
    carModels = ['battleTrak', 'battleTrak', 'dirtDevil', 'marauder'];
    palette = BOGMIRE_PALETTE;
    roadMap = createBogmireRoadTexture();
    props = buildBogmireProps(track);
  } else if (isDrakonis) {
    activePlanet = 'drakonis';
    track = buildDrakonisTrack1();
    hazards = createDrakonis1Hazards(track);
    carModels = ['airBlade', 'airBlade', 'dirtDevil', 'marauder'];
    palette = DRAKONIS_PALETTE;
    roadMap = createDrakonisRoadTexture();
    props = buildDrakonisProps(track);
  } else {
    props = buildChem6Props(track);
  }

  const plateau: PlateauStyle = {
    road: palette.road,
    edge: palette.edge,
    railHeight: 0.6,
    cliff: palette.cliff,
    railAccent: palette.railAccent,
    roadMap,
  };

  return {
    activePlanet,
    track,
    hazards,
    carModels,
    sky: palette.sky,
    ground: palette.ground,
    plateau,
    props,
  };
}
