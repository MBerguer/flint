// src/render/backend/webgpuPathTracer.ts - Real GPU temporal accumulation Photo Mode on WebGPURenderer + TSL

import * as THREE from 'three';
import { RenderTarget, HalfFloatType, QuadMesh, NodeMaterial } from 'three/webgpu';
import { texture, mix, uniform, vec4 } from 'three/tsl';
import type { WebGpuBackendHandle } from './webgpuBackend';

export interface WebGpuPhotoTracer {
  samples: number;
  reset(): void;
  renderSample(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void;
}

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

/**
 * Real GPU ping-pong temporal accumulator for WebGPU Photo Mode:
 * Renders Halton (2, 3) sub-pixel jittered projection frames into a HalfFloat RenderTarget,
 * blends each new sample with weight (1 / N) into the ping-pong accumulation buffer via TSL,
 * and presents the progressively converged anti-aliased image to the screen without wobble.
 */
export function createWebGpuPhotoTracer(backend: WebGpuBackendHandle): WebGpuPhotoTracer {
  let samples = 0;
  const w = Math.max(1, backend.domElement.width || 1280);
  const h = Math.max(1, backend.domElement.height || 720);

  const rtOpts = { type: HalfFloatType, depthBuffer: true };
  const currentRT = new RenderTarget(w, h, rtOpts);
  let accumReadRT = new RenderTarget(w, h, { type: HalfFloatType, depthBuffer: false });
  let accumWriteRT = new RenderTarget(w, h, { type: HalfFloatType, depthBuffer: false });

  const uWeight = uniform(1.0);
  const currentTexNode = texture(currentRT.texture);
  const prevTexNode = texture(accumReadRT.texture);

  const accumMat = new NodeMaterial();
  accumMat.fragmentNode = vec4(mix(prevTexNode.rgb, currentTexNode.rgb, uWeight), 1.0);
  const accumQuad = new QuadMesh(accumMat);

  const displayTexNode = texture(accumWriteRT.texture);
  const displayMat = new NodeMaterial();
  displayMat.fragmentNode = vec4(displayTexNode.rgb, 1.0);
  const displayQuad = new QuadMesh(displayMat);

  return {
    get samples() { return samples; },
    set samples(v: number) { samples = v; },
    reset(): void {
      samples = 0;
      uWeight.value = 1.0;
    },
    renderSample(scene: THREE.Scene, camera: THREE.PerspectiveCamera): void {
      if (!backend.isReady()) return;
      const rw = Math.max(1, backend.domElement.width || 1280);
      const rh = Math.max(1, backend.domElement.height || 720);
      if (currentRT.width !== rw || currentRT.height !== rh) {
        currentRT.setSize(rw, rh);
        accumReadRT.setSize(rw, rh);
        accumWriteRT.setSize(rw, rh);
        samples = 0;
      }

      samples++;
      // Sub-pixel Halton (2, 3) projection jitter (zero camera position wobble!)
      const jx = (halton(samples, 2) - 0.5) * 1.0;
      const jy = (halton(samples, 3) - 0.5) * 1.0;
      camera.setViewOffset(rw, rh, jx, jy, rw, rh);

      const r = backend.renderer;
      // 1. Render jittered sample into currentRT
      r.setRenderTarget(currentRT);
      r.render(scene, camera);
      camera.clearViewOffset();

      // 2. Temporally accumulate: mix(accumReadRT, currentRT, 1 / N) -> accumWriteRT
      uWeight.value = 1.0 / samples;
      prevTexNode.value = accumReadRT.texture;
      r.setRenderTarget(accumWriteRT);
      accumQuad.render(r);

      // 3. Present converged accumulation buffer to screen
      displayTexNode.value = accumWriteRT.texture;
      r.setRenderTarget(null);
      displayQuad.render(r);

      // 4. Ping-pong swap
      const tmp = accumReadRT;
      accumReadRT = accumWriteRT;
      accumWriteRT = tmp;
    },
  };
}
