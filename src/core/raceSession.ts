// src/core/raceSession.ts - Rebuilds 3D race world, cars, and meshes when launching a championship race

import * as THREE from 'three';
import { getPlanetSetup, type PlanetSetup } from '../render/planetConfig';
import { buildTrackKit, buildGround, getTrackKitStyle } from '../render/trackKit';
import { buildTrackDecorations } from '../render/trackDecorations';
import { CAR_COLORS, buildCar, type CarMeshHandle } from '../render/carMesh';
import { buildHazardsFx, type HazardsFxHandle } from '../render/hazardsFx';
import { buildCombatFx, type CombatFxHandle } from '../render/combatFx';
import { createParticlesSystem, type ParticlesHandle } from '../render/particles';
import { createDynamicLights, type DynamicLightsHandle } from '../render/dynamicLights';
import { createWreckDebris, updateCarDamageGlow, type DebrisHandle } from '../render/carDamageFx';
import { createWeatherFx, type WeatherFxHandle } from '../render/weatherFx';
import { createBlastDecals, type DecalsHandle } from '../render/decals';
import { triggerHaptic } from './haptics';
import { getPlanetVisualProfile } from '../render/planetEnv';
import { buildPositionNumbers, type PositionNumberHandle } from '../render/positionNumbers';
import { createRace, createStartGrid, type RaceState } from '../sim/race';
import { createCombatState, type CombatState } from '../sim/combat';
import { applyCarStats, applyOnlineEqualizedStats } from '../sim/carStats';
import type { OnlineCarMode } from '../net/onlineProtocol';
import { PLANET_BOSSES, type ChampionshipState } from '../sim/championship';
import { PLAYABLE_BOSSES } from '../sim/edition2027';
import { carSpeed, type CarState } from '../sim/car';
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
  dynamicLights: DynamicLightsHandle;
  debris: DebrisHandle;
  weather: WeatherFxHandle;
  decals: DecalsHandle;
  carColors: number[];
  cars: CarState[];
  carMeshes: CarMeshHandle[];
  positionNumbers: PositionNumberHandle;
  race: RaceState;
  hazardCooldowns: Map<string, number>;
}

function disposeObject3D(obj: THREE.Object3D): void {
  obj.traverse((node) => {
    const mesh = node as THREE.Mesh;
    if (mesh.geometry && typeof mesh.geometry.dispose === 'function') {
      mesh.geometry.dispose();
    }
    const mats = mesh.material ? (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) : [];
    for (const m of mats) {
      if (m && typeof m.dispose === 'function') m.dispose();
    }
  });
}

