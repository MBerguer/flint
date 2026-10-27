import { FixedLoop } from './core/loop';
import { KeyboardInput } from './core/input';
import { buildTrackFromSpec } from './sim/trackGrid';
import { CHEM6_1 } from './data/tracks/chem6-1';
import { Renderer } from './render/renderer';
import { buildTrackKit, buildGround, getTrackKitStyle } from './render/trackKit';
import { buildTrackDecorations } from './render/trackDecorations';
import { buildTrackMesh } from './render/trackMesh';
import { CAR_COLORS, buildCar, updateCar, type CarMeshHandle, type CarModelType } from './render/carMesh';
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
import { pixelStats, probePixels, measureFrameTimes, type DebugApi } from './debug';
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
import { computeCarPhysics } from './sim/stats';
import { ScreenManager, type ScreenName } from './ui/screens';
import { loadChampionshipProgress, saveChampionshipProgress } from './core/storage';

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
if (cars[0]) cars[0].stats = computeCarPhysics(champ.driver.skills, champ.carModel, champ.upgrades);
const isFlow = window.location.search.includes('flow=1');

const results = createResultsOverlay(document.getElementById('ui')!, () => {
  const place = placeOf(cars, 0);
  const prize = FINISHING_PRIZES[place - 1] ?? 0;
  applyRaceFinishing(champ, place, prize);
  saveChampionshipProgress(champ);
  screenManager.setScreen('hub');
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
/** Updates everything that follows the sim (meshes, camera, HUD); draws the frame only when `draw` is true. */
function renderFrame(dt: number, draw = true): void {
  if (photoMode.isActive()) {
    photoMode.update();
    api.ready = true;
    return;
  }
  if (isShowroom && showroom) {
    showroom.update(dt);
    renderer.iso.follow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), true);
    renderer.render();
    api.ready = true;
    return;
  }
  if (planetProps) {
    planetProps.update(performance.now() / 1000, dt);
  }
  hazardsFx.update(performance.now() / 1000);
  const isRacing = screenManager.getScreen() === 'race';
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
    updateCar(carMeshes[i]!, cars[i]!, dt);
  }
  updatePositionNumbers(positionNumbers, cars);
  if (isSplit) {
    renderer.iso.follow(toThree(cars[0]!.pos.x, cars[0]!.pos.y, cars[0]!.z), toThree(cars[0]!.vel.x, cars[0]!.vel.y, cars[0]!.vz));
    renderer.iso2.follow(toThree(cars[1]!.pos.x, cars[1]!.pos.y, cars[1]!.z), toThree(cars[1]!.vel.x, cars[1]!.vel.y, cars[1]!.vz));
  } else {
    renderer.iso.follow(toThree(player.pos.x, player.pos.y, player.z), toThree(player.vel.x, player.vel.y, player.vz));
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
  if (!api.ready) {
    api.ready = true;
    const loadEl = document.getElementById('loading');
    if (loadEl) { loadEl.style.opacity = '0'; setTimeout(() => loadEl.remove(), 350); }
  }
}

const loop = new FixedLoop({
  step(dt: number) {
    if (photoMode.isActive()) return;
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
    stepRace(cars, inputs, track, race, dt);
    stepCombat(combat, cars, inputs, track, dt);
    for (const ev of combat.events) {
      if (ev.type === 'explosion') {
        const c = cars[ev.carIndex ?? 0]!;
        particles.emitExplosion(c.pos, c.z);
        renderer.iso.addTrauma(0.7);
      } else if (ev.type === 'hit') {
        const c = cars[ev.carIndex ?? 0]!;
        particles.emitSparks(c.pos, c.z);
        renderer.iso.addTrauma(0.25);
      } else if (ev.type === 'weapon_fire') {
        const c = cars[ev.carIndex ?? 0]!;
        particles.emitMuzzleFlash(c.pos, c.z, c.heading);
      }
    }
    for (const c of cars) {
      if (c.grounded) {
        if (c.boostTimer > 0 || Math.hypot(c.vel.x, c.vel.y) > 18) {
          particles.emitExhaust(c.pos, c.z, c.heading, c.boostTimer > 0);
        }
        if (c.armor < 300) {
          particles.emitDamageSmoke(c.pos, c.z, c.heading, (300 - c.armor) / 300);
        }
      }
    }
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
    // while a script steps the sim, draw only frames that changed (the photo mode keeps accumulating regardless)
    if (loop.manual && !needsDraw && !photoMode.isActive()) return;
    renderFrame(dt);
  },
});

