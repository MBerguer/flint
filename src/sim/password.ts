import type { ChampionshipState, UpgradesState } from './championship';
import { DRIVERS, CAR_CATALOG } from './championship';
import type { CarModelType } from '../render/carMesh';

const CHARSET = '0123456789BCDFGHJKLMNPQRSTVWXYZ'; // 32 chars (5 bits each)

const PLANETS = ['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno'] as const;
const DIFFICULTIES = ['rookie', 'veteran', 'warrior'] as const;
const CAR_MODELS: CarModelType[] = ['dirtDevil', 'marauder', 'airBlade', 'battleTrak', 'havac'];

/**
 * Encodes championship state into an authentic 12-character password.
 * Format: 12 chars separated by hyphens (e.g. "ABCD-EFGH-JKLM").
 */
export function encodePassword(state: ChampionshipState): string {
  const driverIdx = Math.max(0, DRIVERS.findIndex((d) => d.id === state.driver.id)) & 0x7; // 3 bits
  const diffIdx = Math.max(0, DIFFICULTIES.indexOf(state.difficulty)) & 0x3; // 2 bits
  const planetIdx = Math.max(0, PLANETS.indexOf(state.planet)) & 0x7; // 3 bits
  const divBit = state.division === 'A' ? 1 : 0; // 1 bit
  const carIdx = Math.max(0, CAR_MODELS.indexOf(state.carModel)) & 0x7; // 3 bits

  const u = state.upgrades;
  const uArmor = Math.min(7, Math.max(1, u.armor)) & 0x7;
  const uEngine = Math.min(7, Math.max(1, u.engine)) & 0x7;
  const uTires = Math.min(7, Math.max(1, u.tires)) & 0x7;
  const uFwd = Math.min(7, Math.max(1, u.forward)) & 0x7;
  const uDrop = Math.min(7, Math.max(1, u.drop)) & 0x7;
  const uBoost = Math.min(7, Math.max(1, u.boost)) & 0x7;

  // Money in thousands, capped at 999
  const moneyK = Math.min(999, Math.floor(state.money / 1000)) & 0x3ff; // 10 bits

  // Pack into BigInt (40 bits total payload)
  let bits = 0n;
  bits |= BigInt(driverIdx); // 3
  bits = (bits << 2n) | BigInt(diffIdx); // 2
  bits = (bits << 3n) | BigInt(planetIdx); // 3
  bits = (bits << 1n) | BigInt(divBit); // 1
  bits = (bits << 3n) | BigInt(carIdx); // 3
  bits = (bits << 3n) | BigInt(uArmor); // 3
  bits = (bits << 3n) | BigInt(uEngine); // 3
  bits = (bits << 3n) | BigInt(uTires); // 3
  bits = (bits << 3n) | BigInt(uFwd); // 3
  bits = (bits << 3n) | BigInt(uDrop); // 3
  bits = (bits << 3n) | BigInt(uBoost); // 3
  bits = (bits << 10n) | BigInt(moneyK); // 10

  // 12 chars * 5 bits = 60 bits total -> 20 bits checksum
  // Simple deterministic checksum
  let checksum = 0x5a5a;
  let temp = bits;
  for (let i = 0; i < 8; i++) {
    checksum = ((checksum << 3) ^ Number(temp & 0x1fn)) & 0xfffff;
    temp >>= 5n;
  }

  const fullBits = (bits << 20n) | BigInt(checksum & 0xfffff);

  let result = '';
  let shift = fullBits;
  for (let i = 0; i < 12; i++) {
    const charIdx = Number(shift & 0x1fn);
    result = CHARSET[charIdx] + result;
    shift >>= 5n;
  }

  return `${result.slice(0, 4)}-${result.slice(4, 8)}-${result.slice(8, 12)}`;
}

/**
 * Decodes a 12-character password back into partial championship state.
 * Returns null if invalid format, unrecognized characters or checksum failure.
 */
export function decodePassword(code: string): Partial<ChampionshipState> | null {
  const clean = code.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
  if (clean.length !== 12) return null;

  let fullBits = 0n;
  for (let i = 0; i < 12; i++) {
    const char = clean[i]!;
    const idx = CHARSET.indexOf(char);
    if (idx === -1) return null;
    fullBits = (fullBits << 5n) | BigInt(idx);
  }

  const checksum = Number(fullBits & 0xfffffn);
  const bits = fullBits >> 20n;

  // Validate checksum
  let expectedChecksum = 0x5a5a;
  let temp = bits;
  for (let i = 0; i < 8; i++) {
    expectedChecksum = ((expectedChecksum << 3) ^ Number(temp & 0x1fn)) & 0xfffff;
    temp >>= 5n;
  }
  if (checksum !== expectedChecksum) return null;

  // Unpack fields in reverse order
  let b = bits;
  const moneyK = Number(b & 0x3ffn); b >>= 10n;
  const uBoost = Number(b & 0x7n); b >>= 3n;
  const uDrop = Number(b & 0x7n); b >>= 3n;
  const uFwd = Number(b & 0x7n); b >>= 3n;
  const uTires = Number(b & 0x7n); b >>= 3n;
  const uEngine = Number(b & 0x7n); b >>= 3n;
  const uArmor = Number(b & 0x7n); b >>= 3n;
  const carIdx = Number(b & 0x7n); b >>= 3n;
  const divBit = Number(b & 0x1n); b >>= 1n;
  const planetIdx = Number(b & 0x7n); b >>= 3n;
  const diffIdx = Number(b & 0x3n); b >>= 2n;
  const driverIdx = Number(b & 0x7n);

  const driver = DRIVERS[driverIdx] ?? DRIVERS[0]!;
  const difficulty = DIFFICULTIES[diffIdx] ?? 'rookie';
  const planet = PLANETS[planetIdx] ?? 'chem6';
  const division = divBit === 1 ? 'A' : 'B';
  const carModel = CAR_MODELS[carIdx] ?? 'dirtDevil';

  const upgrades: UpgradesState = {
    armor: Math.max(1, uArmor),
    engine: Math.max(1, uEngine),
    tires: Math.max(1, uTires),
    forward: Math.max(1, uFwd),
    drop: Math.max(1, uDrop),
    boost: Math.max(1, uBoost),
  };

  return {
    driver,
    difficulty,
    planet,
    division,
    carModel,
    money: moneyK * 1000,
    upgrades,
    score: 0,
    raceNumber: 1,
  };
}
