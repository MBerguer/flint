import * as THREE from 'three';
import type { TrackGeometry, TrackSample } from '../sim/track';
import { PLATEAU_BASE } from '../data/tuning';
import { toThree } from './coords';
import { CURB_WIDTH, CURB_HEIGHT } from './trackKit';

/** Creates a red up-arrow texture matching the SNES reference canisters. */
function createArrowPlaqueTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 96;
  const g = c.getContext('2d')!;

  // Deep crimson background
  g.fillStyle = '#99000a';
  g.fillRect(0, 0, 64, 96);

  // Dark border
  g.lineWidth = 4;
  g.strokeStyle = '#1a0002';
  g.strokeRect(2, 2, 60, 92);

  // White bold arrow pointing up
  g.fillStyle = '#ffffff';
  g.beginPath();
  g.moveTo(32, 14);
  g.lineTo(54, 42);
  g.lineTo(41, 42);
  g.lineTo(41, 80);
  g.lineTo(23, 80);
  g.lineTo(23, 42);
  g.lineTo(10, 42);
  g.closePath();
  g.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Builds an armored corner gun turret with dual cannon barrels and glowing red eye. */
function createCornerTurret(outwardAngle: number): THREE.Group {
  const g = new THREE.Group();

  const baseMat = new THREE.MeshStandardMaterial({ color: 0x32363e, roughness: 0.6, metalness: 0.7 });
  const domeMat = new THREE.MeshStandardMaterial({ color: 0x484f59, roughness: 0.4, metalness: 0.8 });
  const eyeMat = new THREE.MeshStandardMaterial({
    color: 0x550005,
    emissive: 0xd90416,
    emissiveIntensity: 1.5,
  });

  // Base collar
  const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.9, 1.4, 16), baseMat);
  base.position.y = 0.7;
  g.add(base);

  // Turret dome
  const dome = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), domeMat);
  dome.position.y = 1.4;
  g.add(dome);

  // Dual cannons pointing outward
  for (const dy of [-0.35, 0.35]) {
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 2.2, 10), domeMat);
    barrel.rotation.z = Math.PI / 2;
    barrel.position.set(1.2, 1.8, dy);
    g.add(barrel);

    // Muzzle ring
    const muzzle = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.35, 10), baseMat);
    muzzle.rotation.z = Math.PI / 2;
    muzzle.position.set(2.2, 1.8, dy);
    g.add(muzzle);
  }

  // Glowing red eye visor
  const eye = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.25, 0.7), eyeMat);
  eye.position.set(1.4, 2.2, 0);
  g.add(eye);

  g.rotation.y = outwardAngle;
  return g;
}

/** Detects corner turns along the track and places turrets and up-arrow signs. */
export function buildTrackDecorations(track: TrackGeometry): THREE.Group {
  const group = new THREE.Group();
  group.name = 'track-decorations';

  const plaqueTex = createArrowPlaqueTexture();
  const plaqueMat = new THREE.MeshStandardMaterial({
    map: plaqueTex,
    emissive: 0x330000,
    roughness: 0.4,
  });
  const plaqueGeo = new THREE.PlaneGeometry(1.3, 1.8);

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

    // Start area corner turret visible from the grid (matching snes-start-grid.png)
    if (i === 10) {
      const cornerX = s.pos.x - nx * (s.width / 2 + 1.4);
      const cornerY = s.pos.y - ny * (s.width / 2 + 1.4);
      const tPos = toThree(cornerX, cornerY, z + CURB_HEIGHT);
      const turret = createCornerTurret(s.heading - Math.PI * 0.7);
      turret.position.copy(tPos);
      group.add(turret);
    }

    // Corner detection for gun turrets (outside of sharp curves)
    if (Math.abs(dHeading) > 0.25 && s.s - lastTurretDist > 30) {
      lastTurretDist = s.s;
      // Outer side of the curve
      const side = dHeading < 0 ? 1 : -1;
      const cornerX = s.pos.x + nx * side * (s.width / 2 + 1.2);
      const cornerY = s.pos.y + ny * side * (s.width / 2 + 1.2);
      const tPos = toThree(cornerX, cornerY, z + CURB_HEIGHT);

      const outwardAngle = s.heading + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
      const turret = createCornerTurret(outwardAngle);
      turret.position.copy(tPos);
      group.add(turret);
    }

    // Up-arrow plaques on straightaways along outer wall
    if (Math.abs(dHeading) < 0.08 && s.s - lastPylonDist > 20) {
      lastPylonDist = s.s;
      for (const side of [1, -1]) {
        const edgeX = s.pos.x + nx * side * (s.width / 2 + 0.6);
        const edgeY = s.pos.y + ny * side * (s.width / 2 + 0.6);
        const tPos = toThree(edgeX, edgeY, z - 1.0);

        const pylon = new THREE.Mesh(plaqueGeo, plaqueMat);
        pylon.position.copy(tPos);
        pylon.rotation.y = s.heading + (side > 0 ? Math.PI / 2 : -Math.PI / 2);
        group.add(pylon);
      }
    }
  }

  return group;
}
