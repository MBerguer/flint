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
  readonly gripMult?: number;
}

const MODEL_TUNING: Record<CarModelType, { vmax: number; accel: number; grip: number; turn: number }> = {
  dirtDevil: { vmax: DRIVE.DIRT_DEVIL_VMAX, accel: 0.96, grip: DRIVE.DIRT_DEVIL_GRIP, turn: 1.05 },
  marauder: { vmax: DRIVE.MARAUDER_VMAX, accel: 1.04, grip: DRIVE.MARAUDER_GRIP, turn: 0.98 },
  airBlade: { vmax: DRIVE.AIR_BLADE_VMAX, accel: 1.08, grip: 1.08, turn: 1.06 },
  battleTrak: { vmax: DRIVE.BATTLE_TRRAK_VMAX, accel: 1.14, grip: DRIVE.BATTLE_TRRAK_GRIP, turn: 1.02 },
  havac: { vmax: DRIVE.HAVAC_VMAX, accel: 1.18, grip: 1.35, turn: 1.12 },
};

/**
 * Computes car physics attributes modified by vehicle chassis, driver skills, and parts upgrades.
 */
export function computeCarPhysics(
  skills: DriverSkills,
  model?: CarModelType,
  upgrades?: Partial<UpgradesState>,
): CarPhysicsStats {
  const engineLvl = Math.max(0, upgrades?.engine ?? 0);
  const tiresLvl = Math.max(0, upgrades?.tires ?? 0);
  const shocksLvl = Math.max(0, upgrades?.shocks ?? 0);
  const m = model ? MODEL_TUNING[model] : { vmax: 1, accel: 1, grip: 1, turn: 1 };

  // Top speed: chassis base * (1 + driver topSpeed + engine upgrades)
  const vmax = DRIVE.VMAX * m.vmax * (1 + 0.08 * skills.topSpeed + 0.1 * engineLvl);

  // Acceleration: chassis base * (1 + driver accel + engine upgrades)
  const accel = DRIVE.ACCEL * m.accel * (1 + 0.12 * skills.accel + 0.12 * engineLvl);

  // Cornering: chassis base * (1 + driver cornering + tires upgrades)
  const turnRate = DRIVE.TURN_RATE * m.turn * (1 + 0.15 * skills.cornering + 0.1 * tiresLvl);
  const turnRateHigh = DRIVE.TURN_RATE_HIGH_SPEED * m.turn * (1 + 0.15 * skills.cornering + 0.1 * tiresLvl);

  // Landing retention: base 0.92, improved by driver jumping skill (+0.03) and shocks upgrades (+0.02 per level)
  const landingSpeedRetention = Math.min(0.99, 0.92 + 0.03 * skills.jumping + 0.02 * shocksLvl);

  return {
    vmax,
    accel,
    turnRate,
    turnRateHigh,
    landingSpeedRetention,
    gripMult: m.grip * (1 + 0.06 * tiresLvl),
  };
}
