import * as THREE from 'three';
import type { CameraMode } from '../core/storage';

/**
 * Isometric & Next-Gen multi-mode camera:
 * - 'iso': faithful 1993 orthographic 2:1 isometric angle (default)
 * - 'cinematic': dynamic speed zoom-out isometric camera
 * - 'chase': 3D PerspectiveCamera low behind the vehicle with boost FOV surge
 */
export const ISO_ELEVATION = Math.atan(0.5);
export const ISO_AZIMUTH = Math.PI / 4;
/** Seconds of car velocity the camera looks ahead (DESIGN.md D8). */
export const ISO_LOOKAHEAD_SECONDS = 0.25;
/** Exponential smoothing rate (per second) while following the player (frame-rate independent). */
const ISO_SMOOTH_RATE = 14;
const CAMERA_MODES: CameraMode[] = ['iso', 'cinematic', 'chase'];

export class IsoCamera {
  readonly camera: THREE.OrthographicCamera;
  readonly chaseCamera: THREE.PerspectiveCamera;
  private mode: CameraMode = 'iso';
  private baseViewHeight: number;
  private readonly offset: THREE.Vector3;
  private smoothed = new THREE.Vector3();
  private smoothedVel = new THREE.Vector3();
  private smoothedHeading = 0;
  private readonly aheadScratch = new THREE.Vector3();
  private readonly shakeScratch = new THREE.Vector3();
  private hasFollowed = false;
  private trauma = 0;
  private overviewTarget: THREE.Vector3 | null = null;

  constructor(
    private aspect: number,
    public viewHeight = 17,
  ) {
    this.baseViewHeight = viewHeight;
    this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 2000);
    this.chaseCamera = new THREE.PerspectiveCamera(62, aspect, 0.5, 900);
    const dist = 400;
    this.offset = new THREE.Vector3(
      Math.cos(ISO_ELEVATION) * Math.sin(ISO_AZIMUTH) * dist,
      Math.sin(ISO_ELEVATION) * dist,
      Math.cos(ISO_ELEVATION) * Math.cos(ISO_AZIMUTH) * dist,
    );
    this.resize(aspect);
  }

  setMode(mode: CameraMode): void {
    this.mode = mode;
    if (mode === 'iso') {
      this.viewHeight = this.baseViewHeight;
      this.resize(this.aspect);
    }
  }

  getMode(): CameraMode {
    return this.mode;
  }

  cycleMode(): CameraMode {
    const idx = CAMERA_MODES.indexOf(this.mode);
    const next = CAMERA_MODES[(idx + 1) % CAMERA_MODES.length]!;
    this.setMode(next);
    return next;
  }

  getActiveCamera(): THREE.Camera {
    return this.mode === 'chase' ? this.chaseCamera : this.camera;
  }

  addTrauma(amount: number): void {
    this.trauma = Math.min(1.0, this.trauma + amount);
  }

  /** Lock isometric camera to a wide-angle full-track overview (used for map/designer captures). */
  setOverview(target: THREE.Vector3 | null, viewHeight?: number): void {
    this.overviewTarget = target ? target.clone() : null;
    this.viewHeight = target && viewHeight ? viewHeight : this.baseViewHeight;
    this.resize(this.aspect);
    if (this.overviewTarget) {
      this.camera.position.copy(this.overviewTarget).add(this.offset);
      this.camera.lookAt(this.overviewTarget);
    }
  }

  /** Frame an entire Three.js track group in orthographic isometric overview. */
  setOverviewFromObject(obj: THREE.Object3D | null, padding = 1.15): void {
    if (!obj) { this.setOverview(null); return; }
    const box = new THREE.Box3().setFromObject(obj);
    const center = new THREE.Vector3();
    const size = new THREE.Vector3();
    box.getCenter(center);
    box.getSize(size);
    const isoW = (size.x + size.z) * 0.7071;
    const isoH = (size.x + size.z) * 0.7071 * Math.sin(ISO_ELEVATION) + size.y;
    const viewH = Math.max(isoH, isoW / Math.max(0.5, this.aspect)) * padding;
    this.setOverview(center, viewH);
  }

  resize(aspect: number): void {
    const safeAspect = Math.max(0.35, Number.isFinite(aspect) && aspect > 0 ? aspect : 16 / 9);
    this.aspect = safeAspect;
    // Keep desktop 16:9 identical (17 * 1.77 = 30.2 > 22), while preventing extreme zoom-in on narrow/portrait phones
    const effectiveH = Math.max(this.viewHeight, 22 / safeAspect);
    const h = effectiveH / 2;
    this.camera.left = -h * this.aspect;
    this.camera.right = h * this.aspect;
    this.camera.top = h;
    this.camera.bottom = -h;
    this.camera.updateProjectionMatrix();
    this.chaseCamera.aspect = safeAspect;
    this.chaseCamera.updateProjectionMatrix();
  }

  /** Follow the player: smooth velocity look-ahead + exponential damping across iso/cinematic/chase modes. */
  follow(pos: THREE.Vector3, vel?: THREE.Vector3, snap = false, dt = 1 / 60, heading = 0, isBoost = false): void {
    if (this.overviewTarget) {
      this.camera.position.copy(this.overviewTarget).add(this.offset);
      this.camera.lookAt(this.overviewTarget);
      return;
    }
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
      this.smoothedHeading = heading;
      this.hasFollowed = true;
    } else {
      const smooth = 1 - Math.exp(-ISO_SMOOTH_RATE * clampedDt);
      this.smoothed.lerp(this.aheadScratch, smooth);
      let diff = ((heading - this.smoothedHeading + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      this.smoothedHeading += diff * (1 - Math.exp(-7 * clampedDt));
    }

    // Dynamic speed zoom in cinematic mode
    const speed = this.smoothedVel.length();
    if (this.mode === 'cinematic') {
      const targetH = this.baseViewHeight + Math.min(4.2, speed * 0.085) + (isBoost ? 1.8 : 0);
      this.viewHeight += (targetH - this.viewHeight) * Math.min(1, clampedDt * 5);
      this.resize(this.aspect);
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

    // Update 3D Chase Camera (sim forward = (cos(h), 0, -sin(h)) in Three space)
    const fx = Math.cos(this.smoothedHeading);
    const fz = -Math.sin(this.smoothedHeading);
    this.chaseCamera.position.set(
      pos.x - fx * 11.5 + this.shakeScratch.x * 0.4,
      pos.y + 5.2 + this.shakeScratch.y * 0.3,
      pos.z - fz * 11.5 + this.shakeScratch.z * 0.4,
    );
    const targetFov = isBoost ? 76 : 60 + Math.min(10, speed * 0.22);
    if (Math.abs(this.chaseCamera.fov - targetFov) > 0.1) {
      this.chaseCamera.fov += (targetFov - this.chaseCamera.fov) * Math.min(1, clampedDt * 7);
      this.chaseCamera.updateProjectionMatrix();
    }
    this.chaseCamera.lookAt(pos.x + fx * 10, pos.y + 1.4, pos.z + fz * 10);
  }
}
