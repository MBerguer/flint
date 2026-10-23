import { FixedLoop } from './core/loop';
import { KeyboardInput } from './core/input';
import { buildTrackFromSpec } from './sim/trackGrid';
import { CHEM6_1 } from './data/tracks/chem6-1';
import { Renderer } from './render/renderer';
import { buildPlateau, buildGround, type PlateauStyle } from './render/plateauMesh';
import { buildTrackMesh } from './render/trackMesh';
import { buildCar, updateCar, type CarMeshHandle } from './render/carMesh';
import { toThree } from './render/coords';
import { createCar, carSpeed, stepCar, type CarState } from './sim/car';
import { stepLaps } from './sim/race';
import { pixelStats, type DebugApi } from './debug';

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
const track = buildTrackFromSpec(CHEM6_1);
const player: CarState = createCar({ pos: { x: 0, y: 0 }, z: 0, heading: 0 });
const carMesh: CarMeshHandle = buildCar();

const PLATEAU: PlateauStyle = { road: 0x3a3f4a, edge: 0xd8d8d8, railHeight: 0.6, cliff: 0x22262f };
renderer.scene.add(buildGround());
renderer.scene.add(buildPlateau(track, PLATEAU));
renderer.scene.add(carMesh.group);

let tick = 0;
let lastFrame = performance.now();
const loop = new FixedLoop({
  step(dt: number) {
    tick++;
    stepCar(player, input.read(0), track, dt);
    stepLaps([player], track, dt);
  },
  render() {
    const now = performance.now();
    const dt = Math.min((now - lastFrame) / 1000, 0.25);
    lastFrame = now;
    updateCar(carMesh, player, dt);
    renderer.iso.follow(toThree(player.pos.x, player.pos.y, player.z), toThree(player.vel.x, player.vel.y, player.vz));
    renderer.render();
    api.ready = true;
  },
});

const api: DebugApi = {
  ready: false,
  errors,
  setManual(manual) {
    loop.manual = manual;
  },
  step(n) {
    loop.stepN(n);
    renderer.render();
  },
  setInput(player: number, value) {
    input.setOverride(player, value);
  },
  pixelStats() {
    return pixelStats(renderer.gl.domElement);
  },
  snapshot() {
    return {
      tick,
      track: { id: track.def.id, length: track.length },
      player: { x: player.pos.x, y: player.pos.y, z: player.z, heading: player.heading, speed: carSpeed(player) },
    };
  },
};
window.__game = api;
loop.start();
