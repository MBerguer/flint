import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { IsoCamera } from './camera';
import { getPlanetEnvironmentTexture, getPlanetVisualProfile } from './planetEnv';
import { createNextGenPostPass, type NextGenPostHandle } from './postProcess';
import { createWebGpuBackend, shouldUseWebGpu, type WebGpuBackendHandle } from './backend/webgpuBackend';

/** Owns the dual WebGPU+TSL / WebGL2 renderer, scene, lights, atmosphere, bloom, post-FX and cameras. */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  webgpu?: WebGpuBackendHandle;
  private backendName: 'webgpu' | 'webgl2' = 'webgl2';
  readonly scene = new THREE.Scene();
  readonly iso: IsoCamera;
  readonly iso2: IsoCamera;
  readonly sun: THREE.DirectionalLight;
  readonly hemi: THREE.HemisphereLight;
  composer?: EffectComposer;
  renderPass?: RenderPass;
  bloomPass?: UnrealBloomPass;
  postPass?: NextGenPostHandle;
  private bloomActive: boolean;
  private activePlanet = 'chem6';
  private quality = 'low';

  constructor(container: HTMLElement) {
    // preserveDrawingBuffer lets the debug API read pixels back for tests
    // automated runs use software WebGL, where MSAA is the most expensive part of a frame; players keep it
    // preserveDrawingBuffer is only needed for automated pixel probes; disabling it for players unlocks zero-copy Metal swapchain
    this.gl = new THREE.WebGLRenderer({
      antialias: !navigator.webdriver,
      preserveDrawingBuffer: Boolean(navigator.webdriver),
      powerPreference: 'high-performance',
    });
    this.gl.setPixelRatio(navigator.webdriver ? 1 : Math.min(window.devicePixelRatio, 1.5));
    this.gl.setSize(container.clientWidth, container.clientHeight);
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = navigator.webdriver ? THREE.BasicShadowMap : THREE.PCFSoftShadowMap;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.toneMappingExposure = 1.08;
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.gl.domElement);

    const aspect = container.clientWidth / container.clientHeight;
    this.iso = new IsoCamera(aspect);
    this.iso2 = new IsoCamera(aspect * 2);
    this.scene.background = new THREE.Color(0x0b0d18);

    // Per-planet procedural HDR PMREM image-based lighting
    this.scene.environment = getPlanetEnvironmentTexture(this.gl, 'chem6');
    this.scene.environmentIntensity = 0.48;

    this.hemi = new THREE.HemisphereLight(0x9fb6ff, 0x2a1d14, 0.85);
    this.scene.add(this.hemi);
    this.sun = new THREE.DirectionalLight(0xfff1dd, 2.35);
    this.sun.position.set(55, 130, 45);
    this.sun.castShadow = true;
    const shadowSize = navigator.webdriver ? 512 : 1024;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0012;
    this.sun.shadow.normalBias = 0.08;
    const sc = this.sun.shadow.camera;
    sc.left = -110; sc.right = 110; sc.top = 110; sc.bottom = -110; sc.near = 10; sc.far = 340;
    this.scene.add(this.sun, this.sun.target);

    // Bloom + Next-Gen Post-FX: active for real players or when explicitly enabled
    const hasBloomParam = typeof window !== 'undefined' && window.location.search.includes('bloom=1');
    const isAutomated = typeof navigator !== 'undefined' && navigator.webdriver;
    this.bloomActive = (!isAutomated || hasBloomParam);

    // Dual Backend: upgrade seamlessly to native WebGPURenderer + TSL (GTAO + SSR + Bloom + CSM 2048²) when available
    if (shouldUseWebGpu()) {
      const wg = createWebGpuBackend(container);
      this.webgpu = wg;
      void wg.ready.then((ok) => {
        if (!ok) {
          this.webgpu = undefined;
          return;
        }
        this.backendName = 'webgpu';
        this.gl.domElement.style.display = 'none';
        wg.domElement.style.display = 'block';
        container.appendChild(wg.domElement);
        wg.attachCsm(this.sun, this.iso.getActiveCamera());
      });
    }

    const handleResize = () => {
      const w = Math.max(1, container.clientWidth || window.innerWidth);
      const h = Math.max(1, container.clientHeight || window.innerHeight);
      this.gl.setSize(w, h);
      this.webgpu?.setSize(w, h);
      this.iso.resize(w / h);
      this.iso2.resize((w / h) * 2);
      if (this.composer) {
        this.composer.setSize(w, h);
      }
    };
    window.addEventListener('resize', handleResize);
    window.visualViewport?.addEventListener('resize', handleResize);
    window.addEventListener('orientationchange', () => {
      handleResize();
      setTimeout(handleResize, 150);
      setTimeout(handleResize, 400);
    });
  }

  getBackendName(): 'webgpu' | 'webgl2' {
    return this.backendName;
  }

  getActiveCanvas(): HTMLCanvasElement {
    return this.backendName === 'webgpu' && this.webgpu ? this.webgpu.domElement : this.gl.domElement;
  }

  setCanvasVisible(visible: boolean): void {
    if (this.backendName === 'webgpu' && this.webgpu) {
      this.gl.domElement.style.display = 'none';
      this.webgpu.domElement.style.display = visible ? 'block' : 'none';
    } else {
      this.gl.domElement.style.display = visible ? 'block' : 'none';
    }
  }

  private initComposer(w: number, h: number): void {
    const width = Math.max(w, 640);
    const height = Math.max(h, 360);
    this.renderPass = new RenderPass(this.scene, this.iso.getActiveCamera());
    // Half-resolution bloom looks identical while cutting GPU fillrate by ~4x on Retina displays
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
      1.05, // strength
      0.42, // radius
      0.84, // threshold
    );
    this.bloomPass.renderToScreen = false;
    this.postPass = createNextGenPostPass();
    this.postPass.setPlanetProfile(getPlanetVisualProfile(this.activePlanet));
    this.postPass.pass.renderToScreen = true;
    this.composer = new EffectComposer(this.gl);
    this.composer.setPixelRatio(this.gl.getPixelRatio());
    this.composer.setSize(width, height);
    this.composer.addPass(this.renderPass);
    this.composer.addPass(this.bloomPass);
    this.composer.addPass(this.postPass.pass);
  }

  private ensureComposer(): void {
    if (!this.composer) {
      this.initComposer(this.gl.domElement.clientWidth, this.gl.domElement.clientHeight);
    }
  }

  setPlanetEnvironment(planet: string): void {
    this.activePlanet = planet;
    const profile = getPlanetVisualProfile(planet);
    this.scene.environment = getPlanetEnvironmentTexture(this.gl, planet);
    this.sun.color.setHex(profile.keyLight);
    this.hemi.color.setHex(profile.keyLight);
    this.hemi.groundColor.setHex(profile.groundBounce);
    this.postPass?.setPlanetProfile(profile);
  }

  /** Tracks the active camera target with a shadow frustum for crisp 2048²/1024² shadows. */
  updateShadowFocus(target: THREE.Vector3): void {
    this.sun.target.position.copy(target);
    this.sun.position.set(target.x + 55, target.y + 130, target.z + 45);
    this.sun.target.updateMatrixWorld();
  }

  triggerImpact(amount: number): void {
    this.postPass?.triggerImpact(amount);
  }

  setSpeedBlur(amount: number): void {
    this.postPass?.setSpeedBlur(amount);
  }

  updatePost(dt: number): void {
    this.postPass?.update(dt);
  }

  setBloom(enabled: boolean): void {
    this.bloomActive = enabled;
    if (enabled) {
      this.ensureComposer();
    }
  }

  /**
   * Applies 5 clearly segmented quality presets without GPU thrashing:
   *  - low:     clean retro (no bloom, no dynamic car lights, crisp shadows 512, bright oil puddles)
   *  - medium:  road PBR boost (rich road specular/IBL reflections + shadows 1024, no car lights, no bloom)
   *  - high:    road PBR + real car headlights/nitro/combat lights + subtle headlight bloom (strength 0.28)
   *  - ultra:   full-scene polished RT/SSR/GTAO + restrained cinematic bloom (strength 0.36, threshold 0.92)
   *  - extreme: full hyper-glow arcade look (previous ultra: strength 1.05, threshold 0.84, max SSR/glow)
   */
  setQuality(quality: string): void {
    this.quality = quality;
    const hasBloomParam = typeof window !== 'undefined' && window.location.search.includes('bloom=1');
    const allowBloom = !navigator.webdriver || hasBloomParam;
    const useBloom = (quality === 'high' || quality === 'ultra' || quality === 'extreme') && allowBloom;
    this.setBloom(useBloom);

    // Segment bloom intensity cleanly so High / Ultra / Extreme look unmistakably distinct
    if (this.bloomPass) {
      if (quality === 'extreme') {
        this.bloomPass.strength = 1.05;
        this.bloomPass.radius = 0.42;
        this.bloomPass.threshold = 0.84;
      } else if (quality === 'ultra') {
        this.bloomPass.strength = 0.36;
        this.bloomPass.radius = 0.28;
        this.bloomPass.threshold = 0.92;
      } else {
        // high: subtle glow only on brightest car headlights & fire
        this.bloomPass.strength = 0.22;
        this.bloomPass.radius = 0.22;
        this.bloomPass.threshold = 0.95;
      }
    }

    // Segment road PBR & scene IBL reflections: Low = matte clean, Med = road sheen, High/Ultra = balanced, Extreme = vivid
    this.scene.environmentIntensity =
      quality === 'extreme' ? 0.82 : quality === 'ultra' ? 0.68 : quality === 'high' ? 0.60 : quality === 'medium' ? 0.72 : 0.36;
    const roadObj = this.scene.getObjectByName('road') as THREE.Mesh | undefined;
    if (roadObj?.material instanceof THREE.MeshStandardMaterial) {
      roadObj.material.envMapIntensity =
        quality === 'low' ? 0.55 : quality === 'medium' ? 1.35 : quality === 'high' ? 1.25 : quality === 'ultra' ? 1.15 : 1.55;
      roadObj.material.needsUpdate = false;
    }

    const maxDpr =
      quality === 'extreme' ? 2.0 : quality === 'ultra' ? 1.75 : quality === 'high' ? 1.5 : quality === 'medium' ? 1.25 : 1.0;
    const dpr = navigator.webdriver ? 1 : Math.min(window.devicePixelRatio, maxDpr);
    this.gl.setPixelRatio(dpr);
    this.webgpu?.setPixelRatio(dpr);
    this.composer?.setPixelRatio(dpr);
    const targetShadow = navigator.webdriver
      ? 512
      : quality === 'extreme' || quality === 'ultra'
        ? 2048
        : quality === 'low'
          ? 512
          : 1024;
    if (this.sun.shadow.mapSize.width !== targetShadow) {
      this.sun.shadow.mapSize.set(targetShadow, targetShadow);
      this.sun.shadow.map?.dispose();
      this.sun.shadow.map = null;
    }
  }

  getQuality(): string {
    return this.quality;
  }

  /** Count of compiled WebGL shader programs. */
  getProgramCount(): number {
    return this.gl.info.programs?.length ?? 0;
  }

  /** Warm up every material, light, and postprocessing shader in the scene at load time. */
  compile(): void {
    if (this.bloomActive) {
      this.ensureComposer();
    }
    // Three.js gl.compile() skips objects with visible === false.
    // Temporarily make all scene objects visible so their materials compile upfront.
    const hidden: THREE.Object3D[] = [];
    this.scene.traverse((obj) => {
      if (!obj.visible) {
        hidden.push(obj);
        obj.visible = true;
      }
    });
    this.gl.compile(this.scene, this.iso.camera);
    if (this.bloomActive && this.composer) {
      this.composer.render();
    }
    for (const obj of hidden) {
      obj.visible = false;
    }
  }

  /** Subtle atmospheric haze/fog on the ground far below. */
  setAtmosphere(skyColor: number, near = 420, far = 650): void {
    this.scene.background = new THREE.Color(skyColor);
    this.scene.fog = new THREE.Fog(skyColor, near, far);
  }

  render(): void {
    const activeCam = this.iso.getActiveCamera();
    if (this.backendName === 'webgpu' && this.webgpu?.isReady()) {
      try {
        this.webgpu.render(this.scene, activeCam, this.quality);
        return;
      } catch (err) {
        console.warn('[Renderer] WebGPU render failed, falling back seamlessly to WebGL2:', err);
        this.webgpu.domElement.style.display = 'none';
        this.gl.domElement.style.display = 'block';
        this.backendName = 'webgl2';
        this.webgpu = undefined;
        if (this.sun.shadow.shadowNode) this.sun.shadow.shadowNode = undefined as never;
      }
    }
    const w = this.gl.domElement.clientWidth || window.innerWidth;
    const h = this.gl.domElement.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;
    this.iso.resize(w / h);
    this.gl.setViewport(0, 0, w, h);
    this.gl.setScissorTest(false);
    if (this.bloomActive) {
      this.ensureComposer();
      if (this.renderPass) this.renderPass.camera = activeCam;
      this.composer?.render();
    } else {
      this.gl.render(this.scene, activeCam);
    }
  }

  renderSplit(): void {
    const w = this.gl.domElement.clientWidth || window.innerWidth;
    const h = this.gl.domElement.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 1) return;
    const hHalf = Math.floor(h / 2);

    this.gl.setScissorTest(true);

    // Top half: Player 1
    this.gl.setViewport(0, h - hHalf, w, hHalf);
    this.gl.setScissor(0, h - hHalf, w, hHalf);
    this.iso.resize(w / hHalf);
    this.gl.render(this.scene, this.iso.camera);

    // Bottom half: Player 2
    this.gl.setViewport(0, 0, w, hHalf);
    this.gl.setScissor(0, 0, w, hHalf);
    this.iso2.resize(w / hHalf);
    this.gl.render(this.scene, this.iso2.camera);

    this.gl.setScissorTest(false);
  }
}
