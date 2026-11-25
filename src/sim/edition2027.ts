// src/sim/edition2027.ts - Edition 2027 (RRR v16+) rules: 6-car grids, playable bosses, teams & Legend AI

import type { CarModelType } from '../render/carMesh';
import type { DriverDef, PlanetType } from './roster';

export type GameEdition = 'classic1993' | 'edition2027';
export type TeamMode = 'ffa' | 'coop_ai' | 'teams_2v2' | 'teams_3v3';

export interface PlayableBoss {
  readonly id: string;
  readonly name: string;
  readonly planet: PlanetType;
  readonly carModel: CarModelType;
  readonly color: number;
  readonly tagline: string;
}

export const PLAYABLE_BOSSES: readonly PlayableBoss[] = [
  { id: 'viper', name: 'VIPER MACKAY', planet: 'chem6', carModel: 'marauder', color: 0xdc2626, tagline: 'Chem VI Apex Predator' },
  { id: 'grinder', name: 'GRINDER X19', planet: 'drakonis', carModel: 'airBlade', color: 0x9333ea, tagline: 'Drakonis Cyber Enforcer' },
  { id: 'ragewortt', name: 'RAGEWORTT', planet: 'bogmire', carModel: 'battleTrak', color: 0x16a34a, tagline: 'Bogmire Swamp Juggernaut' },
  { id: 'roadkill', name: 'ROADKILL KELLY', planet: 'newMojave', carModel: 'dirtDevil', color: 0xea580c, tagline: 'New Mojave Wasteland King' },
  { id: 'butcher', name: 'BUTCHER ICEBONE', planet: 'nho', carModel: 'havac', color: 0x0ea5e9, tagline: 'N.H.O. Cryo Hover-Ace' },
  { id: 'jbslash', name: 'J.B. SLASH', planet: 'inferno', carModel: 'havac', color: 0xfacc15, tagline: 'Inferno Grand Champion' },
];

/** Converts a PlayableBoss into a full DriverDef for Edition 2027 Driver Select. */
export function bossToDriverDef(boss: PlayableBoss): DriverDef {
  return {
    id: boss.id,
    name: boss.name,
    planet: boss.planet,
    bonus1: '+1 TOP SPEED (BOSS)',
    bonus2: '+1 ACCEL & CORNERING',
    accentColor: `#${boss.color.toString(16).padStart(6, '0')}`,
    skills: { topSpeed: 1, accel: 1, cornering: 1, jumping: 1 },
  };
}

export interface Edition2027Config {
  edition: GameEdition;
  carCount: 4 | 6;
  teamMode: TeamMode;
  legendAi: boolean;
}

export function createDefaultEditionConfig(): Edition2027Config {
  return {
    edition: 'classic1993',
    carCount: 4,
    teamMode: 'ffa',
    legendAi: false,
  };
}

/** Returns team ID for a car index under the active team mode (0 = Blue, 1 = Red, or carIndex in FFA). */
export function getCarTeam(carIndex: number, teamMode: TeamMode): number {
  if (teamMode === 'ffa') return carIndex;
  if (teamMode === 'coop_ai') return carIndex <= 1 ? 0 : 1;
  if (teamMode === 'teams_2v2') return carIndex < 2 ? 0 : 1;
  // teams_3v3
  return carIndex < 3 ? 0 : 1;
}

/** True when two distinct cars share a team and should avoid friendly fire. */
export function areTeammates(indexA: number, indexB: number, teamMode: TeamMode): boolean {
  if (indexA === indexB) return true;
  if (teamMode === 'ffa') return false;
  return getCarTeam(indexA, teamMode) === getCarTeam(indexB, teamMode);
}
