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

import {
  CHEM6_PALETTE,
  buildChem6Props,
} from './planets/chem6';
import {
  DRAKONIS_PALETTE,
  buildDrakonisProps,
} from './planets/drakonis';
import {
  BOGMIRE_PALETTE,
  buildBogmireProps,
} from './planets/bogmire';
import {
  NEW_MOJAVE_PALETTE,
  buildNewMojaveProps,
} from './planets/newMojave';
import {
  NHO_PALETTE,
  buildNhoProps,
} from './planets/nho';
import {
  INFERNO_PALETTE,
  buildInfernoProps,
} from './planets/inferno';

export interface PlanetSetup {
  activePlanet: string;
  track: TrackGeometry;
  hazards: SurfaceHazard[];
  carModels: CarModelType[];
  sky: number;
  ground: number;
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
  let palette = CHEM6_PALETTE;
  let props: { group: THREE.Group; update(time: number, dt: number): void } | undefined;

  if (isInferno) {
    activePlanet = 'inferno';
    track = buildInfernoTrack1();
    hazards = createInferno1Hazards(track);
    carModels = ['havac', 'havac', 'havac', 'havac'];
    palette = INFERNO_PALETTE;
    props = buildInfernoProps(track);
  } else if (isNho) {
    activePlanet = 'nho';
    track = buildNhoTrack1();
    hazards = createNho1Hazards(track);
    carModels = ['havac', 'havac', 'battleTrak', 'airBlade'];
    palette = NHO_PALETTE;
    props = buildNhoProps(track);
  } else if (isMojave) {
    activePlanet = 'newMojave';
    track = buildNewMojaveTrack1();
    hazards = createNewMojave1Hazards(track);
    carModels = ['battleTrak', 'battleTrak', 'airBlade', 'marauder'];
    palette = NEW_MOJAVE_PALETTE;
    props = buildNewMojaveProps(track);
  } else if (isBogmire) {
    activePlanet = 'bogmire';
    track = buildBogmireTrack1();
    hazards = createBogmire1Hazards(track);
    carModels = ['battleTrak', 'battleTrak', 'dirtDevil', 'marauder'];
    palette = BOGMIRE_PALETTE;
    props = buildBogmireProps(track);
  } else if (isDrakonis) {
    activePlanet = 'drakonis';
    track = buildDrakonisTrack1();
    hazards = createDrakonis1Hazards(track);
    carModels = ['airBlade', 'airBlade', 'dirtDevil', 'marauder'];
    palette = DRAKONIS_PALETTE;
    props = buildDrakonisProps(track);
  } else {
    props = buildChem6Props(track);
  }

  return {
    activePlanet,
    track,
    hazards,
    carModels,
    sky: palette.sky,
    ground: palette.ground,
    props,
  };
}
