// src/sim/roster.ts - Drivers, AI Opponents and Planet Bosses
// Sourced strictly from docs/RESEARCH.md

import type { CarModelType } from '../render/carMesh';
import type { DriverSkills } from './stats';

export interface DriverDef {
  readonly id: string;
  readonly name: string;
  readonly planet: string;
  readonly skills: DriverSkills;
  readonly bonus1: string;
  readonly bonus2: string;
  readonly accentColor: string;
}

/**
 * Playable drivers per docs/RESEARCH.md section 3.1, lines 365-374.
 * Each driver has +1 in exactly two of the four skills (Olaf has +1 in all four).
 */
export const DRIVERS: readonly DriverDef[] = [
  // docs/RESEARCH.md line 367: Snake Sanders | Terra | Accel +1 | Top Speed +1
  {
    id: 'snake',
    name: 'Snake Sanders',
    planet: 'Terra',
    skills: { accel: 1, topSpeed: 1, cornering: 0, jumping: 0 },
    bonus1: '+1 Acceleration',
    bonus2: '+1 Top Speed',
    accentColor: '#e63946',
  },
  // docs/RESEARCH.md line 368: Cyberhawk | Serpentis | Accel +1 | Jumping +1
  {
    id: 'cyberhawk',
    name: 'Cyberhawk',
    planet: 'Serpentis',
    skills: { accel: 1, topSpeed: 0, cornering: 0, jumping: 1 },
    bonus1: '+1 Acceleration',
    bonus2: '+1 Jumping',
    accentColor: '#9b5de5',
  },
  // docs/RESEARCH.md line 369: Ivanzypher | Fleagull | Top Speed +1 | Jumping +1
  {
    id: 'ivanzypher',
    name: 'Ivanzypher',
    planet: 'Fleagull',
    skills: { accel: 0, topSpeed: 1, cornering: 0, jumping: 1 },
    bonus1: '+1 Top Speed',
    bonus2: '+1 Jumping',
    accentColor: '#2a9d8f',
  },
  // docs/RESEARCH.md line 370: Katarina Lyons | Panteros V | Cornering +1 | Jumping +1
  {
    id: 'katarina',
    name: 'Katarina Lyons',
    planet: 'Panteros V',
    skills: { accel: 0, topSpeed: 0, cornering: 1, jumping: 1 },
    bonus1: '+1 Cornering',
    bonus2: '+1 Jumping',
    accentColor: '#f4a261',
  },
  // docs/RESEARCH.md line 371: Jake Badlands | Xeno Prime | Accel +1 | Cornering +1
  {
    id: 'jake',
    name: 'Jake Badlands',
    planet: 'Xeno Prime',
    skills: { accel: 1, topSpeed: 0, cornering: 1, jumping: 0 },
    bonus1: '+1 Acceleration',
    bonus2: '+1 Cornering',
    accentColor: '#e76f51',
  },
  // docs/RESEARCH.md line 372: Tarquinn | Aurora | Top Speed +1 | Cornering +1
  {
    id: 'tarquinn',
    name: 'Tarquinn',
    planet: 'Aurora',
    skills: { accel: 0, topSpeed: 1, cornering: 1, jumping: 0 },
    bonus1: '+1 Top Speed',
    bonus2: '+1 Cornering',
    accentColor: '#457b9d',
  },
  // docs/RESEARCH.md line 373: Olaf (secret) | Valhalla | +1 on all four skills
  {
    id: 'olaf',
    name: 'Olaf',
    planet: 'Valhalla',
    skills: { accel: 1, topSpeed: 1, cornering: 1, jumping: 1 },
    bonus1: '+1 All Skills',
    bonus2: '',
    accentColor: '#00bbf9',
  },
];

export type PlanetType = 'chem6' | 'drakonis' | 'bogmire' | 'newMojave' | 'nho' | 'inferno';

/**
 * AI Opponents per docs/RESEARCH.md section 3.2, lines 390-395.
 */
export const TWIN_OPPONENTS = {
  // docs/RESEARCH.md line 392: Rip | Twin, races on every planet; grey car
  rip: { name: 'Rip', role: 'twin' as const, carColor: 0x8f9297 },
  // docs/RESEARCH.md line 393: Shred | Twin, races on every planet; brown car | sits out of 2P races
  shred: { name: 'Shred', role: 'twin' as const, carColor: 0x7a4a21 },
};

/**
 * Planet Bosses (Local Drivers) per docs/RESEARCH.md lines 27-35 and line 394 (car painted deep purple).
 */
export interface PlanetBossDef {
  readonly name: string;
  readonly carModel: CarModelType;
  readonly carColor: number;
}

export const PLANET_BOSSES: Record<PlanetType, PlanetBossDef> = {
  // docs/RESEARCH.md line 29 & line 394
  chem6: { name: 'Viper MacKay', carModel: 'marauder', carColor: 0x6a2d8f },
  // docs/RESEARCH.md line 30 & line 394
  drakonis: { name: 'Grinder X19', carModel: 'airBlade', carColor: 0x6a2d8f },
  // docs/RESEARCH.md line 31 & line 394
  bogmire: { name: 'Ragewortt', carModel: 'battleTrak', carColor: 0x6a2d8f },
  // docs/RESEARCH.md line 32 & line 394
  newMojave: { name: 'Roadkill Kelly', carModel: 'battleTrak', carColor: 0x6a2d8f },
  // docs/RESEARCH.md line 33 & line 394
  nho: { name: 'Butcher Icebone', carModel: 'havac', carColor: 0x6a2d8f },
  // docs/RESEARCH.md line 34 & line 394
  inferno: { name: 'J.B. Slash', carModel: 'havac', carColor: 0x6a2d8f },
};
