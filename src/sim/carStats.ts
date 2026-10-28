// src/sim/carStats.ts - Dynamic physics, armor, and armament application
// Sourced strictly from docs/RESEARCH.md sections 3.1, 3.2, 4.1, 4.2, 4.3

import type { CarState } from './car';
import type { ChampionshipState } from './championship';
import { getArmorSpheres } from './catalog';
import { PLANET_BOSSES } from './roster';
import { computeCarPhysics } from './stats';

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
    const ripSkills = { accel: 0, topSpeed: 0, cornering: 0, jumping: 0 }; // unknown: RESEARCH has no data
    cars[1].stats = computeCarPhysics(ripSkills, cars[1].model, {
      armor: champ.upgrades.armor, // docs/RESEARCH.md line 403: Opponents upgrade their armor ("Body") when you do.
      engine: 0, // unknown: RESEARCH has no data
      tires: 0, // unknown: RESEARCH has no data
      shocks: 0, // unknown: RESEARCH has no data
      forward: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
      drop: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
      boost: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    });
    cars[1].maxArmor = getArmorSpheres(champ.upgrades.armor) * 100;
    cars[1].armor = cars[1].maxArmor;
  }

  // docs/RESEARCH.md line 393: Shred | Twin, races on every planet; brown car
  if (cars[2]) {
    const shredSkills = { accel: 0, topSpeed: 0, cornering: 0, jumping: 0 }; // unknown: RESEARCH has no data
    cars[2].stats = computeCarPhysics(shredSkills, cars[2].model, {
      armor: champ.upgrades.armor, // docs/RESEARCH.md line 403: Opponents upgrade their armor ("Body") when you do.
      engine: 0, // unknown: RESEARCH has no data
      tires: 0, // unknown: RESEARCH has no data
      shocks: 0, // unknown: RESEARCH has no data
      forward: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
      drop: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
      boost: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    });
    cars[2].maxArmor = getArmorSpheres(champ.upgrades.armor) * 100;
    cars[2].armor = cars[2].maxArmor;
  }

  // docs/RESEARCH.md line 394: Local driver | One per planet (table in 1.2); car painted deep purple
  if (cars[3]) {
    const bossDef = PLANET_BOSSES[champ.planet];
    const bossSkills = { accel: 0, topSpeed: 0, cornering: 0, jumping: 0 }; // unknown: RESEARCH has no data
    if (bossDef?.carModel) cars[3].model = bossDef.carModel; // docs/RESEARCH.md lines 29-34: Marauder, Air Blade, Battle Trak, Havac boss cars
    cars[3].stats = computeCarPhysics(bossSkills, cars[3].model, {
      armor: champ.upgrades.armor, // docs/RESEARCH.md line 403: Opponents upgrade their armor ("Body") when you do.
      engine: 0, // unknown: RESEARCH has no data
      tires: 0, // unknown: RESEARCH has no data
      shocks: 0, // unknown: RESEARCH has no data
      forward: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
      drop: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
      boost: 1, // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    });
    cars[3].maxArmor = getArmorSpheres(champ.upgrades.armor) * 100;
    cars[3].armor = cars[3].maxArmor;
  }
}
