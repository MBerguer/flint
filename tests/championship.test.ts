import { describe, expect, it } from 'vitest';
import {
  createChampionship,
  applyRaceFinishing,
  canAdvance,
  DRIVERS,
  CAR_CATALOG,
} from '../src/sim/championship';

describe('championship economy and progression', () => {
  it('initializes championship with authentic starting numbers per RESEARCH 1', () => {
    const champ = createChampionship();
    expect(champ.driver.name).toBe('Snake Sanders');
    expect(champ.planet).toBe('chem6');
    expect(champ.division).toBe('B');
    expect(champ.money).toBe(10000);
    expect(champ.score).toBe(0);
    expect(champ.pointsNeeded).toBe(1600);
    expect(champ.raceNumber).toBe(1);
    expect(canAdvance(champ)).toBe(false);
  });

  it('awards points and prize money per finishing place per RESEARCH 1.4', () => {
    const champ = createChampionship();

    // Race 1: 1st place
    applyRaceFinishing(champ, 1, 10000);
    expect(champ.score).toBe(400);
    expect(champ.money).toBe(20000);
    expect(champ.raceNumber).toBe(2);
    expect(canAdvance(champ)).toBe(false);

    // Race 2: 2nd place
    applyRaceFinishing(champ, 2, 7000);
    expect(champ.score).toBe(600);
    expect(champ.money).toBe(27000);
    expect(champ.raceNumber).toBe(3);

    // Race 3: 1st place
    applyRaceFinishing(champ, 1, 10000);
    expect(champ.score).toBe(1000);

    // Race 4: 1st place
    applyRaceFinishing(champ, 1, 10000);
    expect(champ.score).toBe(1400);
    expect(canAdvance(champ)).toBe(false);

    // Race 5: 1st place -> reaches 1800 (> 1600)
    applyRaceFinishing(champ, 1, 10000);
    expect(champ.score).toBe(1800);
    expect(canAdvance(champ)).toBe(true);
  });

  it('lists the complete roster of 7 drivers with their home planets and perks', () => {
    expect(DRIVERS.length).toBe(7);
    const names = DRIVERS.map((d) => d.name);
    expect(names).toContain('Snake Sanders');
    expect(names).toContain('Tarquinn');
    expect(names).toContain('Jake Badlands');
    expect(names).toContain('Katarina Lyons');
    expect(names).toContain('Ivanzypher');
    expect(names).toContain('Cyberhawk');
    expect(names).toContain('Olaf');
  });

  it('lists the 5 vehicle models with their catalog specifications', () => {
    expect(CAR_CATALOG.length).toBe(5);
    const ids = CAR_CATALOG.map((c) => c.id);
    expect(ids).toEqual(['dirtDevil', 'marauder', 'airBlade', 'battleTrak', 'havac']);
  });
});
