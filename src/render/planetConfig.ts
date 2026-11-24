import * as THREE from 'three';
import type { TrackGeometry } from '../sim/track';
import { getTrackForRace, getTrackIndexForRace, getHazardsForTrack } from '../data/tracks/allTracks';
import type { PlanetType } from '../sim/championship';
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

export function getPlanetSetup(search: string, raceNumberOverride?: number): PlanetSetup {
  const isInferno = search.includes('planet=inferno');
  const isNho = search.includes('planet=nho');
  const isMojave = search.includes('planet=mojave') || search.includes('planet=new-mojave') || search.includes('planet=newMojave');
  const isBogmire = search.includes('planet=bogmire');
  const isDrakonis = search.includes('planet=drakonis');

  let activePlanet: PlanetType = 'chem6';
  let carModels: CarModelType[] = ['dirtDevil', 'dirtDevil', 'dirtDevil', 'marauder'];
  let palette = CHEM6_PALETTE;

  if (isInferno) {
    activePlanet = 'inferno';
    carModels = ['havac', 'havac', 'havac', 'havac'];
    palette = INFERNO_PALETTE;
  } else if (isNho) {
    activePlanet = 'nho';
    carModels = ['havac', 'havac', 'battleTrak', 'airBlade'];
    palette = NHO_PALETTE;
  } else if (isMojave) {
    activePlanet = 'newMojave';
    carModels = ['battleTrak', 'battleTrak', 'airBlade', 'marauder'];
    palette = NEW_MOJAVE_PALETTE;
  } else if (isBogmire) {
    activePlanet = 'bogmire';
    carModels = ['battleTrak', 'battleTrak', 'dirtDevil', 'marauder'];
    palette = BOGMIRE_PALETTE;
  } else if (isDrakonis) {
    activePlanet = 'drakonis';
    carModels = ['airBlade', 'airBlade', 'dirtDevil', 'marauder'];
    palette = DRAKONIS_PALETTE;
  }

  const raceMatch = search.match(/(?:race|track)=(\d+)/);
  const raceNumber = raceNumberOverride ?? (raceMatch ? parseInt(raceMatch[1]!, 10) : 1);
  const track: TrackGeometry = getTrackForRace(activePlanet, raceNumber);
  const trackIdx = getTrackIndexForRace(activePlanet, raceNumber);
  const hazards: SurfaceHazard[] = getHazardsForTrack(activePlanet, trackIdx, track);

  let props: { group: THREE.Group; update(time: number, dt: number): void } | undefined;
  if (activePlanet === 'inferno') {
    props = buildInfernoProps(track);
  } else if (activePlanet === 'nho') {
    props = buildNhoProps(track);
  } else if (activePlanet === 'newMojave') {
    props = buildNewMojaveProps(track);
  } else if (activePlanet === 'bogmire') {
    props = buildBogmireProps(track);
  } else if (activePlanet === 'drakonis') {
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
