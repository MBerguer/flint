import * as THREE from 'three';

/**
 * Isometric camera like the original: orthographic, 45 degrees around, looking down at the 2:1 pixel-art angle
 * (atan(0.5) ~ 26.57 degrees above the horizon). `viewHeight` is how many world units fit vertically on screen.
 */
export const ISO_ELEVATION = Math.atan(0.5);
export const ISO_AZIMUTH = Math.PI / 4;

export class IsoCamera {
  readonly camera: THREE.OrthographicCamera;
  private readonly target = new THREE.Vector3();
  private readonly offset: THREE.Vector3;

  constructor(
    private aspect: number,
    public viewHeight = 70,
  ) {
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    const dist = 400;
    this.offset = new THREE.Vector3(
      Math.cos(ISO_ELEVATION) * Math.sin(ISO_AZIMUTH) * dist,
      Math.sin(ISO_ELEVATION) * dist,
      Math.cos(ISO_ELEVATION) * Math.cos(ISO_AZIMUTH) * dist,
    );
    this.resize(aspect);
  }

  resize(aspect: number): void {
    this.aspect = aspect;
    const h = this.viewHeight / 2;
    this.camera.left = -h * this.aspect;
    this.camera.right = h * this.aspect;
    this.camera.top = h;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();
  }

  /** Snap the view onto a three.js world position. Smoothing, look-ahead and shake belong here too. */
  follow(pos: THREE.Vector3): void {
    this.target.copy(pos);
    this.camera.position.copy(this.target).add(this.offset);
    this.camera.lookAt(this.target);
  }
}
