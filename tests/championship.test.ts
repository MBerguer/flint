import { describe, expect, it } from 'vitest';
import {
  createChampionship,
  applyRaceFinishing,
  canAdvance,
  advanceChampionship,
  DRIVERS,
  CAR_CATALOG,
} from '../src/sim/championship';
import { encodePassword, decodePassword } from '../src/sim/password';

describe('championship economy and progression', () => {
  it('initializes championship with authentic starting numbers per RESEARCH 1', () => {
    const champ = createChampionship();
    expect(champ.driver.name).toBe('Snake Sanders');
    expect(champ.planet).toBe('chem6');
    expect(champ.division).toBe('B');
    expect(champ.money).toBe(20000);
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
    expect(champ.money).toBe(30000);
    expect(champ.raceNumber).toBe(2);
    expect(canAdvance(champ)).toBe(false);

    // Race 2: 2nd place
    applyRaceFinishing(champ, 2, 7000);
    expect(champ.score).toBe(600);
    expect(champ.money).toBe(37000);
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

  it('handles division promotion and planet travel correctly', () => {
    const champ = createChampionship({ planet: 'chem6', division: 'B', pointsNeeded: 1600 });
    champ.score = 1600;

    // Promotion from Division B to Division A
    const res1 = advanceChampionship(champ);
    expect(res1.status).toBe('promoted_division');
    expect(champ.division).toBe('A');
    expect(champ.score).toBe(0);
    expect(champ.raceNumber).toBe(1);

    // Promotion from Chem VI Division A to Drakonis Division B
    champ.score = 1600;
    const res2 = advanceChampionship(champ);
    expect(res2.status).toBe('promoted_planet');
    expect(champ.planet).toBe('drakonis');
    expect(champ.division).toBe('B');
    expect(champ.score).toBe(0);
    expect(champ.pointsNeeded).toBe(2000);
  });

  it('replays the same division from zero points when failing to meet points threshold', () => {
    const champ = createChampionship({ planet: 'chem6', division: 'B', pointsNeeded: 1600 });
    champ.raceNumber = 9; // exceeds Chem VI 8 races
    champ.score = 800;
    const res = advanceChampionship(champ);
    expect(res.status).toBe('replayed_division');
    expect(champ.division).toBe('B');
    expect(champ.planet).toBe('chem6');
    expect(champ.score).toBe(0);
    expect(champ.raceNumber).toBe(1);
  });

  it('respects difficulty limits and flags game completion', () => {
    // Rookie cannot advance beyond Bogmire
    const rookieChamp = createChampionship({
      difficulty: 'rookie',
      planet: 'bogmire',
      division: 'A',
      pointsNeeded: 2900,
    });
    rookieChamp.score = 3000;
    const rookieRes = advanceChampionship(rookieChamp);
    expect(rookieRes.status).toBe('won_game');

    // Warrior can conquer Inferno
    const warriorChamp = createChampionship({
      difficulty: 'warrior',
      planet: 'inferno',
      division: 'A',
      pointsNeeded: 3200,
    });
    warriorChamp.score = 3200;
    const warriorRes = advanceChampionship(warriorChamp);
    expect(warriorRes.status).toBe('won_game');
  });

  it('encodes and decodes 12-character passwords with integrity checks', () => {
    const champ = createChampionship({
      driver: DRIVERS.find((d) => d.id === 'jake')!, // Jake Badlands
      difficulty: 'warrior',
      planet: 'drakonis',
      division: 'A',
      carModel: 'airBlade',
      money: 45000,
    });
    champ.upgrades.armor = 3;
    champ.upgrades.forward = 5;

    const pwd = encodePassword(champ);
    expect(pwd).toMatch(/^[0-9A-Z]{4}-[0-9A-Z]{4}-[0-9A-Z]{4}$/);

    const decoded = decodePassword(pwd);
    expect(decoded).not.toBeNull();
    expect(decoded!.driver?.id).toBe('jake');
    expect(decoded!.difficulty).toBe('warrior');
    expect(decoded!.planet).toBe('drakonis');
    expect(decoded!.division).toBe('A');
    expect(decoded!.carModel).toBe('airBlade');
    expect(decoded!.money).toBe(45000);
    expect(decoded!.upgrades?.armor).toBe(3);
    expect(decoded!.upgrades?.forward).toBe(5);

    // Corrupted password fails checksum
    const corrupted = pwd.replace('A', 'B');
    if (corrupted !== pwd) {
      expect(decodePassword(corrupted)).toBeNull();
    }
  });
});
