import * as THREE from 'three';

/**
 * Isometric camera like the original: orthographic, 45 degrees around, looking down at the 2:1 pixel-art angle
 * (atan(0.5) ~ 26.57 degrees above the horizon). `viewHeight` is how many world units fit vertically on screen.
 */
export const ISO_ELEVATION = Math.atan(0.5);
export const ISO_AZIMUTH = Math.PI / 4;
/** Seconds of car velocity the camera looks ahead (DESIGN.md D8). */
export const ISO_LOOKAHEAD_SECONDS = 0.25;
/** Light smoothing per frame while following the player. */
const ISO_SMOOTH = 0.2;

export class IsoCamera {
  readonly camera: THREE.OrthographicCamera;
  private readonly offset: THREE.Vector3;
  private smoothed = new THREE.Vector3();
  private hasFollowed = false;
  private trauma = 0;

  constructor(
    private aspect: number,
    public viewHeight = 60,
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

  addTrauma(amount: number): void {
    this.trauma = Math.min(1.0, this.trauma + amount);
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

  /** Follow the player: light smoothing plus a look-ahead of `ISO_LOOKAHEAD_SECONDS` of velocity. */
  follow(pos: THREE.Vector3, vel: THREE.Vector3 = new THREE.Vector3(), snap = false, dt = 1 / 60): void {
    const ahead = pos.clone().addScaledVector(vel, ISO_LOOKAHEAD_SECONDS);
    if (!this.hasFollowed || snap || this.smoothed.distanceTo(ahead) > 10) {
      this.smoothed.copy(ahead);
      this.hasFollowed = true;
    } else {
      this.smoothed.lerp(ahead, ISO_SMOOTH);
    }

    // Camera trauma shake
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const shake = this.trauma * this.trauma;
    const shakeOffset = new THREE.Vector3(
      (Math.random() - 0.5) * shake * 2.2,
      (Math.random() - 0.5) * shake * 1.4,
      (Math.random() - 0.5) * shake * 2.2,
    );

    this.camera.position.copy(this.smoothed).add(this.offset).add(shakeOffset);
    this.camera.lookAt(this.smoothed);
  }
}
