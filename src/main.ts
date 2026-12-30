import { FixedLoop } from './core/loop';
import { KeyboardInput } from './core/input';
import { Renderer } from './render/renderer';
import { updateCar, captureCarPoses, stepAllCarVisuals, interpolatedCarPos } from './render/carMesh';
import { buildShowroom, type ShowroomHandle } from './render/showroom';
import { stepHazards } from './sim/hazards';
import type { SimEvent } from './sim/events';
import * as THREE from 'three';
import { toThree } from './render/coords';
import { carSpeed } from './sim/car';
import { type InputState } from './sim/types';
import { stepRace, placeOf, type RacePhase } from './sim/race';
import { buildDebugApi, type DebugApi } from './debug';
import { createMinimap, drawMinimap } from './ui/minimap';
import { createResultsOverlay } from './ui/results';
import { stepCombat } from './sim/combat';
import { createHud, type HudHandle } from './ui/hud';
import { updatePositionNumbers } from './render/positionNumbers';
import { AudioSystem } from './audio/audioSystem';
import { createOptionsOverlay, type OptionsHandle } from './ui/options';
import { createPhotoMode, type PhotoModeHandle } from './render/photoMode';
import { createChampionship, applyRaceFinishing, advanceChampionship, FINISHING_PRIZES, PLANET_BOSSES, PLANET_ORDER, PLANET_RACES_COUNT, type ChampionshipState } from './sim/championship';
import { ScreenManager, type ScreenName } from './ui/screens';
import { createRaceBanner } from './ui/raceBanner';
import { loadChampionshipProgress, saveChampionshipProgress, clearChampionshipProgress, loadSettings } from './core/storage';
import { applyCarStats } from './sim/carStats';
import { buildRaceSession, syncRaceSession, updateSessionVisuals, handleSessionCombatFx, type RaceSessionState } from './core/raceSession';
import { ReplayController, bindRaceHotkeys } from './core/replay';
import { onlineArena, gatherRaceInputs, getOnlineWaitStatus, resetOnlineRaceSync, syncOnlineRaceState } from './net/arenaRuntime';
import { bindOnlineSessionLifecycle, handleOnlineMidRaceQuit, handleOnlinePodiumContinue } from './net/onlineLifecycle';
import { createOnlineFinishOverlay } from './ui/onlineFinishOverlay';
import { mountMobileLifecycle } from './core/mobileLifecycle';
import { startPodiumCeremony, cancelPodiumCeremony } from './audio/podiumCeremony';
import { playRespawnClaw } from './audio/uiSfx';
import { RaceBlackBox, attachBlackBoxHotkey } from './core/raceBlackBox';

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
const uiRoot = document.getElementById('ui')!;
const renderer = new Renderer(container);
const input = new KeyboardInput();

const champ: ChampionshipState = createChampionship();
const savedProgress = loadChampionshipProgress();
if (savedProgress) Object.assign(champ, savedProgress);

const isShowroom = window.location.search.includes('showroom=1');
const splitUrlParam = window.location.search.includes('split=1') || window.location.search.includes('players=2');
let isSplit = splitUrlParam;
const hasDirectRaceParam = /[?&](race|planet|showroom|split|players)=/.test(window.location.search);
// Real players boot into the full 16-bit Title -> Driver -> Dealer -> Hub flow; Playwright default `/` stays on race for smoke/probe
const isFlow = window.location.search.includes('flow=1') || (!navigator.webdriver && !hasDirectRaceParam);

let showroom: ShowroomHandle | undefined;
let session: RaceSessionState = buildRaceSession(renderer, champ, window.location.search, false);
const hazardEvents: SimEvent[] = [];
const blackBox = new RaceBlackBox(); attachBlackBoxHotkey(blackBox);
let autopilotEnabled = false;
let tick = 0;
let lastFrame = performance.now();
let lastPhase: RacePhase | undefined;
let needsDraw = false;