const api: DebugApi = {
  ready: false,
  errors,
  setManual(manual) {
    loop.manual = manual;
    // manual stepping means a script is driving the game: keep it quiet
    if (manual) audio.setSilent(true);
  },
  setAutopilot(enabled) {
    autopilotEnabled = enabled;
  },
  step(n) {
    loop.stepN(n);
    // no draw here: software WebGL makes every frame expensive, so scripted stepping only updates state
    renderFrame(n * (1 / 60), false);
  },
  setInput(player: number, value) {
    input.setOverride(player, value);
  },
  pixelStats() {
    if (needsDraw) drawScene();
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
      audio: { music: audio.options.music, sfx: audio.options.sfx, announcer: audio.options.announcer },
      optionsOpen: optionsOverlay.isOpen(),
      championship: {
        driver: champ.driver.name, money: champ.money, score: champ.score,
        raceNumber: champ.raceNumber, planet: champ.planet, division: champ.division,
        screen: screenManager.getScreen(),
      },
    };
  },
  setScreen(name: string) { screenManager.setScreen(name as ScreenName); },
  setAudioOptions(opts) {
    if (opts.music !== undefined) audio.setMusic(opts.music);
    if (opts.sfx !== undefined) audio.setSfx(opts.sfx);
    if (opts.announcer !== undefined) audio.setAnnouncer(opts.announcer);
  },
  toggleOptions() { optionsOverlay.toggle(); },
  togglePhotoMode(focusPos, focusZ) { return photoMode.toggle(focusPos, focusZ); },
  setCarArmor(carIndex, armor) {
    const c = cars[carIndex];
    if (c) {
      const prev = c.armor;
      c.armor = armor;
      if (prev > 100 && armor > 0 && armor <= 100) {
        combat.events.push({ type: 'about_to_blow', carIndex });
      }
    }
  },
  triggerExplosion(pos, z = 6) {
    combat.explosions.push({ pos: { x: pos.x, y: pos.y }, z, time: 1.0 });
    particles.emitExplosion(pos, z);
    renderer.iso.addTrauma(0.7);
  },
  spawnMine(pos, z = 6) {
    combat.mines.push({ id: combat.nextId++, ownerIndex: 0, pos: { x: pos.x, y: pos.y }, z, damage: 90, life: 20 });
  },
  fireWeapon(carIndex) {
    const c = cars[carIndex];
    if (c) {
      particles.emitMuzzleFlash(c.pos, c.z, c.heading);
      const fwd = { x: Math.cos(c.heading), y: Math.sin(c.heading) };
      combat.projectiles.push({
        id: combat.nextId++, ownerIndex: carIndex, pos: { x: c.pos.x + fwd.x * 2.5, y: c.pos.y + fwd.y * 2.5 },
        vel: { x: fwd.x * 70, y: fwd.y * 70 }, z: c.z + 0.4, damage: 40, life: 1.2,
      });
      combat.events.push({ type: 'weapon_fire', carIndex });
    }
  },
  setBloom(enabled) {
    renderer.setBloom(enabled);
  },
  photoMode: {
    isActive: () => photoMode.isActive(),
    getSamples: () => photoMode.getSamples(),
  },
  measurePerformance: measureFrameTimes,
  probe(points) {
    drawScene();
    return probePixels(renderer.gl.domElement, points, (p) => toThree(p.x, p.y, p.z).project(renderer.iso.camera));
  },
};
window.__game = api;
loop.start();

