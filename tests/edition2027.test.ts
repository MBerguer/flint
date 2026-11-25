import { describe, expect, it } from 'vitest';
import { buildTrackFromSpec } from '../src/sim/trackGrid';
import { CHEM6_1 } from '../src/data/tracks/chem6-1';
import { createStartGrid, computeResults } from '../src/sim/race';
import { createCombatState, stepCombat } from '../src/sim/combat';
import { PLAYABLE_BOSSES, areTeammates, bossToDriverDef, getCarTeam } from '../src/sim/edition2027';
import { autopilotInput } from '../src/sim/ai';
import { ReplayController } from '../src/core/replay';
import { computeSpatialParams } from '../src/audio/spatialMix';
import { NO_INPUT } from '../src/sim/types';

describe('Edition 2027 (6-car grid, teams, tactical AI, replays & spatial audio)', () => {
  it('spawns 6-car 3x2 grid and computes 6-place points/prizes while keeping 4-car classic intact', () => {
    const track = buildTrackFromSpec(CHEM6_1);
    const grid4 = createStartGrid(track, 4);
    expect(grid4).toHaveLength(4);
    const res4 = computeResults(grid4);
    expect(res4[3]!.points).toBe(0);

    const grid6 = createStartGrid(track, 6);
    expect(grid6).toHaveLength(6);
    const res6 = computeResults(grid6);
    expect(res6).toHaveLength(6);
    expect(res6[0]!.points).toBe(400);
    expect(res6[3]!.points).toBe(100);
    expect(res6[5]!.points).toBe(0);
  });

  it('defines all 6 playable planet bosses, converts them to DriverDef, and prevents team friendly fire in stepCombat', () => {
    expect(PLAYABLE_BOSSES).toHaveLength(6);
    const viperDriver = bossToDriverDef(PLAYABLE_BOSSES[0]!);
    expect(viperDriver.name).toBe('VIPER MACKAY');
    expect(viperDriver.skills.topSpeed).toBe(1);
    expect(getCarTeam(0, 'teams_3v3')).toBe(0);
    expect(getCarTeam(2, 'teams_3v3')).toBe(0);
    expect(getCarTeam(3, 'teams_3v3')).toBe(1);
    expect(areTeammates(0, 1, 'coop_ai')).toBe(true);
    expect(areTeammates(0, 2, 'coop_ai')).toBe(false);
    expect(areTeammates(0, 1, 'ffa')).toBe(false);

    // Friendly fire check in stepCombat: car 0 projectile overlapping teammate car 1 deals 0 damage in coop_ai
    const track = buildTrackFromSpec(CHEM6_1);
    const cars = createStartGrid(track, 4);
    const combat = createCombatState(track);
    combat.projectiles.push({
      id: 99,
      ownerIndex: 0,
      pos: { x: cars[1]!.pos.x, y: cars[1]!.pos.y },
      vel: { x: 0, y: 0 },
      z: cars[1]!.z,
      damage: 80,
      life: 1,
    });
    const hpBefore = cars[1]!.armor;
    stepCombat(combat, cars, [NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT], track, 1 / 60, 'coop_ai');
    expect(cars[1]!.armor).toBe(hpBefore);
    // Same projectile in FFA hits car 1
    stepCombat(combat, cars, [NO_INPUT, NO_INPUT, NO_INPUT, NO_INPUT], track, 1 / 60, 'ffa');
    expect(cars[1]!.armor).toBe(hpBefore - 80);
  });

  it('tactical AI avoids firing on teammates and swerves away from mines ahead', () => {
    const track = buildTrackFromSpec(CHEM6_1);
    const cars = createStartGrid(track, 4);
    // Advance cars out of start stretch
    cars[0]!.lap.lap = 1;
    cars[1]!.lap.lap = 1;
    // Place car 1 directly ahead of car 0
    const fwdX = Math.cos(cars[0]!.heading);
    const fwdY = Math.sin(cars[0]!.heading);
    cars[1]!.pos.x = cars[0]!.pos.x + fwdX * 12;
    cars[1]!.pos.y = cars[0]!.pos.y + fwdY * 12;

    const ffaInput = autopilotInput(cars[0]!, track, cars, 0, { teamMode: 'ffa', legend: true });
    const coopInput = autopilotInput(cars[0]!, track, cars, 0, { teamMode: 'coop_ai', legend: true });
    expect(ffaInput.fire).toBe(true);
    expect(coopInput.fire).toBe(false);

    // Mine directly ahead causes measurable steering avoidance
    const mineAhead = [{ pos: { x: cars[0]!.pos.x + fwdX * 8, y: cars[0]!.pos.y + fwdY * 8 } }];
    const withMine = autopilotInput(cars[0]!, track, [cars[0]!], 0, { mines: mineAhead });
    const noMine = autopilotInput(cars[0]!, track, [cars[0]!], 0);
    expect(Math.abs(withMine.steer - noMine.steer)).toBeGreaterThan(0.05);
  });

  it('records and replays deterministic input frames with seed, carCount, teamMode & slow-mo', () => {
    const replay = new ReplayController();
    replay.reset(4242, 6, 'teams_3v3');
    expect(replay.getMetadata()).toEqual({ seed: 4242, carCount: 6, teamMode: 'teams_3v3' });
    const frameA = [{ ...NO_INPUT, throttle: 1, steer: 0.5 }, NO_INPUT];
    for (let i = 0; i < 40; i++) replay.record(frameA);
    expect(replay.hasRecording()).toBe(true);
    expect(replay.startPlayback()).toBe(true);

    const first = replay.nextFrame(2);
    expect(Array.isArray(first)).toBe(true);
    replay.toggleSlowMo();
    const skipped = replay.nextFrame(2);
    const played = replay.nextFrame(2);
    expect(skipped).toBe('skip');
    expect(Array.isArray(played)).toBe(true);
  });

  it('computes 3D stereo panning and distance attenuation relative to listener', () => {
    const center = computeSpatialParams({ x: 0, y: 0 }, { x: 0, y: 0 });
    expect(center.pan).toBe(0);
    expect(center.attenuation).toBe(1);

    const farRight = computeSpatialParams({ x: 0, y: 0 }, { x: 40, y: -40 });
    expect(farRight.pan).toBeGreaterThan(0.5);
    expect(farRight.attenuation).toBeLessThan(0.7);
  });
});
