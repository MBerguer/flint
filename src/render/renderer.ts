import * as THREE from 'three';
import { IsoCamera } from './camera';

/** Owns the WebGL renderer, the scene, lights and the isometric camera. WebGL2 only: see docs/DESIGN.md. */
export class Renderer {
  readonly gl: THREE.WebGLRenderer;
  readonly scene = new THREE.Scene();
  readonly iso: IsoCamera;
  readonly sun: THREE.DirectionalLight;

  constructor(container: HTMLElement) {
    // preserveDrawingBuffer lets the debug API read pixels back for the smoke test
    this.gl = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true });
    this.gl.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.gl.setSize(container.clientWidth, container.clientHeight);
    this.gl.shadowMap.enabled = true;
    this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    this.gl.outputColorSpace = THREE.SRGBColorSpace;
    container.appendChild(this.gl.domElement);

    this.iso = new IsoCamera(container.clientWidth / container.clientHeight);
    this.scene.background = new THREE.Color(0x0b0d18);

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
    });
  }

  render(): void {
    this.gl.render(this.scene, this.iso.camera);
  }
}