const minimap = createMinimap(uiRoot);
let hudP2: HudHandle | undefined;
let minimapP2: HTMLCanvasElement | undefined;
let splitDivider: HTMLElement | undefined;
function syncSplitUi(active: boolean): void {
  if (active && !splitDivider) {
    splitDivider = document.createElement('div');
    splitDivider.id = 'split-divider';
    splitDivider.style.cssText = 'position:absolute;left:0;right:0;top:50%;height:3px;background:#000;box-shadow:0 0 8px #4a68aa;z-index:10;pointer-events:none;';
    uiRoot.appendChild(splitDivider);
    hudP2 = createHud(uiRoot, 1);
    minimapP2 = createMinimap(uiRoot, 1);
  }
  if (splitDivider) splitDivider.style.display = active ? 'block' : 'none';
  if (hudP2) hudP2.container.style.display = active ? 'flex' : 'none';
  if (minimapP2) minimapP2.style.display = active ? 'block' : 'none';
}
if (isSplit) syncSplitUi(true);
const hud: HudHandle = createHud(uiRoot, 0);

const audio = new AudioSystem();
if (navigator.webdriver || window.location.search.includes('mute=1')) audio.setSilent(true);
const initialSettings = loadSettings();
renderer.setQuality(initialSettings.quality);
renderer.iso.setMode(initialSettings.cameraMode ?? 'iso');
let currentHudStyle = initialSettings.hudStyle ?? 'classic';
hud.setStyle(currentHudStyle);
const replay = new ReplayController();
const optionsOverlay: OptionsHandle = createOptionsOverlay(uiRoot, audio, {
  onQualityChange: (q) => { renderer.setQuality(q); session.dynamicLights.setEnabled(q === 'high' || q === 'ultra' || q === 'extreme'); session.weather.setEnabled(q === 'ultra' || q === 'extreme'); },
  onCameraModeChange: (m) => renderer.iso.setMode(m),
  onHudStyleChange: (s) => { currentHudStyle = s; hud.setStyle(s); },
  onEditionChange: () => { if (screenManager.getScreen() === 'race') reloadRaceFromChampionship(); },
});
bindRaceHotkeys({
  isRaceActive: () => screenManager.getScreen() === 'race' && !optionsOverlay.isOpen(),
  onCycleCamera: () => optionsOverlay.setCameraMode(renderer.iso.cycleMode()),
  onToggleHud: () => { currentHudStyle = currentHudStyle === 'classic' ? 'tactical' : 'classic'; hud.setStyle(currentHudStyle); optionsOverlay.setHudStyle(currentHudStyle); },
  onSpectatorNext: () => { if (onlineArena.isSpectator()) onlineArena.cycleSpectatorTarget(session.cars.length); },
  replay,
  onExitReplay: () => results.setVisible(true),
});

const photoMode: PhotoModeHandle = createPhotoMode(renderer, uiRoot, () => ({
  pos: session.cars[0]!.pos,
  z: session.cars[0]!.z,
}));

function reloadRaceFromChampionship(preserveReplay = false): void {
  isSplit = (splitUrlParam || champ.players === 2) && !onlineArena.connected;
  syncSplitUi(isSplit);
  const carCount: 4 | 6 = preserveReplay ? replay.getMetadata().carCount : (onlineArena.connected || optionsOverlay.getEdition() === 'edition2027' ? 6 : 4);
  if (!preserveReplay) resetOnlineRaceSync();
  syncRaceSession(session, renderer, champ, carCount, onlineArena.role !== 'idle' ? onlineArena.lobbyCarMode : undefined);
  if (!preserveReplay) { replay.reset(champ.raceNumber * 1009 + champ.division.charCodeAt(0), carCount, optionsOverlay.getTeamMode()); blackBox.reset(); }
  lastPhase = undefined;
  results.hide();
}

const onlineFinishOverlay = createOnlineFinishOverlay(uiRoot);
const onlineDeps = { champ, startRace: () => { cancelPodiumCeremony(); reloadRaceFromChampionship(); screenManager.setScreen('race'); audio.nextRaceSong(); audio.setMusicTrack('race'); }, setScreen: (s: ScreenName) => screenManager.setScreen(s), stopMenuAudio: () => audio.setMusicTrack('menu'), hideResults: () => results.hide(), cancelPodium: cancelPodiumCeremony };
const results = createResultsOverlay(uiRoot, () => {
  cancelPodiumCeremony();
  replay.stopPlayback();
  if (handleOnlinePodiumContinue(onlineDeps)) return;
  const place = placeOf(session.cars, 0);
  const killBonus = (session.cars[0]?.kills ?? 0) * 1000;
  const prize = (FINISHING_PRIZES[place - 1] ?? 0) + killBonus;
  applyRaceFinishing(champ, place, prize);

  // Automatic end-of-season evaluation per RESEARCH 1.3 & 1.5
  const totalRaces = PLANET_RACES_COUNT[champ.planet];
  if (champ.raceNumber > totalRaces) {
    const adv = advanceChampionship(champ);
    saveChampionshipProgress(champ);
    audio.setMusicTrack('menu');
    if (adv.status === 'promoted_division') screenManager.setScreen('promotion');
    else if (adv.status === 'promoted_planet') screenManager.setScreen('travel');
    else if (adv.status === 'won_game') screenManager.setScreen('ending');
    else screenManager.setScreen('seasonEnd');
    return;
  }

  saveChampionshipProgress(champ);
  screenManager.setScreen('hub');
  audio.setMusicTrack('menu');
}, () => {
  if (onlineArena.connected || !replay.hasRecording()) return;
  reloadRaceFromChampionship(true);
  replay.startPlayback();
});

