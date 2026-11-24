import { FixedLoop } from './core/loop';
import { KeyboardInput } from './core/input';
import { buildTrackFromSpec } from './sim/trackGrid';
import { CHEM6_1 } from './data/tracks/chem6-1';
import { Renderer } from './render/renderer';
import { buildTrackKit, buildGround, getTrackKitStyle } from './render/trackKit';
import { buildTrackDecorations } from './render/trackDecorations';
import { buildTrackMesh } from './render/trackMesh';
import { CAR_COLORS, buildCar, updateCar, captureCarPoses, stepAllCarVisuals, interpolatedCarPos, type CarMeshHandle, type CarModelType } from './render/carMesh';
import { buildShowroom, type ShowroomHandle } from './render/showroom';
import { getPlanetSetup } from './render/planetConfig';
import { stepHazards, type SurfaceHazard } from './sim/hazards';
import { buildHazardsFx, type HazardsFxHandle } from './render/hazardsFx';
import type { SimEvent } from './sim/events';
import * as THREE from 'three';
import { toThree } from './render/coords';
import { carSpeed, type CarState } from './sim/car';
import { NO_INPUT, type InputState } from './sim/types';
import { createRace, createStartGrid, stepRace, placeOf, type RacePhase, type RaceState } from './sim/race';
import { pixelStats, probePixels, measureFrameTimes, buildDebugApi, type DebugApi } from './debug';
import { createMinimap, drawMinimap } from './ui/minimap';
import { createResultsOverlay } from './ui/results';
import { createCombatState, stepCombat, type CombatState } from './sim/combat';
import { buildCombatFx, type CombatFxHandle } from './render/combatFx';
import { createHud, type HudHandle } from './ui/hud';
import { buildPositionNumbers, updatePositionNumbers, type PositionNumberHandle } from './render/positionNumbers';
import { autopilotInput } from './sim/ai';
import { AudioSystem } from './audio/audioSystem';
import { createOptionsOverlay, type OptionsHandle } from './ui/options';
import { createParticlesSystem, type ParticlesHandle } from './render/particles';
import { createPhotoMode, type PhotoModeHandle } from './render/photoMode';
import { createChampionship, applyRaceFinishing, FINISHING_PRIZES, type ChampionshipState } from './sim/championship';
import { ScreenManager, type ScreenName } from './ui/screens';
import { loadChampionshipProgress, saveChampionshipProgress, loadSettings } from './core/storage';
import { applyCarStats } from './sim/carStats';

const bootStartTime = typeof performance !== 'undefined' ? performance.now() : 0;
let bootDurationMs = 0;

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
const planetSetup = getPlanetSetup(window.location.search);
const { activePlanet, track, hazards, carModels, sky, ground, props: planetProps } = planetSetup;
renderer.setAtmosphere(sky);

const hazardsFx: HazardsFxHandle = buildHazardsFx(hazards);
const hazardCooldowns = new Map<string, number>();
const hazardEvents: SimEvent[] = [];

const cars: CarState[] = createStartGrid(track);
const player: CarState = cars[0]!;
cars.forEach((c, i) => {
  c.model = carModels[i];
});
const carMeshes: CarMeshHandle[] = cars.map((_, i) =>
  buildCar(CAR_COLORS[i] ?? CAR_COLORS[0]!, carModels[i] ?? 'dirtDevil'),
);
const race: RaceState = createRace();
const minimap = createMinimap(document.getElementById('ui')!);
const champ: ChampionshipState = createChampionship();
const savedProgress = loadChampionshipProgress();
if (savedProgress) Object.assign(champ, savedProgress);
applyCarStats(cars, champ);
const isFlow = window.location.search.includes('flow=1');

const results = createResultsOverlay(document.getElementById('ui')!, () => {
  const place = placeOf(cars, 0);
  const prize = FINISHING_PRIZES[place - 1] ?? 0;
  applyRaceFinishing(champ, place, prize);
  saveChampionshipProgress(champ);
  screenManager.setScreen('hub');
  audio.setMusicTrack('menu');
});
const positionNumbers: PositionNumberHandle = buildPositionNumbers(cars);

/** Task T015: the debug API toggles the scripted player autopilot that runs a full race to the results overlay. */
let autopilotEnabled = false;

