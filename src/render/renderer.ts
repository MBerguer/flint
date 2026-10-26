import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { IsoCamera } from './camera';

/** Owns the WebGL renderer, the scene, lights and the isometric camera. WebGL2 only: see docs/DESIGN.md. */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly iso: IsoCamera;
  readonly iso2: IsoCamera;
  readonly sun: THREE.DirectionalLight;

  constructor(container: HTMLElement) {
    // preserveDrawingBuffer lets the debug API read pixels back for the smoke test
    // automated runs use software WebGL, where MSAA is the most expensive part of a frame; players keep it
    this.gl = new THREE.WebGLRenderer({ antialias: !navigator.webdriver, preserveDrawingBuffer: true });
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.gl.setSize(container.clientWidth, container.clientHeight);
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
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
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.bias = -0.0005;
    this.sun.shadow.normalBias = 0.05;
    const sc = this.sun.shadow.camera;
    sc.left = -120; sc.right = 120; sc.top = 120; sc.bottom = -120; sc.far = 400;
    this.scene.add(this.sun, this.sun.target);

    window.addEventListener('resize', () => {
      this.gl.setSize(container.clientWidth, container.clientHeight);
      this.iso.resize(container.clientWidth / container.clientHeight);
      this.iso2.resize((container.clientWidth / container.clientHeight) * 2);
    });
  }

  render(): void {
    const w = this.gl.domElement.clientWidth;
    const h = this.gl.domElement.clientHeight;
    this.gl.setViewport(0, 0, w, h);
    this.gl.setScissorTest(false);
    this.gl.render(this.scene, this.iso.camera);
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
