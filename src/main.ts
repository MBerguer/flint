import { FixedLoop } from './core/loop';
import { KeyboardInput } from './core/input';
import { buildTrackFromSpec } from './sim/trackGrid';
import { CHEM6_1 } from './data/tracks/chem6-1';
import { Renderer } from './render/renderer';
import { buildPlateau, buildGround, type PlateauStyle } from './render/plateauMesh';
import { buildTrackMesh } from './render/trackMesh';
import { CAR_COLORS, buildCar, updateCar, type CarMeshHandle, type CarModelType } from './render/carMesh';
import { buildShowroom, type ShowroomHandle } from './render/showroom';
import {
  CHEM6_PALETTE,
  buildChem6Props,
  createChem6RoadTexture,
  type Chem6PropsHandle,
} from './render/planets/chem6';
import {
  DRAKONIS_PALETTE,
  buildDrakonisProps,
  createDrakonisRoadTexture,
  type DrakonisPropsHandle,
} from './render/planets/drakonis';
import {
  BOGMIRE_PALETTE,
  buildBogmireProps,
  createBogmireRoadTexture,
  type BogmirePropsHandle,
} from './render/planets/bogmire';
import {
  NEW_MOJAVE_PALETTE,
  buildNewMojaveProps,
  createNewMojaveRoadTexture,
  type NewMojavePropsHandle,
} from './render/planets/newMojave';
import {
  NHO_PALETTE,
  buildNhoProps,
  createNhoRoadTexture,
  type NhoPropsHandle,
} from './render/planets/nho';
import { buildDrakonisTrack1, createDrakonis1Hazards } from './data/tracks/drakonis-1';
import { buildBogmireTrack1, createBogmire1Hazards } from './data/tracks/bogmire-1';
import { buildNewMojaveTrack1, createNewMojave1Hazards } from './data/tracks/newMojave-1';
import { buildNhoTrack1, createNho1Hazards } from './data/tracks/nho-1';
import { stepHazards, type SurfaceHazard } from './sim/hazards';
import { buildHazardsFx, type HazardsFxHandle } from './render/hazardsFx';
import type { SimEvent } from './sim/events';
import * as THREE from 'three';
import { toThree } from './render/coords';
import { carSpeed, type CarState } from './sim/car';
import { NO_INPUT, type InputState } from './sim/types';
import { createRace, createStartGrid, stepRace, placeOf, type RacePhase, type RaceState } from './sim/race';
import { pixelStats, probePixels, type DebugApi } from './debug';
import { createMinimap, drawMinimap } from './ui/minimap';
import { createResultsOverlay } from './ui/results';
import { createCombatState, stepCombat, type CombatState } from './sim/combat';
import { buildCombatFx, type CombatFxHandle } from './render/combatFx';
import { createHud, type HudHandle } from './ui/hud';
import { buildPositionNumbers, updatePositionNumbers, type PositionNumberHandle } from './render/positionNumbers';
import { autopilotInput } from './sim/ai';
import { AudioSystem } from './audio/audioSystem';
import { createOptionsOverlay, type OptionsHandle } from './ui/options';
import { createChampionship, applyRaceFinishing, type ChampionshipState } from './sim/championship';
import { ScreenManager, type ScreenName } from './ui/screens';

const errors: string[] = [];
window.addEventListener('error', (e) => errors.push(String(e.message)));
window.addEventListener('unhandledrejection', (e) => errors.push(String(e.reason)));
const origError = console.error.bind(console);
console.error = (...args: unknown[]) => {
  errors.push(args.map(String).join(' '));
  origError(...args);
};

const container = document.getElementById('app')!;
const renderer = new Renderer(container);
const input = new KeyboardInput();
const isDrakonis = window.location.search.includes('planet=drakonis');
const isBogmire = window.location.search.includes('planet=bogmire');
const isMojave = window.location.search.includes('planet=mojave') || window.location.search.includes('planet=new-mojave');
const isNho = window.location.search.includes('planet=nho');
const activePlanet = isNho
  ? 'nho'
  : (isMojave ? 'newMojave' : (isBogmire ? 'bogmire' : (isDrakonis ? 'drakonis' : 'chem6')));
const track = isNho
  ? buildNhoTrack1()
  : (isMojave
    ? buildNewMojaveTrack1()
    : (isBogmire
      ? buildBogmireTrack1()
      : (isDrakonis ? buildDrakonisTrack1() : buildTrackFromSpec(CHEM6_1))));
const hazards: SurfaceHazard[] = isNho
  ? createNho1Hazards(track)
  : (isMojave
    ? createNewMojave1Hazards(track)
    : (isBogmire
      ? createBogmire1Hazards(track)
      : (isDrakonis ? createDrakonis1Hazards(track) : [])));
const hazardsFx: HazardsFxHandle = buildHazardsFx(hazards);
const hazardCooldowns = new Map<string, number>();
const hazardEvents: SimEvent[] = [];

