// src/render/glbCarLoader.ts - Loads all 5 binary hero-grade .glb car models via GLTFLoader with caching & clearcoat tinting

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CarMeshHandle } from './carMesh';
import type { CarModelType } from './carModels';

const MODEL_URLS: Record<CarModelType, string> = {
  dirtDevil: '/assets/models/dirt_devil.glb',
  marauder: '/assets/models/marauder.glb',
  airBlade: '/assets/models/air_blade.glb',
  battleTrak: '/assets/models/battle_trak.glb',
  havac: '/assets/models/havac.glb',
};

const templateCache = new Map<CarModelType, Promise<THREE.Group | null>>();

function shouldLoadGlb(): boolean {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  if (window.location.search.includes('webgpu=1')) return true;
  return !navigator.webdriver;
}

function loadCarTemplate(model: CarModelType): Promise<THREE.Group | null> {
  const existing = templateCache.get(model);
  if (existing) return existing;
  const loader = new GLTFLoader();
  const url = MODEL_URLS[model];
  const promise = new Promise<THREE.Group | null>((resolve) => {
    loader.load(
      url,
      (gltf) => resolve(gltf.scene),
      undefined,
      () => resolve(null),
    );
  });
  templateCache.set(model, promise);
  return promise;
}

/**
 * Upgrades any of the 5 CarMeshHandles in-place with its real binary .glb asset (/assets/models/*.glb),
 * preserving clearcoat car paint tinting, cast/receive shadows, wheel spin handles, and bodyGroup suspension.
 */
export function attachCarGlb(model: CarModelType, handle: CarMeshHandle, color: number): void {
  if (!shouldLoadGlb()) return;
  void loadCarTemplate(model).then((tpl) => {
    if (!tpl) return;
    const clone = tpl.clone(true);
    const paintMat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.22,
      metalness: 0.38,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const wheelMap = new Map<string, THREE.Object3D>();
    let newBody: THREE.Group | undefined;

    clone.traverse((obj) => {
      if (obj.name === 'bodyGroup' && obj instanceof THREE.Group) {
        newBody = obj;
      } else if (obj.name.startsWith('wheel_')) {
        // glTF imports quaternions with default 'XYZ' Euler order; restore 'YXZ' so wheel.rotation.x spins on the axle!
        obj.rotation.order = 'YXZ';
        obj.rotation.set(0, Math.PI / 2, 0);
        wheelMap.set(obj.name, obj);
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name.startsWith('body_paint_')) {
          obj.material = paintMat;
        }
      }
    });

    // Preserve deterministic [fl, fr, rl, rr] order so front-wheel steering always targets the front axle
    const orderedWheelNames = ['wheel_fl', 'wheel_fr', 'wheel_rl', 'wheel_rr'];
    const newWheels: THREE.Object3D[] = [];
    for (const wn of orderedWheelNames) {
      const w = wheelMap.get(wn);
      if (w) newWheels.push(w);
    }
    for (const [wn, w] of wheelMap) {
      if (!orderedWheelNames.includes(wn)) newWheels.push(w);
    }

    const keepShadow = handle.shadow;
    for (let i = handle.group.children.length - 1; i >= 0; i--) {
      const child = handle.group.children[i]!;
      if (child !== keepShadow) handle.group.remove(child);
    }
    handle.group.add(clone);
    if (newBody) {
      newBody.userData.baseY = newBody.position.y;
      handle.bodyGroup = newBody;
    }
    if (newWheels.length > 0) {
      handle.wheels.splice(0, handle.wheels.length, ...newWheels);
    }
  });
}

/** Backwards-compatible helper for Dirt Devil. */
export function attachDirtDevilGlb(handle: CarMeshHandle, color: number): void {
  attachCarGlb('dirtDevil', handle, color);
}