const isShowroom = window.location.search.includes('showroom=1');
let showroom: ShowroomHandle | undefined;

const combat: CombatState = createCombatState(track);
const combatFx: CombatFxHandle = buildCombatFx();
const particles: ParticlesHandle = createParticlesSystem();
const isSplit = window.location.search.includes('split=1') || window.location.search.includes('players=2');
let hudP2: HudHandle | undefined;
let minimapP2: HTMLCanvasElement | undefined;
let splitDivider: HTMLElement | undefined;
if (isSplit) {
  splitDivider = document.createElement('div');
  splitDivider.id = 'split-divider';
  splitDivider.style.cssText = 'position: absolute; left: 0; right: 0; top: 50%; height: 3px; background: #000; box-shadow: 0 0 8px #4a68aa; z-index: 10; pointer-events: none;';
  document.getElementById('ui')!.appendChild(splitDivider);
  hudP2 = createHud(document.getElementById('ui')!, 1);
  minimapP2 = createMinimap(document.getElementById('ui')!, 1);
}
const hud: HudHandle = createHud(document.getElementById('ui')!, 0);
const audio = new AudioSystem();
// automated runs (Playwright sets navigator.webdriver) and `?mute=1` never make sound
if (navigator.webdriver || window.location.search.includes('mute=1')) audio.setSilent(true);
const initialSettings = loadSettings();
renderer.setBloom(initialSettings.quality !== 'low');
renderer.gl.setPixelRatio(initialSettings.quality === 'low' ? 1.0 : window.devicePixelRatio);

const optionsOverlay: OptionsHandle = createOptionsOverlay(document.getElementById('ui')!, audio, (q) => {
  renderer.setBloom(q !== 'low');
  renderer.gl.setPixelRatio(q === 'low' ? 1.0 : window.devicePixelRatio);
});
const photoMode: PhotoModeHandle = createPhotoMode(renderer, document.getElementById('ui')!, () => ({
  pos: player.pos,
  z: player.z,
}));

const screenManager = new ScreenManager(document.getElementById('ui')!, champ, {
  onStartRace() {
    applyCarStats(cars, champ);
    screenManager.setScreen('race');
    audio.setMusicTrack('race');
  },
  onOptions() {
    optionsOverlay.open();
  },
  onChampionshipUpdated() {
    applyCarStats(cars, champ);
  },
});

if (isFlow) {
  screenManager.setScreen('title');
  audio.setMusicTrack('menu');
} else {
  screenManager.setScreen('race');
  audio.setMusicTrack('race');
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
  renderer.scene.background = new THREE.Color(sky);
  renderer.scene.add(buildGround(ground));
  renderer.scene.add(buildTrackKit(track, getTrackKitStyle(activePlanet)));
  if (activePlanet === 'chem6') {
    renderer.scene.add(buildTrackDecorations(track));
  }
  if (planetProps) {
    renderer.scene.add(planetProps.group);
  }
  renderer.scene.add(hazardsFx.group);
  renderer.scene.add(combatFx.group);
  renderer.scene.add(particles.group);
  for (const mesh of carMeshes) renderer.scene.add(mesh.group);
  for (const sprite of positionNumbers.sprites) renderer.scene.add(sprite);
  renderer.compile();
}

let tick = 0;
let lastFrame = performance.now();
/** The phase the results overlay visibility was last driven from, so it only reacts to real phase changes. */
let lastPhase: RacePhase | undefined;
/** True when the sim moved since the last draw. Scripts step without drawing; probes and the loop draw on demand. */
let needsDraw = false;
function drawScene(): void {
  if (isSplit) renderer.renderSplit();
  else renderer.render();
  needsDraw = false;
}
function markReady(): void {
  if (!api.ready) {
    api.ready = true;
    bootDurationMs = Math.round(performance.now() - bootStartTime);
    console.log(`[BOOT] Ready in ${bootDurationMs} ms`);
    const loadEl = document.getElementById('loading');
    if (loadEl) { loadEl.style.opacity = '0'; setTimeout(() => loadEl.remove(), 350); }
  }
}