const cars: CarState[] = createStartGrid(track);
const player: CarState = cars[0]!;
const CAR_MODELS: CarModelType[] = isNho
  ? ['havac', 'havac', 'battleTrak', 'airBlade']
  : (isMojave
    ? ['battleTrak', 'battleTrak', 'airBlade', 'marauder']
    : (isBogmire
      ? ['battleTrak', 'battleTrak', 'dirtDevil', 'marauder']
      : (isDrakonis ? ['airBlade', 'airBlade', 'dirtDevil', 'marauder'] : ['dirtDevil', 'dirtDevil', 'dirtDevil', 'marauder'])));
cars.forEach((c, i) => {
  c.model = CAR_MODELS[i];
});
const carMeshes: CarMeshHandle[] = cars.map((_, i) =>
  buildCar(CAR_COLORS[i] ?? CAR_COLORS[0]!, CAR_MODELS[i] ?? 'dirtDevil'),
);
const race: RaceState = createRace();
const minimap = createMinimap(document.getElementById('ui')!);
const champ: ChampionshipState = createChampionship();
const isFlow = window.location.search.includes('flow=1');

const results = createResultsOverlay(document.getElementById('ui')!, () => {
  const place = placeOf(cars, 0);
  const prize = [10000, 7000, 4000, 0][place - 1] ?? 0;
  applyRaceFinishing(champ, place, prize);
  screenManager.setScreen('hub');
});
const positionNumbers: PositionNumberHandle = buildPositionNumbers(cars);

/** Task T015: the debug API toggles the scripted player autopilot that runs a full race to the results overlay. */
let autopilotEnabled = false;

const isShowroom = window.location.search.includes('showroom=1');
let showroom: ShowroomHandle | undefined;
let chemProps: Chem6PropsHandle | undefined;
let drakonisProps: DrakonisPropsHandle | undefined;
let bogmireProps: BogmirePropsHandle | undefined;
let mojaveProps: NewMojavePropsHandle | undefined;
let nhoProps: NhoPropsHandle | undefined;

const combat: CombatState = createCombatState(track);
const combatFx: CombatFxHandle = buildCombatFx();
const hud: HudHandle = createHud(document.getElementById('ui')!);
const audio = new AudioSystem();
const optionsOverlay: OptionsHandle = createOptionsOverlay(document.getElementById('ui')!, audio);

const screenManager = new ScreenManager(document.getElementById('ui')!, champ, {
  onStartRace() {
    screenManager.setScreen('race');
  },
  onOptions() {
    optionsOverlay.open();
  },
});

if (isFlow) {
  screenManager.setScreen('title');
} else {
  screenManager.setScreen('race');
}

window.addEventListener('click', () => audio.startMusic(), { once: true });
window.addEventListener('keydown', () => audio.startMusic(), { once: true });

if (isShowroom) {
  showroom = buildShowroom();
  renderer.scene.add(showroom.group);
  renderer.iso.viewHeight = 24;
  renderer.iso.resize(window.innerWidth / window.innerHeight);
  renderer.iso.follow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), true);
  const uiEl = document.getElementById('ui');
  if (uiEl) uiEl.style.display = 'none';
} else {
  const roadTex = isNho
    ? createNhoRoadTexture()
    : (isMojave
      ? createNewMojaveRoadTexture()
      : (isBogmire
        ? createBogmireRoadTexture()
        : (isDrakonis ? createDrakonisRoadTexture() : createChem6RoadTexture())));
  const palette = isNho
    ? NHO_PALETTE
    : (isMojave
      ? NEW_MOJAVE_PALETTE
      : (isBogmire
        ? BOGMIRE_PALETTE
        : (isDrakonis ? DRAKONIS_PALETTE : CHEM6_PALETTE)));
  const PLATEAU: PlateauStyle = {
    road: palette.road,
    edge: palette.edge,
    railHeight: 0.6,
    cliff: palette.cliff,
    railAccent: palette.railAccent,
    roadMap: roadTex,
  };
  renderer.scene.background = new THREE.Color(palette.sky);
  renderer.scene.add(buildGround(palette.ground));
  renderer.scene.add(buildPlateau(track, PLATEAU));
  if (isNho) {
    nhoProps = buildNhoProps(track);
    renderer.scene.add(nhoProps.group);
  } else if (isMojave) {
    mojaveProps = buildNewMojaveProps(track);
    renderer.scene.add(mojaveProps.group);
  } else if (isBogmire) {
    bogmireProps = buildBogmireProps(track);
    renderer.scene.add(bogmireProps.group);
  } else if (isDrakonis) {
    drakonisProps = buildDrakonisProps(track);
    renderer.scene.add(drakonisProps.group);
  } else {
    chemProps = buildChem6Props(track);
    renderer.scene.add(chemProps.group);
  }
  renderer.scene.add(hazardsFx.group);
  renderer.scene.add(combatFx.group);
  for (const mesh of carMeshes) renderer.scene.add(mesh.group);
  for (const sprite of positionNumbers.sprites) renderer.scene.add(sprite);
}