const screenManager = new ScreenManager(uiRoot, champ, {
  onStartRace() {
    cancelPodiumCeremony();
    reloadRaceFromChampionship();
    screenManager.setScreen('race');
    audio.nextRaceSong();
    audio.setMusicTrack('race');
  },
  onOptions() { optionsOverlay.open(); },
  onChampionshipUpdated() {
    applyCarStats(session.cars, champ);
    saveChampionshipProgress(champ);
  },
  onNewGame() { clearChampionshipProgress(); Object.assign(champ, createChampionship()); },
});

const raceBanner = createRaceBanner(uiRoot, {
  onOptions: () => optionsOverlay.open(),
  onReturnToHub: () => { audio.stopEngine(); handleOnlineMidRaceQuit(); screenManager.setScreen('hub'); audio.setMusicTrack('menu'); },
  onQuitToTitle: () => { audio.stopEngine(); handleOnlineMidRaceQuit(); screenManager.setScreen('title'); audio.setMusicTrack('menu'); },
});
bindOnlineSessionLifecycle(onlineDeps);

const mobile = mountMobileLifecycle(uiRoot, input, audio);
if (isFlow) { screenManager.setScreen('title'); audio.setMusicTrack('menu'); }
else { screenManager.setScreen('race'); audio.setMusicTrack('race'); }

window.addEventListener('click', () => audio.startMusic(), { once: true });
window.addEventListener('keydown', () => audio.startMusic(), { once: true });

if (isShowroom) {
  for (let i = renderer.scene.children.length - 1; i >= 0; i--) {
    const child = renderer.scene.children[i]!;
    if (!(child instanceof THREE.Light)) renderer.scene.remove(child);
  }
  showroom = buildShowroom();
  renderer.scene.add(showroom.group);
  renderer.iso.viewHeight = 24;
  renderer.iso.resize(window.innerWidth / window.innerHeight);
  renderer.iso.follow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), true);
  uiRoot.style.display = 'none';
}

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
const camVelScratch = new THREE.Vector3();
const camPosScratch1 = new THREE.Vector3();
const camPosScratch2 = new THREE.Vector3();

