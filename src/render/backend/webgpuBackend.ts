// src/render/backend/webgpuBackend.ts - Native WebGPURenderer + TSL PostProcessing (GTAO + SSR + Physical Bloom + CSM 2048²)

import * as THREE from 'three';
import { WebGPURenderer, PostProcessing } from 'three/webgpu';
import { pass, mrt, output, normalView, float, vec4 } from 'three/tsl';
import { ao } from 'three/examples/jsm/tsl/display/GTAONode.js';
import { ssr } from 'three/examples/jsm/tsl/display/SSRNode.js';
import { bloom } from 'three/examples/jsm/tsl/display/BloomNode.js';
import { CSMShadowNode } from 'three/examples/jsm/csm/CSMShadowNode.js';

export interface WebGpuBackendHandle {
  readonly renderer: WebGPURenderer;
  readonly domElement: HTMLCanvasElement;
  readonly ready: Promise<boolean>;
  isReady(): boolean;
  attachCsm(sun: THREE.DirectionalLight, camera: THREE.Camera): void;
  setPixelRatio(dpr: number): void;
  setSize(w: number, h: number): void;
  render(scene: THREE.Scene, camera: THREE.Camera): void;
  dispose(): void;
}

/** True when real browser WebGPU should be used (always fallback to WebGL2 for headless Playwright unless ?webgpu=1). */
export function shouldUseWebGpu(): boolean {
  if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) return false;
  const qs = typeof window !== 'undefined' ? window.location.search : '';
  if (qs.includes('webgl=1')) return false;
  if (qs.includes('webgpu=1')) return true;
  return !navigator.webdriver;
}

export function createWebGpuBackend(container: HTMLElement): WebGpuBackendHandle {
  const renderer = new WebGPURenderer({
    antialias: true,
    powerPreference: 'high-performance',
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(container.clientWidth || 1280, container.clientHeight || 720);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.12;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  let initialized = false;
  let postProcessing: PostProcessing | null = null;
  let postCamera: THREE.Camera | null = null;
  let postScene: THREE.Scene | null = null;
  let csmNode: CSMShadowNode | null = null;
  let trackedSun: THREE.DirectionalLight | null = null;

  const ready = renderer
    .init()
    .then(() => {
      initialized = true;
      return true;
    })
    .catch(() => {
      initialized = false;
      return false;
    });

  function buildPostGraph(scene: THREE.Scene, camera: THREE.Camera): void {
    postScene = scene;
    postCamera = camera;
    // Three.js 0.180 SSRNode/GTAONode pass uniform(camera.isPerspectiveCamera) which is undefined on OrthographicCamera -> WGSL null uniform
    const camFlag = camera as { isPerspectiveCamera?: boolean };
    if (camFlag.isPerspectiveCamera === undefined) camFlag.isPerspectiveCamera = false;
    const pp = new PostProcessing(renderer);

    const scenePass = pass(scene, camera);
    scenePass.setMRT(
      mrt({
        output,
        normal: normalView,
      }),
    );

    const sceneColor = scenePass.getTextureNode('output');
    const sceneDepth = scenePass.getTextureNode('depth');
    const sceneNormal = scenePass.getTextureNode('normal');

    // 1. GTAO (Ground-Truth Ambient Occlusion — crevice darkening clamped safely to [0.38, 1.0])
    const aoPass = ao(sceneDepth, sceneNormal, camera);
    aoPass.resolutionScale = 0.75;
    aoPass.radius.value = 0.9;
    aoPass.scale.value = 1.35;
    aoPass.samples.value = 16;

    const aoFactor = aoPass.getTextureNode().r.clamp(0.38, 1.0);
    const occludedRgb = sceneColor.rgb.mul(aoFactor);

    // 2. SSR (Screen-Space Reflections on wet Chem VI steel & clearcoat car paint)
    const ssrPass = ssr(
      sceneColor,
      sceneDepth,
      sceneNormal,
      float(0.65),
      float(0.22),
      camera,
    );
    ssrPass.resolutionScale = 0.75;
    ssrPass.maxDistance.value = 28;
    ssrPass.thickness.value = 0.45;
    ssrPass.opacity.value = 0.6;

    const ssrTex = ssrPass.getTextureNode();
    const reflectedRgb = occludedRgb.add(ssrTex.rgb.mul(ssrTex.a).mul(0.55));
    const litNode = vec4(reflectedRgb, 1.0);

    // 3. Physical Bloom on plasma fire, refinery lights, headlights & nitro (force opaque alpha=1 for Metal WebGPU)
    const bloomPass = bloom(litNode, 0.52, 0.4, 0.78);
    pp.outputNode = vec4(reflectedRgb.add(bloomPass.rgb), 1.0);
    postProcessing = pp;
  }

  return {
    renderer,
    domElement: renderer.domElement,
    ready,
    isReady: () => initialized,
    attachCsm(sun: THREE.DirectionalLight, camera: THREE.Camera): void {
      trackedSun = sun;
      sun.shadow.mapSize.set(2048, 2048);
      if (camera instanceof THREE.PerspectiveCamera) {
        if (!csmNode) {
          csmNode = new CSMShadowNode(sun, {
            cascades: 3,
            maxFar: 260,
            mode: 'practical',
            lightMargin: 40,
          });
        }
        csmNode.camera = camera;
        sun.shadow.shadowNode = csmNode;
      } else {
        // Orthographic isometric camera uses native 2048² PCFSoft shadow frustum (leave shadowNode unset, never null!)
        if (sun.shadow.shadowNode) sun.shadow.shadowNode = undefined as never;
      }
    },
    setPixelRatio(dpr: number): void {
      renderer.setPixelRatio(dpr);
    },
    setSize(w: number, h: number): void {
      renderer.setSize(w, h);
    },
    render(scene: THREE.Scene, camera: THREE.Camera): void {
      if (!initialized) return;
      if (trackedSun && postCamera !== camera) {
        this.attachCsm(trackedSun, camera);
      }
      if (!postProcessing || postScene !== scene || postCamera !== camera) {
        buildPostGraph(scene, camera);
      }
      if (postProcessing) {
        postProcessing.render();
      } else {
        renderer.render(scene, camera);
      }
    },
    dispose(): void {
      csmNode?.dispose();
      renderer.dispose();
    },
  };
}
