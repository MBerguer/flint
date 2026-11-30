// src/render/weatherFx.ts - Zero-GC GPU-instanced 3D atmospheric weather per planet

import * as THREE from 'three';

export interface WeatherFxHandle {
  group: THREE.Group;
  setEnabled(enabled: boolean): void;
  update(focusPos: THREE.Vector3, dt: number): void;
}

interface WeatherSpec {
  color: number;
  vx: number;
  vy: number;
  vz: number;
  scaleX: number;
  scaleY: number;
  scaleZ: number;
  opacity: number;
}

const PLANET_WEATHER: Record<string, WeatherSpec> = {
  nho: { color: 0xffffff, vx: -1.8, vy: -5.2, vz: 1.2, scaleX: 0.24, scaleY: 0.24, scaleZ: 0.24, opacity: 0.92 },
  inferno: { color: 0xff6b00, vx: 1.4, vy: 5.5, vz: -1.2, scaleX: 0.16, scaleY: 0.32, scaleZ: 0.16, opacity: 0.9 },
  bogmire: { color: 0x86efac, vx: -2.8, vy: -24.0, vz: 1.2, scaleX: 0.07, scaleY: 1.35, scaleZ: 0.07, opacity: 0.55 },
  newMojave: { color: 0xfdba74, vx: -16.0, vy: -1.8, vz: 4.5, scaleX: 0.45, scaleY: 0.1, scaleZ: 0.12, opacity: 0.5 },
  chem6: { color: 0xa3e635, vx: 0.8, vy: 2.2, vz: 0.6, scaleX: 0.35, scaleY: 0.35, scaleZ: 0.35, opacity: 0.32 },
  drakonis: { color: 0xc084fc, vx: 1.1, vy: 1.6, vz: -1.1, scaleX: 0.24, scaleY: 0.24, scaleZ: 0.24, opacity: 0.65 },
};

const COUNT = 200;
const BOX_XZ = 72;
const BOX_Y = 28;

export function createWeatherFx(planet: string): WeatherFxHandle {
  const group = new THREE.Group();
  group.name = 'weather-fx';

  const spec = PLANET_WEATHER[planet] ?? PLANET_WEATHER.chem6!;
  const geom = planet === 'nho' ? new THREE.SphereGeometry(0.65, 6, 5) : new THREE.BoxGeometry(1, 1, 1);
  const mat = new THREE.MeshBasicMaterial({
    color: spec.color,
    transparent: true,
    opacity: spec.opacity,
    depthWrite: false,
  });

  const mesh = new THREE.InstancedMesh(geom, mat, COUNT);
  mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  mesh.frustumCulled = false;
  group.add(mesh);

  const offsets = new Float32Array(COUNT * 3);
  const phases = new Float32Array(COUNT);
  for (let i = 0; i < COUNT; i++) {
    offsets[i * 3] = (Math.random() - 0.5) * BOX_XZ;
    offsets[i * 3 + 1] = Math.random() * BOX_Y;
    offsets[i * 3 + 2] = (Math.random() - 0.5) * BOX_XZ;
    phases[i] = Math.random() * Math.PI * 2;
  }

  const allowWebGpuSnow = typeof window !== 'undefined' && window.location.search.includes('webgpu=1');
  let enabled = !navigator.webdriver || (planet === 'nho' && allowWebGpuSnow);
  mesh.visible = enabled;
  let elapsed = 0;
  const dummy = new THREE.Object3D();

  function wrap(v: number, span: number): number {
    const half = span * 0.5;
    if (v > half) return v - span;
    if (v < -half) return v + span;
    return v;
  }

  return {
    group,
    setEnabled(v: boolean): void {
      enabled = v && (!navigator.webdriver || (planet === 'nho' && allowWebGpuSnow));
      mesh.visible = enabled;
    },
    update(focusPos: THREE.Vector3, dt: number): void {
      if (!enabled) return;
      const clampedDt = Math.min(dt, 0.08);
      elapsed += clampedDt;
      for (let i = 0; i < COUNT; i++) {
        const idx = i * 3;
        const flutter = Math.sin(elapsed * 2.2 + phases[i]!) * 0.6;
        let ox = offsets[idx]! + (spec.vx + flutter) * clampedDt;
        let oy = offsets[idx + 1]! + spec.vy * clampedDt;
        let oz = offsets[idx + 2]! + (spec.vz + flutter * 0.5) * clampedDt;

        ox = wrap(ox, BOX_XZ);
        oz = wrap(oz, BOX_XZ);
        if (oy < 0) oy += BOX_Y;
        else if (oy > BOX_Y) oy -= BOX_Y;

        offsets[idx] = ox;
        offsets[idx + 1] = oy;
        offsets[idx + 2] = oz;

        dummy.position.set(focusPos.x + ox, focusPos.y + oy - 2, focusPos.z + oz);
        dummy.scale.set(spec.scaleX, spec.scaleY, spec.scaleZ);
        dummy.updateMatrix();
        mesh.setMatrixAt(i, dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate = true;
    },
  };
}