function renderFrame(dt: number, draw = true, alpha = 1): void {
  if (photoMode.isActive()) { photoMode.update(); markReady(); return; }
  if (isShowroom && showroom) {
    showroom.update(dt);
    renderer.iso.follow(new THREE.Vector3(0, 1, 0), new THREE.Vector3(0, 0, 0), true);
    renderer.render(); markReady(); return;
  }
  const isRacing = screenManager.getScreen() === 'race';
  mobile.setRacing(isRacing && !isShowroom && session.race.phase !== 'finished', session.cars[0]?.model);
  if (!isRacing && !isShowroom) {
    audio.stopEngine();
    renderer.setCanvasVisible(false);
    hud.container.style.display = 'none';
    minimap.style.display = 'none';
    syncSplitUi(false);
    raceBanner.update(session.race, session.cars[0]!, false);
    onlineFinishOverlay.update(null);
    markReady();
    return;
  }
  renderer.setCanvasVisible(true);
  if (session.planetProps) session.planetProps.update(performance.now() / 1000, dt);
  session.hazardsFx.update(performance.now() / 1000);
  hud.container.style.display = 'flex';
  minimap.style.display = 'block';
  if (minimapP2) minimapP2.style.display = 'block';

  const focusIdx = onlineArena.isSpectator() ? (onlineArena.spectatorTarget % session.cars.length) : (onlineArena.connected && onlineArena.localPlayerIndex >= 0 ? onlineArena.localPlayerIndex % session.cars.length : 0);
  const focusCar = session.cars[focusIdx]!;
  const player = focusCar;
  session.combatFx.update(session.combat, dt);
  session.particles.update(dt, renderer.iso.getActiveCamera());
  hud.update(focusCar, session.race);
  const modeTag = replay.isActive()
    ? `REPLAY ${replay.isSlowMo() ? '0.5x' : '1.0x'} [S] SLOW [V] CAM [ESC] EXIT`
    : onlineArena.isSpectator()
      ? `SPECTATING CAR #${focusIdx + 1} [TAB] SWITCH [V] CAM`
      : undefined;
  hud.updateTelemetry(carSpeed(focusCar) * 5.8, renderer.iso.getMode(), audio.getRaceSongTitle(), modeTag);
  raceBanner.update(session.race, player, true);
  onlineFinishOverlay.update(getOnlineWaitStatus(session.cars, session.race.phase));
  if (isSplit && hudP2) {
    hudP2.container.style.display = 'flex';
    hudP2.update(session.cars[1]!, session.race);
    if (splitDivider) splitDivider.style.display = 'block';
  }
  for (let i = 0; i < session.cars.length; i++) updateCar(session.carMeshes[i]!, session.cars[i]!, dt, alpha);
  if (isSplit) {
    renderer.iso.follow(interpolatedCarPos(session.carMeshes[0]!, session.cars[0]!, alpha, camPosScratch1), toThree(session.cars[0]!.vel.x, session.cars[0]!.vel.y, session.cars[0]!.vz, camVelScratch), false, dt, session.cars[0]!.heading, session.cars[0]!.boostTimer > 0);
    renderer.iso2.follow(interpolatedCarPos(session.carMeshes[1]!, session.cars[1]!, alpha, camPosScratch2), toThree(session.cars[1]!.vel.x, session.cars[1]!.vel.y, session.cars[1]!.vz, camVelScratch), false, dt, session.cars[1]!.heading, session.cars[1]!.boostTimer > 0);
  } else {
    renderer.iso.follow(interpolatedCarPos(session.carMeshes[focusIdx]!, focusCar, alpha, camPosScratch1), toThree(focusCar.vel.x, focusCar.vel.y, focusCar.vz, camVelScratch), false, dt, focusCar.heading, focusCar.boostTimer > 0);
  }
  updateSessionVisuals(session, renderer, camPosScratch1, dt);
  updatePositionNumbers(session.positionNumbers, session.cars, renderer.iso.getActiveCamera(), window.innerWidth, window.innerHeight, session.carMeshes);
  if (draw) drawScene();
  else needsDraw = true;
  drawMinimap(minimap, session.track, session.cars);
  if (minimapP2) drawMinimap(minimapP2, session.track, session.cars);
  if (session.race.phase !== lastPhase) {
    lastPhase = session.race.phase;
    results.setVisible(session.race.phase === 'finished');
    if (session.race.phase === 'finished') {
      const boss = PLANET_BOSSES[champ.planet];
      results.draw(session.race.results, { playerDriverId: champ.driver.id, playerName: champ.driver.name, bossName: boss.name, planetLabel: `${champ.planet.toUpperCase()} DIV ${champ.division}`, killBonus: (player.kills ?? 0) * 1000 });
      startPodiumCeremony(session.race.results, [champ.driver.name, 'Rip', 'Shred', boss.name], audio, (p, txt) => results.revealPlace(p, txt));
    }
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
  if (recentEvents.length >= 200) recentEvents.shift();
  recentEvents.push(seenEvents.has(name) ? name : `first ${name}`);
  seenEvents.add(name);
}

const loop = new FixedLoop({
  step(dt: number) {
    if (photoMode.isActive() || raceBanner.isPaused()) { audio.stopEngine(); return; }
    if (screenManager.getScreen() !== 'race') { audio.stopEngine(); markReady(); return; }
    tick++;
    const { cars, track, race, combat, carMeshes, hazards, hazardCooldowns } = session;
    const phase = race.phase;
    let inputs: InputState[] = [];
    if (replay.isActive()) {
      const next = replay.nextFrame(cars.length);
      if (next === 'skip') return;
      if (next === 'done') { results.setVisible(true); return; }
      inputs = next;
    } else {
      const teamMode = optionsOverlay.getTeamMode();
      const aiOpts = { teamMode, mines: combat.mines, legend: optionsOverlay.isLegendAi() || optionsOverlay.getEdition() === 'edition2027' };
      inputs = gatherRaceInputs(cars, track, phase, tick, input, isSplit, autopilotEnabled, aiOpts);
      if (phase === 'race') replay.record(inputs);
    }
    const prevArmors = cars.map((c) => c.armor);
    captureCarPoses(carMeshes, cars);
    stepRace(cars, inputs, track, race, dt, onlineArena.connected && !onlineArena.isSpectator() ? onlineArena.localPlayerIndex : 0, onlineArena.connected);
    syncOnlineRaceState(cars, race, tick);
    const activeTeamMode = replay.isActive() ? replay.getMetadata().teamMode : optionsOverlay.getTeamMode();
    if (phase !== 'countdown') stepCombat(combat, cars, inputs, track, dt, activeTeamMode);
    stepAllCarVisuals(carMeshes, cars, dt);
    blackBox.record(tick, race.phase, track, champ.raceNumber, cars, carMeshes);
    for (let i = 0; i < cars.length; i++) {
      if (prevArmors[i]! > 0 && cars[i]!.armor <= 0) logEvent('wreck');
      else if (prevArmors[i]! <= 0 && cars[i]!.armor > 0) { logEvent('respawn'); if (i === 0) playRespawnClaw(); }
    }
    handleSessionCombatFx(session, renderer, logEvent);
    if (phase !== 'countdown' && hazards.length > 0) {
      hazardEvents.length = 0;
      stepHazards(hazards, cars, hazardCooldowns, dt, hazardEvents);
      if (hazardEvents.length > 0) audio.handleEvents(hazardEvents);
    }
    if (race.phase === 'finished' || cars[0]!.armor <= 0) audio.stopEngine();
    else audio.updateEngine(carSpeed(cars[0]!), 38, cars[0]!.grounded);
    const carPositions = cars.map((c) => c.pos);
    if (combat.events.length > 0) audio.handleEvents(combat.events, carPositions);
    if (race.events.length > 0) {
      for (const ev of race.events) logEvent(ev.type);
      audio.handleEvents(race.events, carPositions);
    }
  },
  render(alpha: number) {
    const now = performance.now();
    const dt = Math.min((now - lastFrame) / 1000, 0.25);
    lastFrame = now;
    if (loop.manual && !needsDraw && !photoMode.isActive()) return;
    renderFrame(dt, true, alpha);
  },
});

const api: DebugApi = buildDebugApi({
  errors, loop, audio, renderFrame, drawScene, minimap, optionsOverlay, photoMode, renderer, toThree, logEvent, dumpBlackBox: () => blackBox.dump(),
  setAutopilot: (e) => { autopilotEnabled = e; },
  setInputOverride: (p, v) => input.setOverride(p, v),
  getNeedsDraw: () => needsDraw,
  setScreen: (name) => screenManager.setScreen(name as ScreenName),
  cars: session.cars, combat: session.combat, particles: session.particles, positionNumbers: session.positionNumbers,
  getRecentEvents: () => recentEvents.splice(0, recentEvents.length),
  getSnapshot: () => {
    const player = session.cars[0]!;
    return {
      tick, bootTimeMs: bootDurationMs, showroom: isShowroom, isSplit, planet: session.activePlanet,
      backend: renderer.getBackendName(),
      programCount: renderer.getProgramCount(), optionsOpen: optionsOverlay.isOpen(),
      track: { id: session.track.def.id, length: session.track.length, samples: session.track.samples },
      player: { x: player.pos.x, y: player.pos.y, z: player.z, heading: player.heading, speed: carSpeed(player), lap: player.lap.lap },
      cars: session.cars.map((c) => ({ x: c.pos.x, y: c.pos.y, z: c.z, heading: c.heading, speed: carSpeed(c), lap: c.lap.lap })),
      race: { phase: session.race.phase, lap: session.race.lap, position: session.race.position, laps: session.race.laps, results: session.race.results },
      combat: {
        kills: session.cars.map((c) => c.kills), armor: session.cars.map((c) => c.armor), charges: session.cars.map((c) => c.charges),
        projectiles: session.combat.projectiles.length, mines: session.combat.mines.length, hazards: session.hazards.length,
      },
      audio: { music: audio.options.music, sfx: audio.options.sfx, announcer: audio.options.announcer },
      championship: {
        driver: champ.driver.name, money: champ.money, score: champ.score,
        raceNumber: champ.raceNumber, planet: champ.planet, division: champ.division, screen: screenManager.getScreen(),
      },
    };
  },
});
window.__game = api;
loop.start();
