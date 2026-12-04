import type { SimEvent, SfxId } from './types';

export const DRIVER_NAMES: readonly string[] = [
  'Snake',
  'Rip',
  'Shred',
  'Viper',
];

/**
 * Maps simulation events to the corresponding procedural SFX ID.
 */
export function mapEventToSfx(event: SimEvent): SfxId | null {
  switch (event.type) {
    case 'weapon_fire':
      return 'sfx_laser';
    case 'mine_drop':
      return 'sfx_mine_drop';
    case 'hit':
      return 'sfx_hit';
    case 'explosion':
    case 'player_destroyed':
    case 'rival_destroyed':
    case 'mine_destroyed':
    case 'wiped_out':
      return 'sfx_explosion';
    case 'pickup_money':
    case 'lapped_bonus':
      return 'sfx_pickup_money';
    case 'pickup_armor':
      return 'sfx_pickup_armor';
    case 'nitro_boost':
      return 'sfx_nitro';
    case 'jump':
      return 'sfx_jump';
    case 'finished':
      return 'sfx_finish';
    default:
      return null;
  }
}

/**
 * Maps simulation events to Larry "Supermouth" Huffman commentary phrases
 * as documented in RESEARCH.md section 7.1.
 */
export function mapEventToLarryPhrase(event: SimEvent): string | null {
  const name =
    event.driverName ??
    (event.carIndex !== undefined ? DRIVER_NAMES[event.carIndex] ?? 'Driver' : 'Snake');

  switch (event.type) {
    case 'lap_lead':
      return `${name} jams into first!`;
    case 'fades_last':
      return `${name} fades into last!`;
    case 'dominating':
      return `${name} is dominating the race!`;
    case 'time_zone':
      return `${name} is in another time zone!`;
    case 'looks_lost':
      return `${name} looks lost out there!`;
    case 'last_lap':
      return 'Last lap!';
    case 'player_destroyed':
      return `${name} gets hammered!`;
    case 'mine_destroyed':
      return `${name} should avoid mines!`;
    case 'wiped_out':
      return `${name} wiped out!`;
    case 'rival_destroyed':
      return `${name} lights him up!`;
    case 'hot_fury':
      return `${name} unleashes hot fury!`;
    case 'powers_up':
      return `${name} powers up!`;
    case 'spin_out':
      return `${name} spins out!`;
    case 'about_to_blow':
      return `${name} is about to blow!`;
    case 'wrong_way':
      return `${name} is headed the wrong way!`;
    case 'jump':
      return `${name} launches himself!`;
    case 'nitro_boost':
      return `${name} hits the warp!`;
    case 'finished':
      if (event.place === 1) return `${name} scores a first place knock-out!`;
      if (event.place === 2) return `${name} finishes second!`;
      if (event.place === 3) return `${name} takes a weak third!`;
      return 'The race is over!';
    case 'race_start':
      return (event.variant ?? 0) === 0
        ? 'The stage is set, the green flag drops!'
        : 'Let the carnage begin!';
    default:
      return null;
  }
}

/**
 * Calculates engine sound pitch frequency given current speed and max speed.
 */
export function calculateEngineFrequency(speed: number, maxSpeed: number): number {
  const ratio = Math.max(0, Math.min(1.5, speed / Math.max(1, maxSpeed)));
  // Idle at 55 Hz (A1), redline up to 260 Hz
  return 55 + ratio * 205;
}

/**
 * Calculates a 4-gear stepped RPM frequency curve for punchier arcade engine revving.
 */
export function calculateGearShiftFrequency(speed: number, maxSpeed: number): number {
  const ratio = Math.max(0, Math.min(1.2, speed / Math.max(1, maxSpeed)));
  if (ratio < 0.05) return 55;
  const gear = Math.min(3, Math.floor(ratio * 3.8));
  const gearMin = gear * 0.25;
  const inGear = Math.max(0, Math.min(1, (ratio - gearMin) / 0.28));
  return 72 + gear * 26 + inGear * 115;
}
