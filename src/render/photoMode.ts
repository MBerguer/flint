import * as THREE from 'three';
import type { Renderer } from './renderer';
import type { Vec2 } from '../sim/types';
import { toThree } from './coords';
import { createWebGpuPhotoTracer, type WebGpuPhotoTracer } from './backend/webgpuPathTracer';

interface PathTracerInstance {
  bounces: number;
  samples: number;
  setScene(scene: THREE.Scene, camera: THREE.Camera): void;
  reset(): void;
  renderSample(): void;
}

export interface PhotoModeHandle {
  isActive(): boolean;
  toggle(focusPos?: Vec2, focusZ?: number): boolean;
  update(): void;
  getSamples(): number;
}

export function createPhotoMode(
  renderer: Renderer,
  parentUI: HTMLElement,
  getFocusTarget?: () => { pos: Vec2; z: number },
): PhotoModeHandle {
  let active = false;
  let pathTracer: PathTracerInstance | null = null;
  let webgpuTracer: WebGpuPhotoTracer | null = null;
  let pathTracerLoading = false;
  let photoCamera: THREE.PerspectiveCamera | null = null;
  let samples = 0;

  // On-screen overlay banner
  let banner: HTMLElement | null = null;
  if (typeof document !== 'undefined' && parentUI) {
    banner = document.createElement('div');
    banner.id = 'photo-mode-banner';
    banner.style.cssText = `
      display: none;
      position: absolute;
      bottom: 24px;
      left: 50%;
      transform: translateX(-50%);
      background: rgba(10, 15, 25, 0.9);
      border: 2px solid #38bdf8;
      border-radius: 8px;
      padding: 10px 24px;
      color: #fff;
      font-family: 'Courier New', monospace, sans-serif;
      font-weight: bold;
      font-size: 14px;
      box-shadow: 0 0 20px rgba(56, 189, 248, 0.5);
      z-index: 1000;
      pointer-events: none;
      text-align: center;
    `;
    parentUI.appendChild(banner);
  }

  function enter(focusPos?: Vec2, focusZ?: number): void {
    active = true;
    samples = 0;
    if (banner) {
      banner.style.display = 'block';
      banner.innerHTML = `<div>📷 PHOTO MODE (KEY 'P' TO EXIT)</div><div style="color: #38bdf8; margin-top: 4px;">INITIALIZING PATH TRACER...</div>`;
    }

    const width = renderer?.gl?.domElement?.clientWidth || 800;
    const height = renderer?.gl?.domElement?.clientHeight || 600;
    photoCamera = new THREE.PerspectiveCamera(40, width / height, 0.5, 500);

    const fallback = getFocusTarget ? getFocusTarget() : { pos: { x: 0, y: 0 }, z: 5 };
    const fp = focusPos ?? fallback.pos;
    const fz = focusZ !== undefined ? focusZ : fallback.z;
    const target = toThree(fp.x, fp.y, fz + 0.5);

    // Dramatic close cinematic camera angle
    photoCamera.position.set(target.x - 6, target.y + 4, target.z + 7);
    photoCamera.lookAt(target);

    if (renderer?.getBackendName?.() === 'webgpu' && renderer.webgpu?.isReady()) {
      if (!webgpuTracer) webgpuTracer = createWebGpuPhotoTracer(renderer.webgpu);
      webgpuTracer.reset();
    } else if (!pathTracer && renderer?.gl && !pathTracerLoading) {
      pathTracerLoading = true;
      void import('three-gpu-pathtracer')
        .then(({ WebGLPathTracer }) => {
          pathTracerLoading = false;
          const pt = new WebGLPathTracer(renderer.gl);
          pathTracer = pt as PathTracerInstance;
          pathTracer.bounces = 3;
          if (renderer?.scene && photoCamera) {
            pathTracer.setScene(renderer.scene, photoCamera);
            pathTracer.reset();
          }
        })
        .catch(() => {
          pathTracerLoading = false;
          pathTracer = null;
        });
    } else if (pathTracer && renderer?.scene && photoCamera) {
      try {
        pathTracer.setScene(renderer.scene, photoCamera);
        pathTracer.reset();
      } catch {
        pathTracer = null;
      }
    }
  }

  function exit(): void {
    active = false;
    if (banner) banner.style.display = 'none';
    if (pathTracer) {
      try {
        pathTracer.reset();
      } catch {}
    }
  }

  if (typeof window !== 'undefined') {
    window.addEventListener('keydown', (e) => {
      if (e.code === 'KeyP') {
        if (active) exit();
        else enter();
      }
    });
  }

  return {
    isActive() {
      return active;
    },
    toggle(focusPos?: Vec2, focusZ?: number) {
      if (active) exit();
      else enter(focusPos, focusZ);
      return active;
    },
    update() {
      if (!active) return;
      if (webgpuTracer && photoCamera && renderer?.getBackendName?.() === 'webgpu') {
        webgpuTracer.renderSample(renderer.scene, photoCamera);
        samples = webgpuTracer.samples;
        if (banner) {
          banner.innerHTML = `<div>📷 PHOTO MODE (KEY 'P' TO EXIT)</div><div style="color: #38bdf8; margin-top: 4px;">WEBGPU PATH TRACER &bull; SAMPLES: ${samples}</div>`;
        }
      } else if (pathTracer && photoCamera) {
        try {
          pathTracer.renderSample();
          samples = Math.floor(pathTracer.samples);
          if (banner) {
            banner.innerHTML = `<div>📷 PHOTO MODE (KEY 'P' TO EXIT)</div><div style="color: #38bdf8; margin-top: 4px;">PATH TRACER ACTIVE &bull; SAMPLES: ${samples}</div>`;
          }
        } catch {
          // If shader compilation or sample accumulation fails on headless context, render with perspective camera
          renderer.gl.render(renderer.scene, photoCamera);
          if (banner) {
            banner.innerHTML = `<div>📷 PHOTO MODE (KEY 'P' TO EXIT)</div><div style="color: #eab308; margin-top: 4px;">PHOTO CAMERA ACTIVE &bull; SAMPLES: 1</div>`;
          }
        }
      } else if (photoCamera) {
        renderer.gl.render(renderer.scene, photoCamera);
      }
    },
    getSamples() {
      return samples;
    },
  };
}
