import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { IsoCamera } from './camera';

/** Owns the WebGL renderer, the scene, lights, atmosphere, bloom and the isometric camera. WebGL2 only. */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly iso: IsoCamera;
  readonly iso2: IsoCamera;
  readonly sun: THREE.DirectionalLight;
  composer?: EffectComposer;
  bloomPass?: UnrealBloomPass;
  private bloomActive: boolean;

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
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.gl.domElement);

    const aspect = container.clientWidth / container.clientHeight;
    this.iso = new IsoCamera(aspect);
    this.iso2 = new IsoCamera(aspect * 2);
    this.scene.background = new THREE.Color(0x0b0d18);

    // image-based lighting so metal (canisters, curbs, chrome) has something to reflect
    const pmrem = new THREE.PMREMGenerator(this.gl);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environmentIntensity = 0.45;
    pmrem.dispose();

    this.scene.add(new THREE.HemisphereLight(0x9fb6ff, 0x2a1d14, 0.8));
    this.sun = new THREE.DirectionalLight(0xfff1dd, 2.2);
    this.sun.position.set(-60, 120, 40);
    this.sun.castShadow = true;
    const shadowSize = navigator.webdriver ? 512 : 1024;
    this.sun.shadow.mapSize.set(shadowSize, shadowSize);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.05;
    const sc = this.sun.shadow.camera;
    sc.left = -120; sc.right = 120; sc.top = 120; sc.bottom = -120; sc.far = 400;
    this.scene.add(this.sun, this.sun.target);

    // Bloom setup: active for real players or when explicitly enabled
    const hasBloomParam = typeof window !== 'undefined' && window.location.search.includes('bloom=1');
    const isAutomated = typeof navigator !== 'undefined' && navigator.webdriver;
    this.bloomActive = (!isAutomated || hasBloomParam);

    window.addEventListener('resize', () => {
      const w = container.clientWidth;
      const h = container.clientHeight;
      this.gl.setSize(w, h);
      this.iso.resize(w / h);
      this.iso2.resize((w / h) * 2);
      if (this.composer) {
        this.composer.setSize(w, h);
      }
    });
  }

  private initComposer(w: number, h: number): void {
    const width = Math.max(w, 640);
    const height = Math.max(h, 360);
    const renderPass = new RenderPass(this.scene, this.iso.camera);
    // Half-resolution bloom looks identical while cutting GPU fillrate by ~4x on Retina displays
    this.bloomPass = new UnrealBloomPass(
      new THREE.Vector2(Math.floor(width / 2), Math.floor(height / 2)),
      1.1,  // strength
      0.45, // radius
      0.84, // threshold
    );
    this.bloomPass.renderToScreen = true;
    this.composer = new EffectComposer(this.gl);
    this.composer.setPixelRatio(this.gl.getPixelRatio());
    this.composer.setSize(width, height);
    this.composer.addPass(renderPass);
    this.composer.addPass(this.bloomPass);
  }

  private ensureComposer(): void {
    if (!this.composer) {
      this.initComposer(this.gl.domElement.clientWidth, this.gl.domElement.clientHeight);
    }
  }

  setBloom(enabled: boolean): void {
    this.bloomActive = enabled;
    if (enabled) {
      this.ensureComposer();
    }
  }

  /** Applies quality preset (bloom + capped Retina pixelRatio) without GPU thrashing. */
  setQuality(quality: string): void {
    const hasBloomParam = typeof window !== 'undefined' && window.location.search.includes('bloom=1');
    const allowBloom = !navigator.webdriver || hasBloomParam;
    this.setBloom(quality !== 'low' && allowBloom);
    const dpr = navigator.webdriver ? 1 : quality === 'low' ? 1.0 : Math.min(window.devicePixelRatio, 1.5);
    this.gl.setPixelRatio(dpr);
    this.composer?.setPixelRatio(dpr);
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
    const w = this.gl.domElement.clientWidth;
    const h = this.gl.domElement.clientHeight;
    this.gl.setViewport(0, 0, w, h);
    this.gl.setScissorTest(false);
    if (this.bloomActive) {
      this.ensureComposer();
      this.composer?.render();
    } else {
      this.gl.render(this.scene, this.iso.camera);
    }
  }

  renderSplit(): void {
    const w = this.gl.domElement.clientWidth;
    const h = this.gl.domElement.clientHeight;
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
