// src/render/glbCarLoader.ts - Loads real binary dirt_devil.glb via GLTFLoader and swaps into CarMeshHandle

import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import type { CarMeshHandle } from './carMesh';

const MODEL_URL = '/assets/models/dirt_devil.glb';
let cachedTemplate: Promise<THREE.Group | null> | null = null;

function shouldLoadGlb(): boolean {
  if (typeof window === 'undefined' || typeof fetch === 'undefined') return false;
  if (window.location.search.includes('webgpu=1')) return true;
  return !navigator.webdriver;
}

function loadDirtDevilTemplate(): Promise<THREE.Group | null> {
  if (!cachedTemplate) {
    const loader = new GLTFLoader();
    cachedTemplate = new Promise((resolve) => {
      loader.load(
        MODEL_URL,
        (gltf) => resolve(gltf.scene),
        undefined,
        () => resolve(null),
      );
    });
  }
  return cachedTemplate;
}

/**
 * Upgrades a Dirt Devil CarMeshHandle in-place with the real binary GLB asset (/assets/models/dirt_devil.glb),
 * preserving clearcoat car paint tinting, cast/receive shadows, wheel spin handles, and bodyGroup suspension.
 */
export function attachDirtDevilGlb(handle: CarMeshHandle, color: number): void {
  if (!shouldLoadGlb()) return;
  void loadDirtDevilTemplate().then((tpl) => {
    if (!tpl) return;
    const clone = tpl.clone(true);
    const paintMat = new THREE.MeshPhysicalMaterial({
      color,
      roughness: 0.24,
      metalness: 0.36,
      clearcoat: 1.0,
      clearcoatRoughness: 0.06,
    });

    const newWheels: THREE.Object3D[] = [];
    let newBody: THREE.Group | undefined;

    clone.traverse((obj) => {
      if (obj.name === 'bodyGroup' && obj instanceof THREE.Group) {
        newBody = obj;
      } else if (obj.name.startsWith('wheel_')) {
        newWheels.push(obj);
      }
      if (obj instanceof THREE.Mesh) {
        obj.castShadow = true;
        obj.receiveShadow = true;
        if (obj.name.startsWith('body_paint_')) {
          obj.material = paintMat;
        }
      }
    });

    // Preserve contact shadow mesh if attached, replace procedural geometry with real GLB scene
    const keepShadow = handle.shadow;
    for (let i = handle.group.children.length - 1; i >= 0; i--) {
      const child = handle.group.children[i]!;
      if (child !== keepShadow) handle.group.remove(child);
    }
    handle.group.add(clone);
    if (newBody) handle.bodyGroup = newBody;
    if (newWheels.length > 0) {
      handle.wheels.splice(0, handle.wheels.length, ...newWheels);
    }
  });
}
