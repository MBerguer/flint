// src/sim/catalog.ts - Vehicles, Armaments, Parts Upgrades, and Rewards
// Sourced strictly from docs/RESEARCH.md

import type { CarModelType } from '../render/carMesh';
import type { PlanetType } from './roster';

export interface CarCatalogItem {
  readonly id: CarModelType;
  readonly name: string;
  readonly price: number;
  readonly forwardWeapon: string;
  readonly dropWeapon: string;
  readonly boost: string;
  readonly soldOn: readonly PlanetType[];
  readonly tiresUpgradable: boolean;
  readonly shocksUpgradable: boolean;
  readonly armorMax: number;
  readonly topSpeed: number;
  readonly accel: number;
  readonly handling: number;
}

/**
 * Vehicle catalog and availability per docs/RESEARCH.md section 4.1, lines 423-429.
 */
export const CAR_CATALOG: readonly CarCatalogItem[] = [
  // docs/RESEARCH.md line 425: Dirt Devil | $18,000 | Chem VI, Drakonis
  {
    id: 'dirtDevil',
    name: 'Dirt Devil',
    price: 18000,
    forwardWeapon: 'VK Plasma Rifle',
    dropWeapon: "BF's Slip Sauce",
    boost: 'Locust Jump Jets',
    soldOn: ['chem6', 'drakonis'],
    tiresUpgradable: true,
    shocksUpgradable: true,
    armorMax: 4,
    topSpeed: 2,
    accel: 3,
    handling: 3,
  },
  // docs/RESEARCH.md line 426: Marauder | $18,000 | Chem VI, Drakonis, Bogmire, New Mojave
  {
    id: 'marauder',
    name: 'Marauder',
    price: 18000,
    forwardWeapon: 'VK Plasma Rifle',
    dropWeapon: "BF's Slip Sauce",
    boost: 'Locust Jump Jets',
    soldOn: ['chem6', 'drakonis', 'bogmire', 'newMojave'],
    tiresUpgradable: true,
    shocksUpgradable: true,
    armorMax: 5,
    topSpeed: 3,
    accel: 4,
    handling: 2,
  },
  // docs/RESEARCH.md line 427: Air Blade | $70,000 | Chem VI, Drakonis, New Mojave, Nho, Inferno
  {
    id: 'airBlade',
    name: 'Air Blade',
    price: 70000,
    forwardWeapon: 'Rogue Missile',
    dropWeapon: 'Bear Claw Mine',
    boost: 'Lightning Nitro',
    soldOn: ['chem6', 'drakonis', 'newMojave', 'nho', 'inferno'],
    tiresUpgradable: true,
    shocksUpgradable: true,
    armorMax: 6,
    topSpeed: 4,
    accel: 4,
    handling: 4,
  },
  // docs/RESEARCH.md line 428: Battle Trak | $110,000 | Bogmire, New Mojave, Nho, Inferno
  {
    id: 'battleTrak',
    name: 'Battle Trak',
    price: 110000,
    forwardWeapon: 'Rogue Missile',
    dropWeapon: 'KO Scatter Pack',
    boost: 'Lightning Nitro',
    soldOn: ['bogmire', 'newMojave', 'nho', 'inferno'],
    tiresUpgradable: false,
    shocksUpgradable: true,
    armorMax: 7,
    topSpeed: 4,
    accel: 5,
    handling: 3,
  },
  // docs/RESEARCH.md line 429: Havac | $130,000 | Nho, Inferno
  {
    id: 'havac',
    name: 'Havac',
    price: 130000,
    forwardWeapon: 'Sundog Beam',
    dropWeapon: 'KO Scatter Pack',
    boost: 'Lightning Nitro',
    soldOn: ['nho', 'inferno'],
    tiresUpgradable: false,
    shocksUpgradable: false,
    armorMax: 7,
    topSpeed: 5,
    accel: 5,
    handling: 5,
  },
];

// docs/RESEARCH.md line 442: Starting money: $20,000
export const STARTING_MONEY = 20000;
// docs/RESEARCH.md line 421: All cars start with Level 0 parts and 1 charge of each armament
export const STARTING_ARMAMENT_CHARGES = 1;
// docs/RESEARCH.md line 449: Max 7 per armament (1 free + 6 bought)
export const MAX_ARMAMENT_CHARGES = 7;

/**
 * Armament definitions and prices per extra charge per docs/RESEARCH.md section 4.2, lines 451-460.
 */
export interface ArmamentDef {
  readonly name: string;
  readonly slot: 'forward' | 'drop' | 'boost';
  readonly pricePerCharge: number;
  readonly cars: readonly CarModelType[];
}

