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
    cars[0].forwardCharges = champ.upgrades.forward;
    cars[0].maxForwardCharges = champ.upgrades.forward;
    cars[0].dropCharges = champ.upgrades.drop;
    cars[0].maxDropCharges = champ.upgrades.drop;
    cars[0].boostCharges = champ.upgrades.boost;
    cars[0].maxBoostCharges = champ.upgrades.boost;
    cars[0].charges = champ.upgrades.forward;
  }

  // Authentic AI stats: Rip (Twin), Shred (Twin), and Local Planet Boss per RESEARCH.md
  // Rip (Twin)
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
    cars[1].forwardCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[1].maxForwardCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[1].dropCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[1].maxDropCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[1].boostCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[1].maxBoostCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[1].charges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
  }

  // Shred (Twin)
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
    cars[2].forwardCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[2].maxForwardCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[2].dropCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[2].maxDropCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[2].boostCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[2].maxBoostCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[2].charges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
  }

  // Local driver (Planet Boss)
  if (cars[3]) {
    const bossDef = PLANET_BOSSES[champ.planet];
    const bossSkills = { accel: 0, topSpeed: 0, cornering: 0, jumping: 0 }; // unknown: RESEARCH has no data
    if (bossDef?.carModel) cars[3].model = bossDef.carModel; // docs/RESEARCH.md lines 27-34: Marauder, Air Blade, Battle Trak, Havac boss cars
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
    cars[3].forwardCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[3].maxForwardCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[3].dropCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[3].maxDropCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[3].boostCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[3].maxBoostCharges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
    cars[3].charges = 1; // docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
  }
}
