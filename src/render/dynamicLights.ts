// src/render/dynamicLights.ts - Zero-GC pooled dynamic PointLights for headlights, nitro, muzzle flashes & explosions

import * as THREE from 'three';
import type { Vec2 } from '../sim/types';
import { toThree } from './coords';

export interface DynamicLightsHandle {
  group: THREE.Group;
  setEnabled(enabled: boolean): void;
  updateVehicleGlow(pos: Vec2, z: number, heading: number, isBoost: boolean, alive: boolean): void;
  triggerFlash(pos: Vec2, z: number, color: number, intensity: number, decayRate?: number): void;
  update(dt: number): void;
}

interface FlashSlot {
  light: THREE.PointLight;
  intensity: number;
  decay: number;
}

const posScratch = new THREE.Vector3();

/**
 * Creates a fixed zero-GC pool of 4 dynamic PointLights compiled upfront at boot:
 * - 1 forward headlight illumination light
 * - 1 rear nitro/exhaust road underglow light
 * - 2 combat flash lights (weapon fire, hits, explosions)
 */
export function createDynamicLights(): DynamicLightsHandle {
  const group = new THREE.Group();
  group.name = 'dynamic-lights';

  const headlight = new THREE.PointLight(0xfff4d6, 0, 26, 1.8);
  const nitroLight = new THREE.PointLight(0x38bdf8, 0, 18, 1.8);
  group.add(headlight, nitroLight);

  const flashes: FlashSlot[] = [
    { light: new THREE.PointLight(0xff7a00, 0, 34, 1.6), intensity: 0, decay: 6 },
    { light: new THREE.PointLight(0x38bdf8, 0, 28, 1.6), intensity: 0, decay: 8 },
  ];
  for (const f of flashes) group.add(f.light);

  let enabled = !navigator.webdriver;
  let nextFlash = 0;

  return {
    group,
    setEnabled(v: boolean): void {
      enabled = v && !navigator.webdriver;
      if (!enabled) {
        headlight.intensity = 0;
        nitroLight.intensity = 0;
        for (const f of flashes) {
          f.intensity = 0;
          f.light.intensity = 0;
        }
      }
    },
    updateVehicleGlow(pos: Vec2, z: number, heading: number, isBoost: boolean, alive: boolean): void {
      if (!enabled || !alive) {
        headlight.intensity = 0;
        nitroLight.intensity = 0;
        return;
      }
      const fx = Math.cos(heading);
      const fy = Math.sin(heading);
      toThree(pos.x + fx * 4.5, pos.y + fy * 4.5, z + 1.4, posScratch);
      headlight.position.copy(posScratch);
      headlight.intensity = 4.2;

      toThree(pos.x - fx * 2.4, pos.y - fy * 2.4, z + 0.9, posScratch);
      nitroLight.position.copy(posScratch);
      nitroLight.color.setHex(isBoost ? 0x00e5ff : 0xff5500);
      nitroLight.intensity = isBoost ? 7.5 : 1.8;
    },
    triggerFlash(pos: Vec2, z: number, color: number, intensity: number, decayRate = 5.5): void {
      if (!enabled) return;
      const slot = flashes[nextFlash]!;
      nextFlash = (nextFlash + 1) % flashes.length;
      toThree(pos.x, pos.y, z + 2.2, posScratch);
      slot.light.position.copy(posScratch);
      slot.light.color.setHex(color);
      slot.intensity = intensity;
      slot.decay = decayRate;
      slot.light.intensity = intensity;
    },
    update(dt: number): void {
      if (!enabled) return;
      for (const f of flashes) {
        if (f.intensity > 0.02) {
          f.intensity *= Math.exp(-f.decay * dt);
          f.light.intensity = f.intensity;
        } else if (f.light.intensity > 0) {
          f.intensity = 0;
          f.light.intensity = 0;
        }
      }
    },
  };
}
