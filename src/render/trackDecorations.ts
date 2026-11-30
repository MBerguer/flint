import * as THREE from 'three';
import type { TrackGeometry } from '../sim/track';
import { PLATEAU_BASE } from '../data/tuning';
import { toThree } from './coords';
import { CURB_HEIGHT } from './trackKit';
import { createChem6SilverCylinderPbr2K } from './chem6Pbr';

/** Creates the iconic bold red upward arrow painted on brushed silver steel (1:1 snes-start-grid.png). */
function createArrowPlaqueTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 96;
  c.height = 128;
  const g = c.getContext('2d')!;

  // Brushed silver steel backing matching the canisters
  const grad = g.createLinearGradient(0, 0, 96, 0);
  grad.addColorStop(0, '#8d99a6');
  grad.addColorStop(0.5, '#d5dde5');
  grad.addColorStop(1, '#8d99a6');
  g.fillStyle = grad;
  g.fillRect(0, 0, 96, 128);

  // Riveted panel frame
  g.lineWidth = 4;
  g.strokeStyle = '#333b44';
  g.strokeRect(3, 3, 90, 122);

  // Bold crimson-red upward arrow (1:1 snes-start-grid.png!)
  g.fillStyle = '#dc1420';
  g.strokeStyle = '#4a0408';
  g.lineWidth = 3;
  g.beginPath();
  g.moveTo(48, 16);
  g.lineTo(80, 56);
  g.lineTo(62, 56);
  g.lineTo(62, 108);
  g.lineTo(34, 108);
  g.lineTo(34, 56);
  g.lineTo(16, 56);
  g.closePath();
  g.fill();
  g.stroke();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Builds the iconic armored silver-chrome corner turret from snes-start-grid.png:
 * riveted silver steel base, glossy metallic dome, splayed dual heavy cannons, and glowing red cyclops eye.
 */
function createCornerTurret(outwardAngle: number): THREE.Group {
  const g = new THREE.Group();
  const silverPbr = createChem6SilverCylinderPbr2K();

  const silverMat = new THREE.MeshStandardMaterial({
    map: silverPbr.map,
    normalMap: silverPbr.normalMap,
    roughnessMap: silverPbr.roughnessMap,
    metalnessMap: silverPbr.metalnessMap,
    roughness: 0.24,
    metalness: 0.92,
    envMapIntensity: 1.4,
  });
  const darkMetalMat = new THREE.MeshStandardMaterial({ color: 0x262c34, roughness: 0.42, metalness: 0.85 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x990008,
    emissive: 0xff1616,
    emissiveIntensity: 3.2,
    roughness: 0.15,
  });

  // Heavy riveted silver cylindrical armor base + collar ring
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.75, 2.05, 1.7, 20), silverMat);
  base.position.y = 0.85;
  base.castShadow = true;
  g.add(base);
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.26, 20), darkMetalMat);
  collar.position.y = 1.65;
  g.add(collar);

  // Polished silver-chrome hemispherical dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.62, 22, 14, 0, Math.PI * 2, 0, Math.PI / 2), silverMat);
  dome.position.y = 1.7;
  dome.castShadow = true;
  g.add(dome);

  // Splayed twin heavy silver cannon barrels (matching snes-start-grid.png silhouette)
  for (const side of [-1, 1]) {
    const barrelGroup = new THREE.Group();
    barrelGroup.position.set(0.35, 2.15, side * 1.22);
    barrelGroup.rotation.y = side * -0.35;
    barrelGroup.rotation.z = 0.22;

    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 2.4, 14), silverMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.x = 1.1;
    barrelGroup.add(barrel);

    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.32, 14), darkMetalMat);
    muzzle.rotation.z = Math.PI / 2;
    muzzle.position.x = 2.25;
    barrelGroup.add(muzzle);
    g.add(barrelGroup);
  }

  // Recessed armored socket + glowing crimson-red cyclops eye
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.62, 0.35, 16), darkMetalMat);
  socket.rotation.z = Math.PI / 2;
  socket.position.set(1.48, 2.05, 0);
  g.add(socket);

  const eye = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 12), eyeMat);
  eye.position.set(1.64, 2.05, 0);
  g.add(eye);

  g.rotation.y = outwardAngle;
  return g;
}

