import * as THREE from 'three';
import { TILE, type TrackGeometry } from '../../sim/track';
import { toThree } from '../coords';

export interface Chem6PropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export const CHEM6_PALETTE = {
  ground: 0xa8841e, // Rich mustard / ochre ground per ART-TARGET.md
  road: 0x0b0607, // Near-black asphalt
  cliff: 0x1a1a1f, // Canister wall grey
  edge: 0x8c8f96, // Metal curb
  railAccent: 0xd90015, // Deep ruby red
  sky: 0x141b18, // Toxic chlorine atmosphere
};

/** Creates a subtle repeating grid texture on dark maroon asphalt. */
export function createChem6RoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0b0607';
  ctx.fillRect(0, 0, 128, 128);

  ctx.strokeStyle = '#7a0d12';
  ctx.lineWidth = 2;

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

/** Builds an industrial storage tank / silo with a red warning band on the ground. */
function createSilo(simX: number, simY: number, scale = 1): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(toThree(simX, simY, 0));
  g.scale.setScalar(scale);

  const tankMat = new THREE.MeshStandardMaterial({ color: 0x6e737c, roughness: 0.5, metalness: 0.6 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xbb1111, roughness: 0.4 });

  const tank = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 7, 16), tankMat);
  tank.position.y = 3.5;
  tank.castShadow = true;
  g.add(tank);

  const cap = new THREE.Mesh(new THREE.SphereGeometry(2.2, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), tankMat);
  cap.position.y = 7;
  g.add(cap);

  const band = new THREE.Mesh(new THREE.CylinderGeometry(2.25, 2.25, 0.7, 16), bandMat);
  band.position.y = 4.5;
  g.add(band);

  return g;
}

/** Builds a horizontal industrial tank on saddle supports. */
function createHorizontalTank(simX: number, simY: number, rotY = 0): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(toThree(simX, simY, 0));
  g.rotation.y = rotY;

  const mat = new THREE.MeshStandardMaterial({ color: 0x828892, roughness: 0.4, metalness: 0.7 });
  const saddleMat = new THREE.MeshStandardMaterial({ color: 0x33373d, roughness: 0.8 });
  const bandMat = new THREE.MeshStandardMaterial({ color: 0xb91c1c, roughness: 0.4 });

  // Main cylinder
  const cylinder = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 7.5, 16), mat);
  cylinder.rotation.z = Math.PI / 2;
  cylinder.position.y = 1.8;
  cylinder.castShadow = true;
  g.add(cylinder);

  // End hemispherical caps
  for (const dx of [-3.75, 3.75]) {
    const cap = new THREE.Mesh(new THREE.SphereGeometry(1.5, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat);
    cap.rotation.z = dx > 0 ? -Math.PI / 2 : Math.PI / 2;
    cap.position.set(dx, 1.8, 0);
    g.add(cap);
  }

  // Saddle supports
  for (const dx of [-2.2, 2.2]) {
    const saddle = new THREE.Mesh(new THREE.BoxGeometry(0.8, 1.4, 3.4), saddleMat);
    saddle.position.set(dx, 0.7, 0);
    g.add(saddle);
  }

  // Red stripe band
  const band = new THREE.Mesh(new THREE.CylinderGeometry(1.53, 1.53, 0.6, 16), bandMat);
  band.rotation.z = Math.PI / 2;
  band.position.y = 1.8;
  g.add(band);

  return g;
}

/** Builds an industrial ground pipe run with support trestles. */
function createPipeRun(simX: number, simY: number, length: number, alongX: boolean): THREE.Group {
  const g = new THREE.Group();
  g.position.copy(toThree(simX, simY, 0));

  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x474c54, roughness: 0.5, metalness: 0.8 });
  const standMat = new THREE.MeshStandardMaterial({ color: 0x272a2e, roughness: 0.8 });

  const pipeGeo = new THREE.CylinderGeometry(0.35, 0.35, length, 10);
  const pipe = new THREE.Mesh(pipeGeo, pipeMat);
  if (alongX) {
    pipe.rotation.z = Math.PI / 2;
    pipe.position.set(length / 2, 0.9, 0);
  } else {
    pipe.rotation.x = Math.PI / 2;
    pipe.position.set(0, 0.9, -length / 2);
  }
  pipe.castShadow = true;
  g.add(pipe);

  // Support trestles along the pipe
  for (let s = 1.5; s < length; s += 5) {
    const stand = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.9, 0.5), standMat);
    if (alongX) stand.position.set(s, 0.45, 0);
    else stand.position.set(0, 0.45, -s);
    g.add(stand);
  }

  return g;
}

