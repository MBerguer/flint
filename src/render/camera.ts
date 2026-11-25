import * as THREE from 'three';

/**
 * Isometric camera like the original: orthographic, 45 degrees around, looking down at the 2:1 pixel-art angle
 * (atan(0.5) ~ 26.57 degrees above the horizon). `viewHeight` is how many world units fit vertically on screen.
 */
export const ISO_ELEVATION = Math.atan(0.5);
export const ISO_AZIMUTH = Math.PI / 4;
/** Seconds of car velocity the camera looks ahead (DESIGN.md D8). */
export const ISO_LOOKAHEAD_SECONDS = 0.25;
/** Exponential smoothing rate (per second) while following the player (frame-rate independent). */
const ISO_SMOOTH_RATE = 14;

export class IsoCamera {
  readonly camera: THREE.OrthographicCamera;
  private readonly offset: THREE.Vector3;
  private smoothed = new THREE.Vector3();
  private smoothedVel = new THREE.Vector3();
  private readonly aheadScratch = new THREE.Vector3();
  private readonly shakeScratch = new THREE.Vector3();
  private hasFollowed = false;
  private trauma = 0;

  constructor(
    private aspect: number,
    public viewHeight = 17,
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

  /** Follow the player: smooth velocity look-ahead + exponential damping. Zero per-frame allocs or 60/120 Hz velocity jitter. */
  follow(pos: THREE.Vector3, vel?: THREE.Vector3, snap = false, dt = 1 / 60): void {
    const clampedDt = Math.max(0, Math.min(dt, 0.1));
    if (vel) {
      if (!this.hasFollowed || snap) this.smoothedVel.copy(vel);
      else this.smoothedVel.lerp(vel, 1 - Math.exp(-8 * clampedDt));
    } else {
      this.smoothedVel.set(0, 0, 0);
    }
    this.aheadScratch.copy(pos).addScaledVector(this.smoothedVel, ISO_LOOKAHEAD_SECONDS);
    if (!this.hasFollowed || snap || this.smoothed.distanceTo(this.aheadScratch) > 10) {
      this.smoothed.copy(this.aheadScratch);
      this.hasFollowed = true;
    } else {
      const smooth = 1 - Math.exp(-ISO_SMOOTH_RATE * clampedDt);
      this.smoothed.lerp(this.aheadScratch, smooth);
    }

    // Camera trauma shake
    this.trauma = Math.max(0, this.trauma - dt * 1.8);
    const shake = this.trauma * this.trauma;
    this.shakeScratch.set(
      (Math.random() - 0.5) * shake * 2.2,
      (Math.random() - 0.5) * shake * 1.4,
      (Math.random() - 0.5) * shake * 2.2,
    );

    this.camera.position.copy(this.smoothed).add(this.offset).add(this.shakeScratch);
    this.camera.lookAt(this.smoothed);
  }
}
