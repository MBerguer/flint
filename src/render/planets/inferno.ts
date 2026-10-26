import * as THREE from 'three';
import type { TrackGeometry } from '../../sim/track';
import { toThree } from '../coords';

export const INFERNO_PALETTE = {
  sky: 0x220505, // Volcanic smoky twilight
  ground: 0x7f1d1d, // Red molten lava plain
  road: 0x18181b, // Dark charcoal basalt stone
  edge: 0xef4444, // Molten red rails
  cliff: 0x09090b, // Black obsidian cliff walls
  railAccent: 0xf97316,
} as const;

export interface InfernoPropsHandle {
  group: THREE.Group;
  update(time: number, dt: number): void;
}

export function createInfernoRoadTexture(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 64;
  canvas.height = 64;
  const ctx = canvas.getContext('2d')!;

  // Dark basalt stone base
  ctx.fillStyle = '#18181b';
  ctx.fillRect(0, 0, 64, 64);

  // Red magma veins through cracked stone
  ctx.strokeStyle = '#b91c1c';
  ctx.lineWidth = 1;
  ctx.beginPath();
  // Draw jagged magma cracks
  ctx.moveTo(0, 16);
  ctx.lineTo(24, 20);
  ctx.lineTo(36, 12);
  ctx.lineTo(64, 28);

  ctx.moveTo(12, 48);
  ctx.lineTo(32, 40);
  ctx.lineTo(48, 52);
  ctx.lineTo(64, 44);
  ctx.stroke();

  // Emissive orange micro-cracks
  ctx.fillStyle = '#ea580c';
  for (let i = 0; i < 6; i++) {
    const rx = (i * 19) % 56 + 4;
    const ry = (i * 29) % 56 + 4;
    ctx.fillRect(rx, ry, 2, 2);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(8, 8);
  return texture;
}

export function buildInfernoProps(track: TrackGeometry): InfernoPropsHandle {
  const group = new THREE.Group();
  group.name = 'inferno-props';

  // Obsidian rock material
  const obsidianMat = new THREE.MeshStandardMaterial({
    color: 0x18181b,
    roughness: 0.4,
    metalness: 0.8,
  });

  // Magma glow material
  const magmaMat = new THREE.MeshStandardMaterial({
    color: 0xef4444,
    emissive: 0xd97706,
    roughness: 0.2,
  });

  const fireLights: THREE.PointLight[] = [];

  const sampleCount = track.samples.length;
  const propInterval = Math.max(1, Math.floor(sampleCount / 6));

  for (let i = 0; i < sampleCount; i += propInterval) {
    const smp = track.samples[i]!;
    const fwd = { x: Math.cos(smp.heading), y: Math.sin(smp.heading) };
    const right = { x: -fwd.y, y: fwd.x };
    const dist = 16;
    const px = smp.pos.x + right.x * dist;
    const py = smp.pos.y + right.y * dist;
    const tPos = toThree(px, py, 0);

    // Jagged obsidian monolith spire
    const spireGroup = new THREE.Group();
    const spireGeom = new THREE.ConeGeometry(1.6, 5.5, 5);
    const spire = new THREE.Mesh(spireGeom, obsidianMat);
    spire.position.y = 2.75;
    spire.rotation.y = (i * 0.7);
    spireGroup.add(spire);

    // Glowing magma band
    const bandGeom = new THREE.TorusGeometry(1.2, 0.25, 6, 8);
    const band = new THREE.Mesh(bandGeom, magmaMat);
    band.rotation.x = Math.PI / 2;
    band.position.y = 2.0;
    spireGroup.add(band);

    spireGroup.position.set(tPos.x, tPos.y, tPos.z);
    group.add(spireGroup);

    // Opposite side: Flame torch totem
    const opX = smp.pos.x - right.x * (dist + 2);
    const opY = smp.pos.y - right.y * (dist + 2);
    const opPos = toThree(opX, opY, 0);

    const torchGroup = new THREE.Group();
    const postGeom = new THREE.CylinderGeometry(0.5, 0.7, 3.5, 6);
    const post = new THREE.Mesh(postGeom, obsidianMat);
    post.position.y = 1.75;
    torchGroup.add(post);

    const flameGeom = new THREE.ConeGeometry(0.7, 1.6, 6);
    const flame = new THREE.Mesh(flameGeom, magmaMat);
    flame.position.y = 3.9;
    torchGroup.add(flame);

    const light = new THREE.PointLight(0xff5500, 1.2, 18);
    light.position.y = 4.2;
    torchGroup.add(light);
    fireLights.push(light);

    torchGroup.position.set(opPos.x, opPos.y, opPos.z);
    group.add(torchGroup);
  }

  return {
    group,
    update(time: number, _dt: number) {
      // Dynamic flame flicker
      for (let i = 0; i < fireLights.length; i++) {
        const l = fireLights[i]!;
        l.intensity = 1.0 + 0.4 * Math.sin(time * 12 + i * 2.1);
      }
    },
  };
}