let tick = 0;
let lastFrame = performance.now();
/** The phase the results overlay visibility was last driven from, so it only reacts to real phase changes. */
let lastPhase: RacePhase | undefined;
function renderFrame(dt: number): void {
  if (isShowroom && showroom) {
    showroom.update(dt);
    renderer.iso.follow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), true);
    renderer.render();
    api.ready = true;
    return;
  }
  if (chemProps) {
    chemProps.update(performance.now() / 1000, dt);
  }
  if (drakonisProps) {
    drakonisProps.update(performance.now() / 1000, dt);
  }
  if (bogmireProps) {
    bogmireProps.update(performance.now() / 1000, dt);
  }
  if (mojaveProps) {
    mojaveProps.update(performance.now() / 1000, dt);
  }
  if (nhoProps) {
    nhoProps.update(performance.now() / 1000, dt);
  }
  hazardsFx.update(performance.now() / 1000);
  const isRacing = screenManager.getScreen() === 'race';
  hud.container.style.display = isRacing ? 'flex' : 'none';
  minimap.style.display = isRacing ? 'block' : 'none';

  combatFx.update(combat, dt);
  hud.update(player, race);
  for (let i = 0; i < cars.length; i++) {
    updateCar(carMeshes[i]!, cars[i]!, dt);
  }
  updatePositionNumbers(positionNumbers, cars);
  renderer.iso.follow(toThree(player.pos.x, player.pos.y, player.z), toThree(player.vel.x, player.vel.y, player.vz));
  renderer.render();
  drawMinimap(minimap, track, cars);
  if (race.phase !== lastPhase) {
    lastPhase = race.phase;
    results.setVisible(race.phase === 'finished');
    if (race.phase === 'finished') results.draw(race.results);
  }
  api.ready = true;
}

const loop = new FixedLoop({
  step(dt: number) {
    tick++;
    const phase = race.phase;
    const inputs: InputState[] = [];
    for (let i = 0; i < cars.length; i++) {
      if (phase === 'countdown') {
        inputs.push(NO_INPUT);
      } else if (i === 0 && !autopilotEnabled) {
        inputs.push(input.read(0) ?? NO_INPUT);
      } else {
        inputs.push(autopilotInput(cars[i]!, track, cars));
      }
    }
    stepRace(cars, inputs, track, race, dt);
    stepCombat(combat, cars, inputs, track, dt);
    if (hazards.length > 0) {
      hazardEvents.length = 0;
      stepHazards(hazards, cars, hazardCooldowns, dt, hazardEvents);
      if (hazardEvents.length > 0) audio.handleEvents(hazardEvents);
    }
    audio.updateEngine(carSpeed(player), 38, player.grounded);
    if (combat.events.length > 0) audio.handleEvents(combat.events);
    if (race.events.length > 0) audio.handleEvents(race.events);
  },
  render() {
    const now = performance.now();
    const dt = Math.min((now - lastFrame) / 1000, 0.25);
    lastFrame = now;
    renderFrame(dt);
  },
});

const api: DebugApi = {
  ready: false,
  errors,
  setManual(manual) {
    loop.manual = manual;
  },
  setAutopilot(enabled) {
    autopilotEnabled = enabled;
  },
  step(n) {
    loop.stepN(n);
    renderFrame(n * (1 / 60));
  },
  setInput(player: number, value) {
    input.setOverride(player, value);
  },
  pixelStats() {
    return pixelStats(renderer.gl.domElement);
  },
  minimap,
  minimapStats() {
    return pixelStats(minimap);
  },
  snapshot() {
    return {
      tick,
      showroom: isShowroom,
      track: { id: track.def.id, length: track.length, samples: track.samples },
      player: { x: player.pos.x, y: player.pos.y, z: player.z, heading: player.heading, speed: carSpeed(player), lap: player.lap.lap },
      cars: cars.map((c) => ({ x: c.pos.x, y: c.pos.y, z: c.z, heading: c.heading, speed: carSpeed(c), lap: c.lap.lap })),
      race: { phase: race.phase, lap: race.lap, position: race.position, laps: race.laps, results: race.results },
      combat: {
        kills: cars.map((c) => c.kills),
        armor: cars.map((c) => c.armor),
        charges: cars.map((c) => c.charges),
        projectiles: combat.projectiles.length,
        mines: combat.mines.length,
        hazards: hazards.length,
      },
      planet: activePlanet,
      audio: {
        music: audio.options.music,
        sfx: audio.options.sfx,
        announcer: audio.options.announcer,
      },
      optionsOpen: optionsOverlay.isOpen(),
      championship: {
        driver: champ.driver.name,
        money: champ.money,
        score: champ.score,
        raceNumber: champ.raceNumber,
        planet: champ.planet,
        division: champ.division,
        screen: screenManager.getScreen(),
      },
    };
  },
  setScreen(name: string) {
    screenManager.setScreen(name as ScreenName);
  },
  setAudioOptions(opts) {
    if (opts.music !== undefined) audio.setMusic(opts.music);
    if (opts.sfx !== undefined) audio.setSfx(opts.sfx);
    if (opts.announcer !== undefined) audio.setAnnouncer(opts.announcer);
  },
  toggleOptions() {
    optionsOverlay.toggle();
  },
  probe(points) {
    renderer.render();
    return probePixels(renderer.gl.domElement, points, (p) => toThree(p.x, p.y, p.z).project(renderer.iso.camera));
  },
};
window.__game = api;
loop.start();