/** Clears non-light children from the Three.js scene and mounts a fresh race for the current championship planet/car. */
export function buildRaceSession(
  renderer: Renderer,
  champ: ChampionshipState,
  searchOverride?: string,
  useChampCar = true,
  carCount: 4 | 6 = 4,
  onlineCarMode?: OnlineCarMode,
): RaceSessionState {
  // Remove & dispose previous world objects while keeping lights (prevents WebGL buffer leaks across 5+ races!)
  for (let i = renderer.scene.children.length - 1; i >= 0; i--) {
    const child = renderer.scene.children[i]!;
    if (!(child instanceof THREE.Light)) {
      renderer.scene.remove(child);
      disposeObject3D(child);
    }
  }

  const query = searchOverride ?? `?planet=${champ.planet}`;
  const setup = getPlanetSetup(query, useChampCar ? champ.raceNumber : undefined);
  const { activePlanet, track, hazards, carModels, sky, ground, props: planetProps } = setup;
  const atmosphereHaze: Record<string, number> = {
    chem6: 0x4a3810,
    drakonis: 0x160d28,
    bogmire: 0x0e2836,
    newMojave: 0x6e3614,
    nho: 0x9ec5e6,
    inferno: 0x2b0a08,
  };
  renderer.setAtmosphere(atmosphereHaze[activePlanet] ?? sky, 320, 620);
  renderer.setPlanetEnvironment(activePlanet);

  const cars = createStartGrid(track, carCount);
  const boss = PLANET_BOSSES[champ.planet];
  const extraBoss1 = PLAYABLE_BOSSES[1]!;
  const extraBoss2 = PLAYABLE_BOSSES[4]!;
  const baseModels = useChampCar
    ? [champ.carModel, carModels[1] ?? 'dirtDevil', carModels[2] ?? 'dirtDevil', boss.carModel]
    : [...carModels];
  const baseColors = useChampCar
    ? [champ.carColor || CAR_COLORS[0]!, CAR_COLORS[1]!, CAR_COLORS[2]!, boss.carColor]
    : [...CAR_COLORS];
  if (carCount >= 6) {
    baseModels.push(extraBoss1.carModel, extraBoss2.carModel);
    baseColors.push(extraBoss1.color, extraBoss2.color);
  }
  const equalModel = onlineCarMode ? (onlineCarMode === 'freeMax' ? 'havac' : onlineCarMode) : null;
  const models = equalModel ? cars.map(() => equalModel) : baseModels;
  const colors = baseColors;

  cars.forEach((c, i) => {
    c.model = models[i];
  });
  if (equalModel) {
    applyOnlineEqualizedStats(cars, equalModel, onlineCarMode === 'freeMax');
  } else {
    applyCarStats(cars, useChampCar ? champ : { ...champ, carModel: models[0] ?? champ.carModel });
  }

  const carMeshes = cars.map((_, i) => buildCar(colors[i] ?? CAR_COLORS[0]!, models[i] ?? 'dirtDevil'));
  const race = createRace();
  race.startVariant = champ.raceNumber % 2 === 1 ? 0 : 1;
  const combat = createCombatState(track);
  const hazardsFx = buildHazardsFx(hazards);
  const combatFx = buildCombatFx();
  const particles = createParticlesSystem();
  const dynamicLights = createDynamicLights();
  const q = renderer.getQuality();
  dynamicLights.setEnabled(q === 'high' || q === 'ultra' || q === 'extreme');
  const debris = createWreckDebris();
  const weather = createWeatherFx(activePlanet);
  weather.setEnabled(q === 'ultra' || q === 'extreme');
  const decals = createBlastDecals();
  const positionNumbers = buildPositionNumbers(cars);

  renderer.scene.add(buildGround(ground, activePlanet));
  renderer.scene.add(buildTrackKit(track, getTrackKitStyle(activePlanet)));
  renderer.setQuality(q);
  if (activePlanet === 'chem6') {
    renderer.scene.add(buildTrackDecorations(track));
  }
  if (planetProps) renderer.scene.add(planetProps.group);
  renderer.scene.add(hazardsFx.group);
  renderer.scene.add(combatFx.group);
  renderer.scene.add(particles.group);
  renderer.scene.add(dynamicLights.group);
  renderer.scene.add(debris.group);
  renderer.scene.add(weather.group);
  renderer.scene.add(decals.mesh);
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
    dynamicLights,
    debris,
    weather,
    decals,
    carColors: colors.slice(),
    cars,
    carMeshes,
    positionNumbers,
    race,
    hazardCooldowns: new Map(),
  };
}

/** Rebuilds the active session in-place so shared debug references stay live across championship races. */
export function syncRaceSession(
  session: RaceSessionState,
  renderer: Renderer,
  champ: ChampionshipState,
  carCount: 4 | 6 = 4,
  onlineCarMode?: OnlineCarMode,
): void {
  const next = buildRaceSession(renderer, champ, undefined, true, carCount, onlineCarMode);
  session.cars.splice(0, session.cars.length, ...next.cars);
  // Clear optional flags so stale state from previous races never leaks into the new race
  session.race.announcedTimeZone = false;
  session.race.announcedDominating = false;
  session.race.announcedLooksLost = false;
  Object.assign(session.race, next.race);
  session.combat.rapidFireCounts = undefined;
  session.combat.rapidFireTimers = undefined;
  Object.assign(session.combat, next.combat);
  session.activePlanet = next.activePlanet;
  session.track = next.track;
  session.hazards = next.hazards;
  session.planetProps = next.planetProps;
  session.hazardsFx = next.hazardsFx;
  session.combatFx = next.combatFx;
  session.particles = next.particles;
  session.dynamicLights = next.dynamicLights;
  session.debris = next.debris;
  session.weather = next.weather;
  session.decals = next.decals;
  session.carColors = next.carColors;
  session.carMeshes = next.carMeshes;
  session.positionNumbers = next.positionNumbers;
  session.hazardCooldowns = next.hazardCooldowns;
}

/** Updates dynamic lights, weather, debris, damage glow, camera-tracked shadows, and post-FX per frame. */
export function updateSessionVisuals(
  session: RaceSessionState,
  renderer: Renderer,
  focusPos: THREE.Vector3,
  dt: number,
): void {
  const player = session.cars[0]!;
  // Light up Player 1 + nearest live rival (or P2) with dynamic headlights & nitro underglow
  let nearest = session.cars[1];
  let bestDist = Infinity;
  for (let i = 1; i < session.cars.length; i++) {
    const c = session.cars[i]!;
    if (c.armor <= 0) continue;
    const d = Math.hypot(c.pos.x - player.pos.x, c.pos.y - player.pos.y);
    if (d < bestDist) { bestDist = d; nearest = c; }
  }
  const glowCars = [
    { pos: player.pos, z: player.z, heading: player.heading, isBoost: player.boostTimer > 0, alive: player.armor > 0 },
    ...(nearest ? [{ pos: nearest.pos, z: nearest.z, heading: nearest.heading, isBoost: nearest.boostTimer > 0, alive: nearest.armor > 0 }] : []),
  ];
  session.dynamicLights.updateVehiclesGlow(glowCars);
  session.dynamicLights.update(dt);
  session.debris.update(dt);
  session.weather.update(focusPos, dt);
  updateCarDamageGlow(session.carMeshes, session.cars, performance.now() / 1000);
  renderer.updateShadowFocus(focusPos);
  const spd = carSpeed(player);
  const blur = player.boostTimer > 0 ? 0.95 : Math.max(0, (spd - 26) / 22) * 0.45;
  renderer.setSpeedBlur(blur);
  renderer.updatePost(dt);
}

