import * as THREE from 'three';
import { TILE, type TrackGeometry } from '../../sim/track';

export interface Chem6PropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export const CHEM6_PALETTE = {
  ground: 0x786333, // Mustard / ochre dirt
  road: 0x2b1e28, // Dark maroon asphalt
  cliff: 0x1c1e24, // Industrial canister / cliff grey
  edge: 0xd8d8d8, // Rail edge
  railAccent: 0xd92626, // Red dots / warning marks
  sky: 0x141b18, // Toxic chlorine/methane atmosphere
};

/** Creates a subtle repeating grid texture on dark maroon asphalt. */
export function createChem6RoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  // Dark maroon base
  ctx.fillStyle = '#2d1f2a';
  ctx.fillRect(0, 0, 128, 128);

  // Subtle grid lines
  ctx.strokeStyle = '#382835';
  ctx.lineWidth = 2;

  // Longitudinal and cross lines
  for (let i = 0; i <= 128; i += 32) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 128);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(128, i);
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(1, 10);
  return texture;
}

/** Builds an industrial storage tank / silo with a red warning band. */
function createSilo(x: number, z: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const tankMat = new THREE.MeshStandardMaterial({ color: 0x5a6068, roughness: 0.6, metalness: 0.5 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xcc2222, roughness: 0.5 });

  // Main cylinder
  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 7, 16), tankMat);
  tank.position.y = 3.5;
  tank.castShadow = true;
  g.add(tank);

  // Dome cap
  const cap = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), tankMat);
  cap.position.y = 7;
  g.add(cap);

  // Red stripe band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.7, 16), bandMat);
  band.position.y = 4.5;
  g.add(band);

  return g;
}

/** Builds a science dome bunker. */
function createBunker(x: number, z: number): THREE.Group {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const bunkerMat = new THREE.MeshStandardMaterial({ color: 0x484e55, roughness: 0.7, metalness: 0.4 });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(3.5, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), bunkerMat);
  dome.castShadow = true;
  g.add(dome);

  // Air vent on top
  const vent = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 1, 8), bunkerMat);
  vent.position.y = 3.5;
  g.add(vent);

  return g;
}

interface TorchLight {
  light: THREE.PointLight;
  flame: THREE.Mesh;
  baseIntensity: number;
}

/** Builds a flaming torch post with dynamic flickering light. */
function createTorch(x: number, z: number): { group: THREE.Group; torch: TorchLight } {
  const group = new THREE.Group();
  group.position.set(x, 0, z);

  const postMat = new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.8, metalness: 0.6 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xff6600,
    emissive: 0xff4400,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  // Post pipe
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 4.2, 8), postMat);
  post.position.y = 2.1;
  post.castShadow = true;
  group.add(post);

  // Fire cup
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.2, 0.4, 8), postMat);
  cup.position.y = 4.2;
  group.add(cup);

  // Flame teardrop
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), flameMat);
  flame.position.y = 4.7;
  group.add(flame);

  // Dynamic light
  const light = new THREE.PointLight(0xff7722, 2.5, 24);
  light.position.set(0, 4.8, 0);
  group.add(light);

  return { group, torch: { light, flame, baseIntensity: 2.5 } };
}

/**
 * Builds all atmospheric 3D props for Chem VI:
 * Silos, torches with animated flickers, bunkers, and industrial installations.
 */
export function buildChem6Props(track: TrackGeometry): Chem6PropsHandle {
  const group = new THREE.Group();
  group.name = 'chem6-props';

  const torches: TorchLight[] = [];

  // Infield props (inside the 8x8 perimeter track)
  // Center is roughly x: (3.5 to 4.5)*TILE, z: (3.5 to 4.5)*TILE
  const infieldSilos = [
    { x: -20, z: 165, s: 1.1 },
    { x: 35, z: 145, s: 1.0 },
    { x: 3.0 * TILE, z: 2.5 * TILE, s: 1.2 },
    { x: 4.5 * TILE, z: 2.8 * TILE, s: 1.0 },
    { x: 2.6 * TILE, z: 4.2 * TILE, s: 0.9 },
    { x: 5.2 * TILE, z: 4.8 * TILE, s: 1.1 },
  ];
  for (const s of infieldSilos) group.add(createSilo(s.x, s.z, s.s));

  group.add(createBunker(3.8 * TILE, 3.8 * TILE));

  // Flaming torches placed along the infield perimeter overlooking the road
  const torchPositions = [
    { x: 1.5 * TILE, z: 1.5 * TILE },
    { x: 6.5 * TILE, z: 1.5 * TILE },
    { x: 6.5 * TILE, z: 6.5 * TILE },
    { x: 1.5 * TILE, z: 6.5 * TILE },
    { x: 4.0 * TILE, z: 1.2 * TILE },
    { x: 4.0 * TILE, z: 6.8 * TILE },
  ];
  for (const pos of torchPositions) {
    const t = createTorch(pos.x, pos.z);
    group.add(t.group);
    torches.push(t.torch);
  }

  // Crates cluster
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x5a4a35, roughness: 0.9 });
  const crateGeo = new THREE.BoxGeometry(1.2, 1.2, 1.2);
  const crateLocs = [
    { x: 3.5 * TILE, z: 2.0 * TILE },
    { x: 3.6 * TILE, z: 2.0 * TILE, y: 1.2 },
    { x: 4.8 * TILE, z: 2.2 * TILE },
  ];
  for (const c of crateLocs) {
    const box = new THREE.Mesh(crateGeo, crateMat);
    box.position.set(c.x, (c.y ?? 0) + 0.6, c.z);
    box.castShadow = true;
    group.add(box);
  }

  return {
    group,
    update(time: number, dt: number) {
      // Animate flame flicker
      for (let i = 0; i < torches.length; i++) {
        const t = torches[i]!;
        const noise = Math.sin(time * 12 + i * 2.3) * 0.4 + Math.cos(time * 24 + i * 1.7) * 0.2;
        t.light.intensity = t.baseIntensity + noise;
        t.flame.scale.set(1 + noise * 0.2, 1 + noise * 0.3, 1 + noise * 0.2);
      }
    },
  };
}
