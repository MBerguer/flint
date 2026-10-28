// src/sim/carStats.ts - Dynamic physics, armor, and armament application
// Sourced strictly from docs/RESEARCH.md sections 3.1, 3.2, 4.1, 4.2, 4.3

import type { CarState } from '../../src/sim/car';
import type { ChampionshipState } from '../../src/sim/championship';
import { getArmorSpheres } from '../../src/sim/catalog';
import { PLANET_BOSSES } from '../../src/sim/roster';
import { computeCarPhysics } from '../../src/sim/stats';

export function applyCarStats(cars: CarState[], champ: ChampionshipState): void {
  // Player car
  if (cars[0]) {
    cars[0].model = champ.carModel;
    cars[0].stats = computeCarPhysics(champ.driver.skills, champ.carModel, champ.upgrades);
    cars[0].maxArmor = getArmorSpheres(champ.upgrades.armor) * 100;
    cars[0].armor = cars[0].maxArmor;
    cars[0].boostCharges = champ.upgrades.boost;
  }

  // Authentic AI stats: Rip (Twin), Shred (Twin), and Local Planet Boss per RESEARCH.md
  // docs/RESEARCH.md line 392: Rip | Twin, races on every planet; grey car
  if (cars[1]) {
    const ripSkills = { accel: 1, topSpeed: 0, cornering: 0, jumping: 0 };
    cars[1].stats = computeCarPhysics(ripSkills, cars[1].model, {
      armor: champ.division === 'A' ? 1 : 0,
      engine: champ.division === 'A' ? 1 : 0,
      tires: 0,
      shocks: 0,
      forward: 2,
      drop: 2,
      boost: 2,
    });
    cars[1].maxArmor = getArmorSpheres(champ.division === 'A' ? 1 : 0) * 100;
    cars[1].armor = cars[1].maxArmor;
  }

  // docs/RESEARCH.md line 393: Shred | Twin, races on every planet; brown car
  if (cars[2]) {
    const shredSkills = { accel: 0, topSpeed: 1, cornering: 0, jumping: 0 };
    cars[2].stats = computeCarPhysics(shredSkills, cars[2].model, {
      armor: champ.division === 'A' ? 1 : 0,
      engine: champ.division === 'A' ? 1 : 0,
      tires: 0,
      shocks: 0,
      forward: 2,
      drop: 2,
      boost: 2,
    });
    cars[2].maxArmor = getArmorSpheres(champ.division === 'A' ? 1 : 0) * 100;
    cars[2].armor = cars[2].maxArmor;
  }

  // docs/RESEARCH.md lines 27-35 & line 394: Planet Boss (Local Driver)
  if (cars[3]) {
    const bossDef = PLANET_BOSSES[champ.planet];
    const bossSkills = { accel: 1, topSpeed: 1, cornering: 1, jumping: 1 };
    const bossUpgrades = {
      armor: champ.division === 'A' ? 2 : 1,
      engine: champ.division === 'A' ? 2 : 1,
      tires: 1,
      shocks: 1,
      forward: 3,
      drop: 3,
      boost: 3,
    };
    if (bossDef?.carModel) cars[3].model = bossDef.carModel;
    cars[3].stats = computeCarPhysics(bossSkills, cars[3].model, bossUpgrades);
    cars[3].maxArmor = getArmorSpheres(bossUpgrades.armor) * 100;
    cars[3].armor = cars[3].maxArmor;
  }
}