const PLANET_SPRAY_COLORS: Record<string, number> = {
  bogmire: 0x3b6c7a,   // swamp water / mud splash
  newMojave: 0xd97736, // ochre desert dust
  nho: 0xe0f2fe,       // pulverized snow & ice shards
  inferno: 0xff6b00,   // volcanic embers & ash
  drakonis: 0x22c55e,  // alien green slime spray
};

/** Triggers dynamic flashes, wreck debris, blast decals, haptics, impact post-FX, and planet spray. */
export function handleSessionCombatFx(
  session: RaceSessionState,
  renderer: Renderer,
  logEvent: (name: string) => void,
): void {
  const { cars, combat, particles, dynamicLights, debris, decals, carColors, activePlanet } = session;
  for (const ev of combat.events) {
    const idx = ev.carIndex ?? 0;
    const c = cars[idx]!;
    if (ev.type === 'explosion') {
      logEvent('explosion');
      particles.emitExplosion(c.pos, c.z);
      debris.emitWreck(c.pos, c.z, carColors[idx] ?? 0xef4444);
      decals.stampBlast(c.pos, c.z, 5.2);
      dynamicLights.triggerFlash(c.pos, c.z, 0xff6a00, 18, 3.2);
      renderer.iso.addTrauma(0.7);
      renderer.triggerImpact(idx === 0 ? 0.95 : 0.45);
      if (idx === 0) triggerHaptic('explosion');
    } else if (ev.type === 'hit') {
      logEvent('hit');
      particles.emitSparks(c.pos, c.z);
      decals.stampBlast(c.pos, c.z, 2.4);
      dynamicLights.triggerFlash(c.pos, c.z, 0xffdd55, 9, 7.5);
      renderer.iso.addTrauma(0.25);
      if (idx === 0) {
        renderer.triggerImpact(0.5);
        triggerHaptic('hit');
      }
    } else if (ev.type === 'weapon_fire') {
      logEvent('shot');
      particles.emitMuzzleFlash(c.pos, c.z, c.heading);
      dynamicLights.triggerFlash(c.pos, c.z, 0x38bdf8, 6.5, 11);
      if (idx === 0) triggerHaptic('fire');
    } else if (ev.type === 'mine_drop') {
      logEvent('mine');
    }
  }
  const sprayColor = PLANET_SPRAY_COLORS[activePlanet] ?? getPlanetVisualProfile(activePlanet).sprayColor;
  for (const c of cars) {
    if (c.armor <= 0) continue;
    const maxHp = Math.max(1, c.maxArmor ?? 400);
    const hpRatio = c.armor / maxHp;
    if (c.grounded) {
      const spd = Math.hypot(c.vel.x, c.vel.y);
      if (c.boostTimer > 0 || spd > 18) particles.emitExhaust(c.pos, c.z, c.heading, c.boostTimer > 0);
      // Progressive damage FX: light smoke < 60% HP, dense smoke + sparks < 30% HP ("about to blow")
      if (hpRatio < 0.6) {
        const sev = Math.min(1, (0.6 - hpRatio) / 0.55);
        particles.emitDamageSmoke(c.pos, c.z, c.heading, sev);
        if (hpRatio < 0.3 && Math.random() < 0.14) {
          particles.emitSparks(c.pos, c.z);
        }
      }
      const lat = Math.abs(-c.vel.x * Math.sin(c.heading) + c.vel.y * Math.cos(c.heading));
      if (lat > 5.5 && c.model !== 'havac') {
        particles.emitSkidMark(c.pos, c.z, c.heading);
        particles.emitSurfaceSpray(c.pos, c.z, c.heading, sprayColor);
      } else if (spd > 20 && (activePlanet === 'bogmire' || activePlanet === 'nho' || activePlanet === 'newMojave') && Math.random() < 0.25) {
        particles.emitSurfaceSpray(c.pos, c.z, c.heading, sprayColor);
      }
    }
  }
}
