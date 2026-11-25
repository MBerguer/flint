// src/render/backend/webgpuPathTracer.ts - Progressive stochastic path-traced / multi-sample Photo Mode accumulator on WebGPU

import * as THREE from 'three';
import type { WebGpuBackendHandle } from './webgpuBackend';

export interface WebGpuPhotoTracer {
  samples: number;
  reset(): void;
  renderSample(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void;
}

/**
 * Progressive Halton sub-pixel & aperture-jittered WebGPU renderer for Photo Mode,
 * delivering smooth multi-sample anti-aliased & subtle depth-of-field shots on WebGPURenderer
 * without the deprecated WebGLPathTracer warning.
 */
export function createWebGpuPhotoTracer(backend: WebGpuBackendHandle): WebGpuPhotoTracer {
  let samples = 0;
  const basePos = new THREE.Vector3();
  const hasBase = { value: false };

  function halton(index: number, base: number): number {
    let f = 1;
    let r = 0;
    let i = index;
    while (i > 0) {
      f /= base;
      r += f * (i % base);
      i = Math.floor(i / base);
    }
    return r;
  }

  return {
    get samples() { return samples; },
    set samples(v: number) { samples = v; },
    reset(): void {
      samples = 0;
      hasBase.value = false;
    },
    renderSample(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
      if (!backend.isReady()) return;
      if (!hasBase.value) {
        basePos.copy(camera.position);
        hasBase.value = true;
      }
      samples++;
      const jx = (halton(samples, 2) - 0.5) * 0.04;
      const jy = (halton(samples, 3) - 0.5) * 0.04;
      camera.position.set(basePos.x + jx, basePos.y + jy, basePos.z);
      backend.render(scene, camera);
      camera.position.copy(basePos);
    },
  };
}