export const ARMAMENTS = {
  // docs/RESEARCH.md line 453: VK Plasma Rifle | Forward | $14,000 | Dirt Devil, Marauder
  vkPlasmaRifle: { name: 'VK Plasma Rifle', slot: 'forward' as const, pricePerCharge: 14000, cars: ['dirtDevil', 'marauder'] as const },
  // docs/RESEARCH.md line 454: Rogue Missile | Forward | $20,000 | Air Blade, Battle Trak
  rogueMissile: { name: 'Rogue Missile', slot: 'forward' as const, pricePerCharge: 20000, cars: ['airBlade', 'battleTrak'] as const },
  // docs/RESEARCH.md line 455: Sundog Beam | Forward | $20,000 | Havac
  sundogBeam: { name: 'Sundog Beam', slot: 'forward' as const, pricePerCharge: 20000, cars: ['havac'] as const },
  // docs/RESEARCH.md line 456: BF's Slip Sauce | Drop | $20,000 | Dirt Devil, Marauder
  slipSauce: { name: "BF's Slip Sauce", slot: 'drop' as const, pricePerCharge: 20000, cars: ['dirtDevil', 'marauder'] as const },
  // docs/RESEARCH.md line 457: Bear Claw Mine | Drop | $20,000 | Air Blade
  bearClawMine: { name: 'Bear Claw Mine', slot: 'drop' as const, pricePerCharge: 20000, cars: ['airBlade'] as const },
  // docs/RESEARCH.md line 458: KO Scatter Pack | Drop | $24,000 | Battle Trak, Havac
  koScatterPack: { name: 'KO Scatter Pack', slot: 'drop' as const, pricePerCharge: 24000, cars: ['battleTrak', 'havac'] as const },
  // docs/RESEARCH.md line 459: Locust Jump Jets | Boost | $6,000 | Dirt Devil, Marauder
  locustJumpJets: { name: 'Locust Jump Jets', slot: 'boost' as const, pricePerCharge: 6000, cars: ['dirtDevil', 'marauder'] as const },
  // docs/RESEARCH.md line 460: Lightning Nitro | Boost | $24,000 | Air Blade, Battle Trak, Havac
  lightningNitro: { name: 'Lightning Nitro', slot: 'boost' as const, pricePerCharge: 24000, cars: ['airBlade', 'battleTrak', 'havac'] as const },
} as const;

/**
 * Equipment parts upgrades and costs per docs/RESEARCH.md section 4.3, lines 468-474.
 */
export interface PartLevelDef {
  readonly level: number;
  readonly name: string;
  readonly price: number;
}

export const PARTS_UPGRADES = {
  // docs/RESEARCH.md line 470
  engine: [
    { level: 0, name: 'Cobra Mark VII', price: 0 },
    { level: 1, name: 'War Hammer', price: 40000 },
    { level: 2, name: 'Super Charger', price: 70000 },
    { level: 3, name: 'Atlas Power Boss', price: 110000 },
  ],
  // docs/RESEARCH.md line 471
  armor: [
    { level: 0, name: 'Defender', price: 0 },
    { level: 1, name: 'Rhino Skin', price: 24000 },
    { level: 2, name: 'Saber Tooth', price: 48000 },
    { level: 3, name: 'Atlas Powerplate', price: 64000 },
  ],
  // docs/RESEARCH.md line 472
  shocks: [
    { level: 0, name: 'Grasshoppers', price: 0 },
    { level: 1, name: 'Hydrosprings', price: 20000 },
    { level: 2, name: 'Hydro Twinpacks', price: 40000 },
    { level: 3, name: 'Atlas Power Lifts', price: 60000 },
  ],
  // docs/RESEARCH.md line 473
  tires: [
    { level: 0, name: 'Track Masters', price: 0 },
    { level: 1, name: 'Road Warriors', price: 30000 },
    { level: 2, name: 'Super Mudwhumpers', price: 50000 },
    { level: 3, name: 'Atlas Power Claws', price: 70000 },
  ],
} as const;

// docs/RESEARCH.md line 478: New car = 3 spheres; each armor level adds 1 (3, 4, 5, 6)
export function getArmorSpheres(armorLevel: number): number {
  return 3 + Math.min(3, Math.max(0, armorLevel));
}

// docs/RESEARCH.md lines 56-62
export const FINISHING_POINTS = [
  400, // 1st: docs/RESEARCH.md line 58
  200, // 2nd: docs/RESEARCH.md line 59
  100, // 3rd: docs/RESEARCH.md line 60
  0,   // 4th: docs/RESEARCH.md line 61
] as const;

// docs/RESEARCH.md lines 56-62: Finishing prizes ($10,000, $7,000, $4,000, $0)
export const FINISHING_PRIZES = [
  10000, // 1st: $10,000, Gemini Gold Trophy, docs/RESEARCH.md line 58
  7000,  // 2nd: $7,000, Silver Atlas Trophy, docs/RESEARCH.md line 59
  4000,  // 3rd: $4,000, Blue Ribbon, docs/RESEARCH.md line 60
  0,     // 4th: $0, docs/RESEARCH.md line 61
] as const;

// docs/RESEARCH.md lines 67-72
export const IN_RACE_BONUSES = {
  moneyPickup: 1000, // docs/RESEARCH.md line 69
  attackBonus: 1000, // docs/RESEARCH.md line 70
  lappingBonus: 5000, // docs/RESEARCH.md line 71
} as const;
