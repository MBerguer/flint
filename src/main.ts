import * as THREE from 'three';
import { FixedLoop } from './core/loop';
import { KeyboardInput } from './core/input';
import { TILE } from './sim/track';
import { buildTrackFromSpec } from './sim/trackGrid';
import { CHEM6_1 } from './data/tracks/chem6-1';
import { Renderer } from './render/renderer';
import { buildPlateau, buildGround, type PlateauStyle } from './render/plateauMesh';
import { buildTrackMesh } from './render/trackMesh';
import { toThree } from './render/coords';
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

const PLATEAU: PlateauStyle = { road: 0x3a3f4a, edge: 0xd8d8d8, railHeight: 0.6, cliff: 0x22262f };
renderer.scene.add(buildGround());
renderer.scene.add(buildPlateau(track, PLATEAU));

// placeholder marker at the start line until cars exist
const marker = new THREE.Mesh(
  new THREE.BoxGeometry(TILE * 0.5, 1, TILE * 0.3),
  new THREE.MeshStandardMaterial({ color: 0xff3b30 }),
);
marker.castShadow = true;
marker.position.copy(toThree(0, 0, 0.5));
renderer.scene.add(marker);

let tick = 0;
const loop = new FixedLoop({
  step() {
    tick++;
  },
  render() {
    renderer.iso.follow(marker.position);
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
  setInput(player, value) {
    input.setOverride(player, value);
  },
  pixelStats() {
    return pixelStats(renderer.gl.domElement);
  },
  snapshot() {
    return { tick, track: { id: track.def.id, length: track.length } };
  },
};
window.__game = api;
loop.start();
