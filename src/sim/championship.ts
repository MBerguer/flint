// src/sim/championship.ts - Championship season flow, state, and rules
// Sourced strictly from docs/RESEARCH.md

import type { CarModelType } from '../render/carMesh';
import type { DriverSkills, UpgradesState } from './stats';
import { DRIVERS, type DriverDef, type PlanetType } from './roster';
import {
  STARTING_MONEY,
  STARTING_ARMAMENT_CHARGES,
  FINISHING_POINTS,
} from './catalog';

export * from './roster';
export * from './catalog';
export { type DriverSkills, type UpgradesState } from './stats';

export type DifficultyType = 'rookie' | 'veteran' | 'warrior';

// docs/RESEARCH.md lines 27-35
export const PLANET_ORDER: readonly PlanetType[] = [
  'chem6',     // Planet 1, line 29
  'drakonis',  // Planet 2, line 30
  'bogmire',   // Planet 3, line 31
  'newMojave', // Planet 4, line 32
  'nho',       // Planet 5, line 33
  'inferno',   // Planet 6, line 34
];

export const PLANET_POINTS_NEEDED: Record<PlanetType, number> = {
  chem6: 1600,     // line 29
  drakonis: 2000,  // line 30
  bogmire: 2900,   // line 31
  newMojave: 3200, // line 32
  nho: 3200,       // line 33
  inferno: 3200,   // line 34
};

export const PLANET_RACES_COUNT: Record<PlanetType, number> = {
  chem6: 8,      // line 29
  drakonis: 10,  // line 30
  bogmire: 12,   // line 31
  newMojave: 14, // line 32
  nho: 14,       // line 33
  inferno: 14,   // line 34
};

export const PLANET_TRACK_COUNTS: Record<PlanetType, number> = {
  chem6: 4,      // line 29
  drakonis: 5,  // line 30
  bogmire: 6,   // line 31
  newMojave: 7, // line 32
  nho: 7,       // line 33
  inferno: 7,   // line 34
};

// docs/RESEARCH.md lines 82-87
export const DIFFICULTY_MAX_PLANET: Record<DifficultyType, PlanetType> = {
  rookie: 'bogmire',   // line 84: Chem VI, Drakonis, Bogmire
  veteran: 'nho',      // line 85: up to Nho
  warrior: 'inferno',  // line 86: adds Inferno
};

export interface ChampionshipState {
  driver: DriverDef;
  difficulty: DifficultyType;
  players: 1 | 2;
  planet: PlanetType;
  division: 'B' | 'A';
  raceNumber: number;
  money: number;
  score: number;
  pointsNeeded: number;
  carModel: CarModelType;
  carColor: number;
  upgrades: UpgradesState;
}

export function createChampionship(initial?: Partial<ChampionshipState>): ChampionshipState {
  return {
    driver: initial?.driver ?? DRIVERS[0]!,
    difficulty: initial?.difficulty ?? 'rookie',
    players: initial?.players ?? 1,
    planet: initial?.planet ?? 'chem6',
    division: initial?.division ?? 'B',
    raceNumber: initial?.raceNumber ?? 1,
    // docs/RESEARCH.md line 442: Starting money: $20,000
    money: initial?.money ?? STARTING_MONEY,
    score: initial?.score ?? 0,
    // docs/RESEARCH.md line 29: Chem VI points threshold: 1600
    pointsNeeded: initial?.pointsNeeded ?? 1600,
    carModel: initial?.carModel ?? 'dirtDevil',
    carColor: initial?.carColor ?? 0xd92626,
    upgrades: initial?.upgrades ?? {
      armor: 0,
      engine: 0,
      tires: 0,
      shocks: 0,
      forward: STARTING_ARMAMENT_CHARGES,
      drop: STARTING_ARMAMENT_CHARGES,
      boost: STARTING_ARMAMENT_CHARGES,
    },
  };
}

export function applyRaceFinishing(
  champ: ChampionshipState,
  place: number,
  moneyEarned: number,
): void {
  const points = FINISHING_POINTS[place - 1] ?? 0;
  champ.score += points;
  champ.money += moneyEarned;
  champ.raceNumber += 1;
}

export function canAdvance(champ: ChampionshipState): boolean {
  return champ.score >= champ.pointsNeeded;
}

export interface AdvanceResult {
  status: 'promoted_division' | 'promoted_planet' | 'won_game' | 'replayed_division' | 'not_ready';
  prevPlanet: PlanetType;
  newPlanet: PlanetType;
  prevDivision: 'B' | 'A';
  newDivision: 'B' | 'A';
}

export function advanceChampionship(champ: ChampionshipState): AdvanceResult {
  const prevPlanet = champ.planet;
  const prevDivision = champ.division;

  if (!canAdvance(champ)) {
    const maxRaces = PLANET_RACES_COUNT[champ.planet];
    if (champ.raceNumber > maxRaces) {
      champ.score = 0;
      champ.raceNumber = 1;
      return {
        status: 'replayed_division',
        prevPlanet,
        newPlanet: champ.planet,
        prevDivision,
        newDivision: champ.division,
      };
    }
    return {
      status: 'not_ready',
      prevPlanet,
      newPlanet: champ.planet,
      prevDivision,
      newDivision: champ.division,
    };
  }

  // Target met
  if (champ.division === 'B') {
    champ.division = 'A';
    champ.score = 0;
    champ.raceNumber = 1;
    return {
      status: 'promoted_division',
      prevPlanet,
      newPlanet: champ.planet,
      prevDivision,
      newDivision: 'A',
    };
  }

  // In Division A: check difficulty limits (docs/RESEARCH.md lines 82-87)
  const maxAllowed = DIFFICULTY_MAX_PLANET[champ.difficulty];
  if (champ.planet === maxAllowed) {
    return {
      status: 'won_game',
      prevPlanet,
      newPlanet: champ.planet,
      prevDivision,
      newDivision: champ.division,
    };
  }

  // Advance to next planet (docs/RESEARCH.md lines 27-35)
  const currIdx = PLANET_ORDER.indexOf(champ.planet);
  const nextPlanet = PLANET_ORDER[currIdx + 1] ?? champ.planet;
  champ.planet = nextPlanet;
  champ.division = 'B';
  champ.score = 0;
  champ.raceNumber = 1;
  champ.pointsNeeded = PLANET_POINTS_NEEDED[nextPlanet];

  return {
    status: 'promoted_planet',
    prevPlanet,
    newPlanet: nextPlanet,
    prevDivision,
    newDivision: 'B',
  };
}