/** Updates everything that follows the sim (meshes, camera, HUD); draws the frame only when `draw` is true. */
function renderFrame(dt: number, draw = true, alpha = 1): void {
  if (photoMode.isActive()) {
    photoMode.update();
    markReady();
    return;
  }
  if (isShowroom && showroom) {
    showroom.update(dt);
    renderer.iso.follow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), true);
    renderer.render();
    markReady();
    return;
  }
  const isRacing = screenManager.getScreen() === 'race';
  if (!isRacing && !isShowroom) {
    renderer.gl.domElement.style.display = 'none';
    hud.container.style.display = 'none';
    minimap.style.display = 'none';
    if (minimapP2) minimapP2.style.display = 'none';
    markReady();
    return;
  }
  renderer.gl.domElement.style.display = 'block';
  if (planetProps) {
    planetProps.update(performance.now() / 1000, dt);
  }
  hazardsFx.update(performance.now() / 1000);
  hud.container.style.display = isRacing ? 'flex' : 'none';
  minimap.style.display = isRacing ? 'block' : 'none';
  if (minimapP2) minimapP2.style.display = isRacing ? 'block' : 'none';

  combatFx.update(combat, dt);
  particles.update(dt);
  hud.update(player, race);
  if (isSplit && hudP2) {
    hudP2.container.style.display = isRacing ? 'flex' : 'none';
    hudP2.update(cars[1]!, race);
    if (splitDivider) splitDivider.style.display = isRacing ? 'block' : 'none';
  }
  for (let i = 0; i < cars.length; i++) {
    updateCar(carMeshes[i]!, cars[i]!, dt, alpha);
  }
  updatePositionNumbers(positionNumbers, cars, renderer.iso.camera);
  if (isSplit) {
    renderer.iso.follow(interpolatedCarPos(carMeshes[0]!, cars[0]!, alpha), toThree(cars[0]!.vel.x, cars[0]!.vel.y, cars[0]!.vz), false, dt);
    renderer.iso2.follow(interpolatedCarPos(carMeshes[1]!, cars[1]!, alpha), toThree(cars[1]!.vel.x, cars[1]!.vel.y, cars[1]!.vz), false, dt);
  } else {
    renderer.iso.follow(interpolatedCarPos(carMeshes[0]!, player, alpha), toThree(player.vel.x, player.vel.y, player.vz), false, dt);
  }
  if (draw) drawScene();
  else needsDraw = true;
  drawMinimap(minimap, track, cars);
  if (minimapP2) drawMinimap(minimapP2, track, cars);
  if (race.phase !== lastPhase) {
    lastPhase = race.phase;
    results.setVisible(race.phase === 'finished');
    if (race.phase === 'finished') results.draw(race.results);
  }
  const curPrograms = renderer.getProgramCount();
  if (curPrograms !== lastProgramCount) {
    logEvent('material/light added');
    lastProgramCount = curPrograms;
  }
  markReady();
}

let lastProgramCount = 0;
const seenEvents = new Set<string>();
const recentEvents: string[] = [];
function logEvent(name: string): void {
  recentEvents.push(seenEvents.has(name) ? name : `first ${name}`);
  seenEvents.add(name);
}

