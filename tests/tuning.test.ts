import { describe, expect, it } from 'vitest';
import { COLLIDE, DRIVE, JUMP, PLATEAU_BASE, PLATEAU_STEP, RACE, WEAPON } from '../src/data/tuning';

describe('tuning', () => {
  it('exports the five tunable sections', () => {
    expect(DRIVE).toBeDefined();
    expect(JUMP).toBeDefined();
    expect(COLLIDE).toBeDefined();
    expect(RACE).toBeDefined();
    expect(WEAPON).toBeDefined();
  });

  it('keeps every starting number a positive number', () => {
    expect(Object.values(DRIVE).every((v) => v > 0)).toBe(true);
    expect(Object.values(JUMP).every((v) => v > 0)).toBe(true);
    expect(Object.values(COLLIDE).every((v) => v > 0)).toBe(true);
    expect(Object.values(RACE).every((v) => v > 0)).toBe(true);
    expect(Object.values(WEAPON).every((v) => v > 0)).toBe(true);
  });

  it('keeps the plateau heights a positive number', () => {
    expect(PLATEAU_BASE).toBe(14);
    expect(PLATEAU_STEP).toBe(6);
  });

  it('keeps the documented starting numbers', () => {
    expect(DRIVE.ACCEL).toBe(26);
    expect(DRIVE.VMAX).toBe(38);
    expect(JUMP.GRAVITY).toBe(30);
    expect(JUMP.NITRO_DURATION).toBe(1.2);
    expect(COLLIDE.RAIL_RESTITUTION).toBe(0.3);
    expect(RACE.LAPS).toBe(4);
    expect(WEAPON.ARMOR).toBe(3);
  });
});