interface TorchLight {
  light: THREE.PointLight;
  flame: THREE.Mesh;
  baseIntensity: number;
}

/** Builds a flaming torch post with dynamic flickering light. */
function createTorch(simX: number, simY: number): { group: THREE.Group; torch: TorchLight } {
  const group = new THREE.Group();
  group.position.copy(toThree(simX, simY, 0));

  const postMat = new THREE.MeshStandardMaterial({ color: 0x2d3238, roughness: 0.8, metalness: 0.6 });
  const flameMat = new THREE.MeshStandardMaterial({
    color: 0xff6600,
    emissive: 0xff4400,
    emissiveIntensity: 2.0,
    roughness: 0.2,
  });

  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.25, 4.2, 8), postMat);
  post.position.y = 2.1;
  post.castShadow = true;
  group.add(post);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.2, 0.4, 8), postMat);
  cup.position.y = 4.2;
  group.add(cup);

  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.3, 0.8, 8), flameMat);
  flame.position.y = 4.7;
  group.add(flame);

  const light = new THREE.PointLight(0xff7722, 2.5, 24);
  light.position.set(0, 4.8, 0);
  group.add(light);

  return { group, torch: { light, flame, baseIntensity: 2.5 } };
}

/**
 * Builds all atmospheric 3D props for Chem VI:
 * Silos, horizontal tanks, ground pipe runs, and torches.
 */
export function buildChem6Props(track: TrackGeometry): Chem6PropsHandle {
  const group = new THREE.Group();
  group.name = 'chem6-props';

  const torches: TorchLight[] = [];

  // Infield and surrounding tanks
  const silos = [
    { x: 10, y: 195, s: 1.2 },
    { x: -12, y: 175, s: 1.1 },
    { x: 2.8 * TILE, y: 3.5 * TILE, s: 1.3 },
    { x: 4.5 * TILE, y: 4.2 * TILE, s: 1.1 },
    { x: 3.2 * TILE, y: 5.5 * TILE, s: 1.2 },
    { x: 5.0 * TILE, y: 2.8 * TILE, s: 1.0 },
  ];
  for (const s of silos) group.add(createSilo(s.x, s.y, s.s));

  // Horizontal storage tanks on the ground
  const hTanks = [
    { x: 25, y: 202, rot: 0 },
    { x: -8, y: 155, rot: Math.PI / 2 },
    { x: 3.8 * TILE, y: 3.2 * TILE, rot: 0.3 },
    { x: 4.8 * TILE, y: 5.0 * TILE, rot: -0.4 },
    { x: 2.2 * TILE, y: 5.0 * TILE, rot: Math.PI / 2 },
  ];
  for (const t of hTanks) group.add(createHorizontalTank(t.x, t.y, t.rot));

  // Industrial pipe lines on the ground
  group.add(createPipeRun(15, 198, 45, true));
  group.add(createPipeRun(-10, 140, 50, false));
  group.add(createPipeRun(2.5 * TILE, 3.8 * TILE, 35, true));
  group.add(createPipeRun(4.0 * TILE, 3.0 * TILE, 40, false));

  // Torches placed overlooking the track
  const torchPositions = [
    { x: 1.5 * TILE, y: 1.5 * TILE },
    { x: 6.5 * TILE, y: 1.5 * TILE },
    { x: 6.5 * TILE, y: 6.5 * TILE },
    { x: 1.5 * TILE, y: 6.5 * TILE },
    { x: 4.0 * TILE, y: 1.2 * TILE },
    { x: 4.0 * TILE, y: 6.8 * TILE },
  ];
  for (const pos of torchPositions) {
    const t = createTorch(pos.x, pos.y);
    group.add(t.group);
    torches.push(t.torch);
  }

  return {
    group,
    update(time: number) {
      for (let i = 0; i < torches.length; i++) {
        const t = torches[i]!;
        const noise = Math.sin(time * 12 + i * 2.3) * 0.4 + Math.cos(time * 24 + i * 1.7) * 0.2;
        t.light.intensity = t.baseIntensity + noise;
        t.flame.scale.set(1 + noise * 0.2, 1 + noise * 0.3, 1 + noise * 0.2);
      }
    },
  };
}