const loop = new FixedLoop({
  step(dt: number) {
    if (photoMode.isActive()) return;
    const isRacing = screenManager.getScreen() === 'race';
    if (!isRacing) {
      markReady();
      return;
    }
    tick++;
    const phase = race.phase;
    const inputs: InputState[] = [];
    for (let i = 0; i < cars.length; i++) {
      if (phase === 'countdown') {
        inputs.push(NO_INPUT);
      } else if (i === 0 && !autopilotEnabled) {
        inputs.push(input.read(0) ?? NO_INPUT);
      } else if (i === 1 && isSplit && !autopilotEnabled) {
        inputs.push(input.read(1) ?? NO_INPUT);
      } else {
        inputs.push(autopilotInput(cars[i]!, track, cars));
      }
    }
    const prevArmors = cars.map((c) => c.armor);
    captureCarPoses(carMeshes, cars);
    stepRace(cars, inputs, track, race, dt);
    stepCombat(combat, cars, inputs, track, dt);
    stepAllCarVisuals(carMeshes, cars, dt);
    for (let i = 0; i < cars.length; i++) {
      if (prevArmors[i]! > 0 && cars[i]!.armor <= 0) logEvent('wreck');
      else if (prevArmors[i]! <= 0 && cars[i]!.armor > 0) logEvent('respawn');
    }
    for (const ev of combat.events) {
      if (ev.type === 'explosion') {
        logEvent('explosion');
        const c = cars[ev.carIndex ?? 0]!;
        particles.emitExplosion(c.pos, c.z);
        renderer.iso.addTrauma(0.7);
      } else if (ev.type === 'hit') {
        logEvent('hit');
        const c = cars[ev.carIndex ?? 0]!;
        particles.emitSparks(c.pos, c.z);
        renderer.iso.addTrauma(0.25);
      } else if (ev.type === 'weapon_fire') {
        logEvent('shot');
        const c = cars[ev.carIndex ?? 0]!;
        particles.emitMuzzleFlash(c.pos, c.z, c.heading);
      } else if (ev.type === 'mine_drop') {
        logEvent('mine');
      }
    }
    for (const c of cars) {
      if (c.grounded) {
        if (c.boostTimer > 0 || Math.hypot(c.vel.x, c.vel.y) > 18) particles.emitExhaust(c.pos, c.z, c.heading, c.boostTimer > 0);
        if (c.armor < 300) particles.emitDamageSmoke(c.pos, c.z, c.heading, (300 - c.armor) / 300);
        const lat = Math.abs(-c.vel.x * Math.sin(c.heading) + c.vel.y * Math.cos(c.heading));
        if (lat > 5.5 && c.model !== 'havac') particles.emitSkidMark(c.pos, c.z, c.heading);
      }
    }
    if (hazards.length > 0) {
      hazardEvents.length = 0;
      stepHazards(hazards, cars, hazardCooldowns, dt, hazardEvents);
      if (hazardEvents.length > 0) audio.handleEvents(hazardEvents);
    }
    audio.updateEngine(carSpeed(player), 38, player.grounded);
    if (combat.events.length > 0) audio.handleEvents(combat.events);
    if (race.events.length > 0) {
      for (const ev of race.events) logEvent(ev.type);
      audio.handleEvents(race.events);
    }
  },
  render(alpha: number) {
    const now = performance.now();
    const dt = Math.min((now - lastFrame) / 1000, 0.25);
    lastFrame = now;
    // while a script steps the sim, draw only frames that changed (the photo mode keeps accumulating regardless)
    if (loop.manual && !needsDraw && !photoMode.isActive()) return;
    renderFrame(dt, true, alpha);
  },
});

const api: DebugApi = buildDebugApi({
  errors,
  loop,
  audio,
  setAutopilot: (e) => { autopilotEnabled = e; },
  renderFrame,
  setInputOverride: (p, v) => input.setOverride(p, v),
  drawScene,
  getNeedsDraw: () => needsDraw,
  minimap,
  getSnapshot: () => ({
    tick,
    bootTimeMs: bootDurationMs,
    showroom: isShowroom,
    isSplit,
    track: { id: track.def.id, length: track.length, samples: track.samples },
    player: { x: player.pos.x, y: player.pos.y, z: player.z, heading: player.heading, speed: carSpeed(player), lap: player.lap.lap },
    cars: cars.map((c) => ({ x: c.pos.x, y: c.pos.y, z: c.z, heading: c.heading, speed: carSpeed(c), lap: c.lap.lap })),
    race: { phase: race.phase, lap: race.lap, position: race.position, laps: race.laps, results: race.results },
    combat: {
      kills: cars.map((c) => c.kills), armor: cars.map((c) => c.armor), charges: cars.map((c) => c.charges),
      projectiles: combat.projectiles.length, mines: combat.mines.length, hazards: hazards.length,
    },
    planet: activePlanet,
    programCount: renderer.getProgramCount(),
    audio: { music: audio.options.music, sfx: audio.options.sfx, announcer: audio.options.announcer },
    optionsOpen: optionsOverlay.isOpen(),
    championship: {
      driver: champ.driver.name, money: champ.money, score: champ.score,
      raceNumber: champ.raceNumber, planet: champ.planet, division: champ.division,
      screen: screenManager.getScreen(),
    },
  }),
  setScreen: (name) => screenManager.setScreen(name as ScreenName),
  optionsOverlay,
  photoMode,
  cars,
  combat,
  particles,
  positionNumbers,
  renderer,
  toThree,
  logEvent,
  getRecentEvents: () => recentEvents.splice(0, recentEvents.length),
});
window.__game = api;
loop.start();

