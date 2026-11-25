// src/render/dynamicLights.ts - Zero-GC pooled dynamic PointLights (2-car headlights/nitro + 2 combat flashes)

import * as THREE from 'three';
import type { Vec2 } from '../sim/types';
import { toThree } from './coords';

export interface VehicleLightInput {
  pos: Vec2;
  z: number;
  heading: number;
  isBoost: boolean;
  alive: boolean;
}

export interface DynamicLightsHandle {
  group: THREE.Group;
  setEnabled(enabled: boolean): void;
  updateVehiclesGlow(vehicles: VehicleLightInput[]): void;
  triggerFlash(pos: Vec2, z: number, color: number, intensity: number, decayRate?: number): void;
  update(dt: number): void;
}

interface FlashSlot {
  light: THREE.PointLight;
  intensity: number;
  decay: number;
}

interface VehicleSlot {
  headlight: THREE.PointLight;
  nitro: THREE.PointLight;
}

const posScratch = new THREE.Vector3();

/**
 * Fixed zero-GC pool of 6 dynamic PointLights compiled upfront at boot (zero runtime shader recompiles):
 * - 2 vehicle headlight + nitro/exhaust underglow pairs (player + nearest rival / P2)
 * - 2 combat flash lights (weapon fire, hits, explosions)
 */
export function createDynamicLights(): DynamicLightsHandle {
  const group = new THREE.Group();
  group.name = 'dynamic-lights';

  const vehicleSlots: VehicleSlot[] = [0, 1].map(() => {
    const headlight = new THREE.PointLight(0xfff4d6, 0, 26, 1.8);
    const nitro = new THREE.PointLight(0x38bdf8, 0, 18, 1.8);
    group.add(headlight, nitro);
    return { headlight, nitro };
  });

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
        for (const s of vehicleSlots) {
          s.headlight.intensity = 0;
          s.nitro.intensity = 0;
        }
        for (const f of flashes) {
          f.intensity = 0;
          f.light.intensity = 0;
        }
      }
    },
    updateVehiclesGlow(vehicles: VehicleLightInput[]): void {
      for (let i = 0; i < vehicleSlots.length; i++) {
        const slot = vehicleSlots[i]!;
        const v = vehicles[i];
        if (!enabled || !v || !v.alive) {
          slot.headlight.intensity = 0;
          slot.nitro.intensity = 0;
          continue;
        }
        const fx = Math.cos(v.heading);
        const fy = Math.sin(v.heading);
        toThree(v.pos.x + fx * 4.5, v.pos.y + fy * 4.5, v.z + 1.4, posScratch);
        slot.headlight.position.copy(posScratch);
        slot.headlight.intensity = i === 0 ? 4.2 : 3.0;

        toThree(v.pos.x - fx * 2.4, v.pos.y - fy * 2.4, v.z + 0.9, posScratch);
        slot.nitro.position.copy(posScratch);
        slot.nitro.color.setHex(v.isBoost ? 0x00e5ff : 0xff5500);
        slot.nitro.intensity = v.isBoost ? 7.5 : 1.6;
      }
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
