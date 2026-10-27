import type { CarModelType } from '../render/carMesh';

export interface DriverDef {
  id: string;
  name: string;
  planet: string;
  bonus1: string;
  bonus2: string;
  accentColor: string;
}

export const DRIVERS: readonly DriverDef[] = [
  { id: 'snake', name: 'Snake Sanders', planet: 'Terra', bonus1: '+1 Accel', bonus2: '+1 Turn', accentColor: '#e63946' },
  { id: 'tarquinn', name: 'Tarquinn', planet: 'Aurora', bonus1: '+1 Top Speed', bonus2: '+1 Accel', accentColor: '#457b9d' },
  { id: 'jake', name: 'Jake Badlands', planet: 'Xeno Prime', bonus1: '+1 Accel', bonus2: '+1 Armor', accentColor: '#e76f51' },
  { id: 'katarina', name: 'Katarina Lyons', planet: 'Panteros V', bonus1: '+1 Turn', bonus2: '+1 Armor', accentColor: '#f4a261' },
  { id: 'ivanzypher', name: 'Ivanzypher', planet: 'Fleagull', bonus1: '+1 Turn', bonus2: '+1 Top Speed', accentColor: '#2a9d8f' },
  { id: 'cyberhawk', name: 'Cyberhawk', planet: 'Fleagull', bonus1: '+1 Accel', bonus2: '+1 Top Speed', accentColor: '#9b5de5' },
  { id: 'olaf', name: 'Olaf', planet: 'Valhalla', bonus1: '+1 Speed', bonus2: '+1 Accel', accentColor: '#00bbf9' },
];

export interface CarCatalogItem {
  id: CarModelType;
  name: string;
  price: number;
  armorMax: number;
  topSpeed: number;
  accel: number;
  handling: number;
}

export const CAR_CATALOG: readonly CarCatalogItem[] = [
  { id: 'dirtDevil', name: 'Dirt Devil', price: 18000, armorMax: 4, topSpeed: 2, accel: 3, handling: 3 },
  { id: 'marauder', name: 'Marauder', price: 28000, armorMax: 5, topSpeed: 3, accel: 4, handling: 2 },
  { id: 'airBlade', name: 'Air Blade', price: 70000, armorMax: 6, topSpeed: 4, accel: 4, handling: 4 },
  { id: 'battleTrak', name: 'Battle Trak', price: 110000, armorMax: 7, topSpeed: 4, accel: 5, handling: 3 },
  { id: 'havac', name: 'Havac', price: 130000, armorMax: 7, topSpeed: 5, accel: 5, handling: 5 },
];

export interface UpgradesState {
  armor: number;
  engine: number;
  tires: number;
  forward: number;
  drop: number;
  boost: number;
}

export interface ChampionshipState {
  driver: DriverDef;
  difficulty: 'rookie' | 'veteran' | 'warrior';
  players: 1 | 2;
  planet: 'chem6' | 'drakonis' | 'bogmire' | 'newMojave' | 'nho' | 'inferno';
  division: 'B' | 'A';
  raceNumber: number; // 1-based, 1 to 8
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
    money: initial?.money ?? 10000, // Initial cash for car purchase / upgrades
    score: initial?.score ?? 0,
    pointsNeeded: initial?.pointsNeeded ?? 1600, // Chem VI threshold
    carModel: initial?.carModel ?? 'dirtDevil',
    carColor: initial?.carColor ?? 0xd92626,
    upgrades: initial?.upgrades ?? {
      armor: 1,
      engine: 1,
      tires: 1,
      forward: 1,
      drop: 1,
      boost: 1,
    },
  };
}

export function applyRaceFinishing(
  champ: ChampionshipState,
  place: number,
  moneyEarned: number,
): void {
  const pointsTable = [400, 200, 100, 0];
  const points = pointsTable[place - 1] ?? 0;
  champ.score += points;
  champ.money += moneyEarned;
  champ.raceNumber += 1;
}

export function canAdvance(champ: ChampionshipState): boolean {
  return champ.score >= champ.pointsNeeded;
}

export type PlanetType = 'chem6' | 'drakonis' | 'bogmire' | 'newMojave' | 'nho' | 'inferno';
export type DifficultyType = 'rookie' | 'veteran' | 'warrior';

export const PLANET_ORDER: readonly PlanetType[] = [
  'chem6',
  'drakonis',
  'bogmire',
  'newMojave',
  'nho',
  'inferno',
];

export const PLANET_POINTS_NEEDED: Record<PlanetType, number> = {
  chem6: 1600,
  drakonis: 2000,
  bogmire: 2900,
  newMojave: 3200,
  nho: 3200,
  inferno: 3200,
};

export const PLANET_RACES_COUNT: Record<PlanetType, number> = {
  chem6: 8,
  drakonis: 10,
  bogmire: 12,
  newMojave: 14,
  nho: 14,
  inferno: 14,
};

export const PLANET_TRACK_COUNTS: Record<PlanetType, number> = {
  chem6: 4,
  drakonis: 5,
  bogmire: 6,
  newMojave: 7,
  nho: 7,
  inferno: 7,
};

export const DIFFICULTY_MAX_PLANET: Record<DifficultyType, PlanetType> = {
  rookie: 'bogmire',
  veteran: 'nho',
  warrior: 'inferno',
};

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

  // In Division A: check difficulty limits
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

  // Advance to next planet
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