/** Places the iconic silver twin-cannon corner turrets & red-arrow silver panels along Chem VI. */
export function buildTrackDecorations(track: TrackGeometry): THREE.Group {
  const group = new THREE.Group();
  group.name = 'track-decorations';

  const plaqueTex = createArrowPlaqueTexture();
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    roughness: 0.32,
    metalness: 0.78,
  });
  const plaqueGeo = new THREE.PlaneGeometry(1.75, 2.35);

  const n = track.samples.length;
  let lastTurretDist = -100;
  let lastPylonDist = -100;

  for (let i = 0; i < n; i++) {
    const s = track.samples[i]!;
    if (s.gap) continue;

    const nextS = track.samples[(i + 4) % n]!;
    let dHeading = nextS.heading - s.heading;
    while (dHeading > Math.PI) dHeading -= Math.PI * 2;
    while (dHeading < -Math.PI) dHeading += Math.PI * 2;

    const z = PLATEAU_BASE + s.z;
    const nx = -Math.sin(s.heading);
    const ny = Math.cos(s.heading);

    // Start-grid silver turret on the upper-right inside edge behind the grid (matching snes-start-grid.png!)
    const startTurretIdx = ((n - 26) % n + n) % n;
    if (i === startTurretIdx) {
      const innerSide = Math.cos(s.heading) < 0 ? -1 : 1;
      const cornerX = s.pos.x + nx * innerSide * (s.width / 2 + 2.0);
      const cornerY = s.pos.y + ny * innerSide * (s.width / 2 + 2.0);
      const tPos = toThree(cornerX, cornerY, z + CURB_HEIGHT - 0.6);
      const turret = createCornerTurret(-Math.PI * 0.25);
      turret.position.copy(tPos);
      group.add(turret);
    }

    // Iconic red up-arrow silver plaque on the camera-facing cliff wall right next to the 3-red-light cylinder
    const startPlaqueIdx = ((n - 14) % n + n) % n;
    if (i === startPlaqueIdx) {
      const camSide = Math.cos(s.heading) < 0 ? 1 : -1;
      const edgeX = s.pos.x + nx * camSide * (s.width / 2 + 1.9);
      const edgeY = s.pos.y + ny * camSide * (s.width / 2 + 1.9);
      const tPos = toThree(edgeX, edgeY, z - 2.6);
      const plaque = new THREE.Mesh(plaqueGeo, plaqueMat);
      plaque.position.copy(tPos);
      plaque.rotation.y = Math.atan2(nx * camSide, -ny * camSide);
      group.add(plaque);
    }

    // Corner detection for silver gun turrets (outside of curves)
    if (Math.abs(dHeading) > 0.25 && s.s - lastTurretDist > 34) {
      lastTurretDist = s.s;
      const side = dHeading < 0 ? 1 : -1;
      const cornerX = s.pos.x + nx * side * (s.width / 2 + 1.5);
      const cornerY = s.pos.y + ny * side * (s.width / 2 + 1.5);
      const tPos = toThree(cornerX, cornerY, z + CURB_HEIGHT - 0.5);
      const outwardAngle = s.heading + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      const turret = createCornerTurret(outwardAngle);
      turret.position.copy(tPos);
      group.add(turret);
    }

    // Iconic red up-arrow silver panels mounted on the outer cylinder walls
    if (Math.abs(dHeading) < 0.08 && s.s - lastPylonDist > 16) {
      lastPylonDist = s.s;
      for (const side of [1, -1]) {
        const edgeX = s.pos.x + nx * side * (s.width / 2 + 1.72);
        const edgeY = s.pos.y + ny * side * (s.width / 2 + 1.72);
        const tPos = toThree(edgeX, edgeY, z - 2.6);

        const pylon = new THREE.Mesh(plaqueGeo, plaqueMat);
        pylon.position.copy(tPos);
        pylon.rotation.y = s.heading + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
        group.add(pylon);
      }
    }
  }

  return group;
}
