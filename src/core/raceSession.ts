// src/core/raceSession.ts - Rebuilds 3D race world, cars, and meshes when launching a championship race

import * as THREE from 'three';
import { getPlanetSetup, type PlanetSetup } from '../render/planetConfig';
import { buildTrackKit, buildGround, getTrackKitStyle } from '../render/trackKit';
import { buildTrackDecorations } from '../render/trackDecorations';
import { CAR_COLORS, buildCar, type CarMeshHandle } from '../render/carMesh';
import { buildHazardsFx, type HazardsFxHandle } from '../render/hazardsFx';
import { buildCombatFx, type CombatFxHandle } from '../render/combatFx';
import { createParticlesSystem, type ParticlesHandle } from '../render/particles';
import { buildPositionNumbers, type PositionNumberHandle } from '../render/positionNumbers';
import { createRace, createStartGrid, type RaceState } from '../sim/race';
import { createCombatState, type CombatState } from '../sim/combat';
import { applyCarStats } from '../sim/carStats';
import { PLANET_BOSSES, type ChampionshipState } from '../sim/championship';
import type { CarState } from '../sim/car';
import type { Renderer } from '../render/renderer';
import type { TrackGeometry } from '../sim/track';
import type { SurfaceHazard } from '../sim/hazards';

export interface RaceSessionState {
  activePlanet: string;
  track: TrackGeometry;
  hazards: SurfaceHazard[];
  planetProps: PlanetSetup['props'];
  hazardsFx: HazardsFxHandle;
  combat: CombatState;
  combatFx: CombatFxHandle;
  particles: ParticlesHandle;
  cars: CarState[];
  carMeshes: CarMeshHandle[];
  positionNumbers: PositionNumberHandle;
  race: RaceState;
  hazardCooldowns: Map<string, number>;
}

/** Clears non-light children from the Three.js scene and mounts a fresh race for the current championship planet/car. */
export function buildRaceSession(
  renderer: Renderer,
  champ: ChampionshipState,
  searchOverride?: string,
  useChampCar = true,
): RaceSessionState {
  // Remove previous world objects while keeping lights
  for (let i = renderer.scene.children.length - 1; i >= 0; i--) {
    const child = renderer.scene.children[i]!;
    if (!(child instanceof THREE.Light)) {
      renderer.scene.remove(child);
    }
  }

  const query = searchOverride ?? `?planet=${champ.planet}`;
  const setup = getPlanetSetup(query, useChampCar ? champ.raceNumber : undefined);
  const { activePlanet, track, hazards, carModels, sky, ground, props: planetProps } = setup;
  renderer.setAtmosphere(sky);
  renderer.scene.background = new THREE.Color(sky);

  const cars = createStartGrid(track);
  const boss = PLANET_BOSSES[champ.planet];
  const models = useChampCar
    ? [champ.carModel, carModels[1] ?? 'dirtDevil', carModels[2] ?? 'dirtDevil', boss.carModel]
    : carModels;
  const colors = useChampCar
    ? [champ.carColor || CAR_COLORS[0]!, CAR_COLORS[1]!, CAR_COLORS[2]!, boss.carColor]
    : CAR_COLORS;

  cars.forEach((c, i) => {
    c.model = models[i];
  });
  applyCarStats(cars, champ);

  const carMeshes = cars.map((_, i) => buildCar(colors[i] ?? CAR_COLORS[0]!, models[i] ?? 'dirtDevil'));
  const race = createRace();
  const combat = createCombatState(track);
  const hazardsFx = buildHazardsFx(hazards);
  const combatFx = buildCombatFx();
  const particles = createParticlesSystem();
  const positionNumbers = buildPositionNumbers(cars);

  renderer.scene.add(buildGround(ground));
  renderer.scene.add(buildTrackKit(track, getTrackKitStyle(activePlanet)));
  if (activePlanet === 'chem6') {
    renderer.scene.add(buildTrackDecorations(track));
  }
  if (planetProps) renderer.scene.add(planetProps.group);
  renderer.scene.add(hazardsFx.group);
  renderer.scene.add(combatFx.group);
  renderer.scene.add(particles.group);
  for (const mesh of carMeshes) renderer.scene.add(mesh.group);
  for (const sprite of positionNumbers.sprites) renderer.scene.add(sprite);
  if (renderer.getProgramCount() === 0) {
    renderer.compile();
  }

  return {
    activePlanet,
    track,
    hazards,
    planetProps,
    hazardsFx,
    combat,
    combatFx,
    particles,
    cars,
    carMeshes,
    positionNumbers,
    race,
    hazardCooldowns: new Map(),
  };
}

/** Rebuilds the active session in-place so shared debug references stay live across championship races. */
export function syncRaceSession(session: RaceSessionState, renderer: Renderer, champ: ChampionshipState): void {
  const next = buildRaceSession(renderer, champ, undefined, true);
  session.cars.splice(0, session.cars.length, ...next.cars);
  Object.assign(session.race, next.race);
  Object.assign(session.combat, next.combat);
  session.activePlanet = next.activePlanet;
  session.track = next.track;
  session.hazards = next.hazards;
  session.planetProps = next.planetProps;
  session.hazardsFx = next.hazardsFx;
  session.combatFx = next.combatFx;
  session.particles = next.particles;
  session.carMeshes = next.carMeshes;
  session.positionNumbers = next.positionNumbers;
  session.hazardCooldowns = next.hazardCooldowns;
}
