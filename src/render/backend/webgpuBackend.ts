// src/render/backend/webgpuBackend.ts - Native WebGPURenderer + TSL PostProcessing (GTAO + Per-Pixel MRT SSR + Physical Bloom + CSM 2048²)

import * as THREE from 'three';
import { WebGPURenderer, PostProcessing } from 'three/webgpu';
import { pass, mrt, output, normalView, metalness, roughness, vec2, vec4 } from 'three/tsl';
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
  render(scene: THREE.Scene, camera: THREE.Camera, quality?: string): void;
  dispose(): void;
}

/** True when real desktop browser WebGPU should be used (mobile defaults to 60fps WebGL2 unless ?webgpu=1). */
export function shouldUseWebGpu(): boolean {
  if (typeof navigator === 'undefined' || !('gpu' in navigator) || !navigator.gpu) return false;
  const qs = typeof window !== 'undefined' ? window.location.search : '';
  if (qs.includes('webgl=1')) return false;
  if (qs.includes('webgpu=1')) return true;
  if (navigator.webdriver) return false;
  const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);
  return !isMobile;
}

interface MrtAwareMaterial {
  mrtNode?: unknown;
}

const MATTE_MRT_OVERRIDE = mrt({ metalrough: vec2(0.0, 1.0) });

/**
 * Ensures every non-PBR material (MeshBasicMaterial, SpriteMaterial, LineBasicMaterial) writes
 * matte metalrough=(0, 1) into the MRT so per-pixel PBR metalness/roughness SSR never hits null uniforms.
 */
function tagNonPbrMaterialsForMrt(scene: THREE.Scene): void {
  scene.traverse((obj) => {
    const mesh = obj as THREE.Mesh;
    if (!mesh.material) return;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    for (const mat of mats) {
      if (!(mat instanceof THREE.MeshStandardMaterial) && !(mat instanceof THREE.MeshPhysicalMaterial)) {
        const m = mat as MrtAwareMaterial;
        if (!m.mrtNode) m.mrtNode = MATTE_MRT_OVERRIDE;
      }
    }
  });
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
  let postFailed = false;
  let postQuality = '';
  let postCamera: THREE.Camera | null = null;
  let postScene: THREE.Scene | null = null;
  let csmNode: CSMShadowNode | null = null;
  let trackedSun: THREE.DirectionalLight | null = null;
  let lastTaggedChildren = -1;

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

  function buildPostGraph(scene: THREE.Scene, camera: THREE.Camera, quality: string): void {
    postScene = scene;
    postCamera = camera;
    postQuality = quality;
    tagNonPbrMaterialsForMrt(scene);

    // Three.js 0.180 SSRNode/GTAONode pass uniform(camera.isPerspectiveCamera) which is undefined on OrthographicCamera
    const camFlag = camera as { isPerspectiveCamera?: boolean };
    if (camFlag.isPerspectiveCamera === undefined) camFlag.isPerspectiveCamera = false;

    const isExtreme = quality === 'extreme';
    const pp = new PostProcessing(renderer);
    const scenePass = pass(scene, camera);
    scenePass.setMRT(
      mrt({
        output,
        normal: normalView,
        metalrough: vec2(metalness, roughness),
      }),
    );

    const sceneColor = scenePass.getTextureNode('output');
    const sceneDepth = scenePass.getTextureNode('depth');
    const sceneNormal = scenePass.getTextureNode('normal');
    const sceneMetalRough = scenePass.getTextureNode('metalrough');

    // 1. GTAO (Ground-Truth Ambient Occlusion — subtle crevice depth on Ultra, richer on Extreme)
    const aoPass = ao(sceneDepth, sceneNormal, camera);
    aoPass.resolutionScale = isExtreme ? 0.75 : 0.65;
    aoPass.radius.value = 0.85;
    aoPass.scale.value = isExtreme ? 1.35 : 1.05;
    aoPass.samples.value = isExtreme ? 16 : 12;

    const aoFactor = aoPass.getTextureNode().r.clamp(isExtreme ? 0.38 : 0.55, 1.0);
    const occludedRgb = sceneColor.rgb.mul(aoFactor);

    // 2. Per-pixel PBR SSR: refined & restrained on Ultra (no blown-out glare), full arcade reflections on Extreme
    const ssrPass = ssr(
      sceneColor,
      sceneDepth,
      sceneNormal,
      sceneMetalRough.r,
      sceneMetalRough.g,
      camera,
    );
    ssrPass.resolutionScale = isExtreme ? 0.75 : 0.65;
    ssrPass.maxDistance.value = isExtreme ? 28 : 20;
    ssrPass.thickness.value = 0.45;
    ssrPass.opacity.value = isExtreme ? 0.72 : 0.32;

    const ssrTex = ssrPass.getTextureNode();
    const glossMask = sceneMetalRough.g.oneMinus().clamp(0.0, 1.0).pow(isExtreme ? 1.6 : 2.1);
    const reflectedRgb = occludedRgb.add(ssrTex.rgb.mul(ssrTex.a).mul(glossMask).mul(isExtreme ? 0.85 : 0.4));
    const litNode = vec4(reflectedRgb, 1.0);

    // 3. Physical Bloom: restrained cinematic glow on Ultra (threshold 0.92), full hyper-glow on Extreme
    const bloomPass = bloom(litNode, isExtreme ? 0.48 : 0.18, isExtreme ? 0.38 : 0.25, isExtreme ? 0.8 : 0.92);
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
        if (sun.shadow.shadowNode) sun.shadow.shadowNode = undefined as never;
      }
    },
    setPixelRatio(dpr: number): void {
      renderer.setPixelRatio(dpr);
    },
    setSize(w: number, h: number): void {
      renderer.setSize(w, h);
    },
    render(scene: THREE.Scene, camera: THREE.Camera, quality = 'low'): void {
      if (!initialized) return;
      if (postScene !== scene || scene.children.length !== lastTaggedChildren) {
        tagNonPbrMaterialsForMrt(scene);
        lastTaggedChildren = scene.children.length;
      }
      if (trackedSun && postCamera !== camera) {
        this.attachCsm(trackedSun, camera);
      }
      const usePost = quality === 'ultra' || quality === 'extreme';
      if (usePost && !postFailed) {
        try {
          if (!postProcessing || postScene !== scene || postCamera !== camera || postQuality !== quality) {
            buildPostGraph(scene, camera, quality);
          }
          if (postProcessing) {
            postProcessing.render();
            return;
          }
        } catch (err) {
          console.warn('[WebGPU] TSL PostProcessing failed, falling back to direct render:', err);
          postFailed = true;
          postProcessing = null;
        }
      }
      renderer.render(scene, camera);
    },
    dispose(): void {
      csmNode?.dispose();
      renderer.dispose();
    },
  };
}
