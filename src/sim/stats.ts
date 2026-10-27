// src/sim/stats.ts - Driver skills and vehicle physics calculation
// Citing docs/RESEARCH.md lines 365-383 and 468-480

import { DRIVE } from '../data/tuning';
import type { CarModelType } from '../render/carMesh';

export interface DriverSkills {
  /** docs/RESEARCH.md line 379: reach top speed faster; recover from mistakes */
  readonly accel: number;
  /** docs/RESEARCH.md line 380: higher maximum speed */
  readonly topSpeed: number;
  /** docs/RESEARCH.md line 381: tighter, more reliable turning with less speed loss */
  readonly cornering: number;
  /** docs/RESEARCH.md line 382: softer landings; bumpy roads cause less bounce */
  readonly jumping: number;
}

export interface UpgradesState {
  armor: number; // 0..3 (parts level L0 to L3)
  engine: number; // 0..3 (parts level L0 to L3)
  tires: number; // 0..3 (parts level L0 to L3)
  shocks?: number; // 0..3 (parts level L0 to L3)
  forward: number; // 1..7 (charges)
  drop: number; // 1..7 (charges)
  boost: number; // 1..7 (charges)
}

export interface CarPhysicsStats {
  readonly vmax: number;
  readonly accel: number;
  readonly turnRate: number;
  readonly turnRateHigh: number;
  readonly landingSpeedRetention: number;
}

/**
 * Computes car physics attributes modified by driver skills and parts upgrades.
 * Citing docs/RESEARCH.md:
 * - Acceleration (line 379): boosts car acceleration
 * - Top Speed (line 380): increases maximum speed
 * - Cornering (line 381): increases turning rate at normal and high speeds
 * - Jumping (line 382) & Shocks (line 479): improves landing retention / softens landings
 * - Engine (line 477): increases acceleration and top speed
 * - Tires (line 480): increases grip and turning reliability
 */
export function computeCarPhysics(
  skills: DriverSkills,
  _model?: CarModelType,
  upgrades?: Partial<UpgradesState>,
): CarPhysicsStats {
  const engineLvl = Math.max(0, upgrades?.engine ?? 0);
  const tiresLvl = Math.max(0, upgrades?.tires ?? 0);
  const shocksLvl = Math.max(0, upgrades?.shocks ?? 0);

  // Top speed: base DRIVE.VMAX modified by driver topSpeed skill (+8%) and engine upgrades (+10% per level)
  const vmax = DRIVE.VMAX * (1 + 0.08 * skills.topSpeed + 0.1 * engineLvl);

  // Acceleration: base DRIVE.ACCEL modified by driver accel skill (+12%) and engine upgrades (+12% per level)
  const accel = DRIVE.ACCEL * (1 + 0.12 * skills.accel + 0.12 * engineLvl);

  // Cornering: base DRIVE.TURN_RATE modified by driver cornering skill (+15%) and tires upgrades (+10% per level)
  const turnRate = DRIVE.TURN_RATE * (1 + 0.15 * skills.cornering + 0.1 * tiresLvl);
  const turnRateHigh = DRIVE.TURN_RATE_HIGH_SPEED * (1 + 0.15 * skills.cornering + 0.1 * tiresLvl);

  // Landing retention: base 0.92, improved by driver jumping skill (+0.03) and shocks upgrades (+0.02 per level)
  const landingSpeedRetention = Math.min(0.99, 0.92 + 0.03 * skills.jumping + 0.02 * shocksLvl);

  return {
    vmax,
    accel,
    turnRate,
    turnRateHigh,
    landingSpeedRetention,
  };
}
