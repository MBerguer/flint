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
