import type * as THREE from 'three';

/**
 * Visual styling configuration for the raised modular track kit per planet (RESEARCH.md 2.3 to 2.8).
 */
export interface TrackKitStyle {
  road: THREE.ColorRepresentation;
  /** Grid line colour painted on the road, one line every `gridSpacing` world units */
  gridLine: THREE.ColorRepresentation;
  gridSpacing: number;
  curb: THREE.ColorRepresentation;
  stud: THREE.ColorRepresentation;
  spike: THREE.ColorRepresentation;
  wall: THREE.ColorRepresentation;
  column: THREE.ColorRepresentation;
  columnLight: THREE.ColorRepresentation;
  pillar: THREE.ColorRepresentation;
}

export const CHEM6_KIT: TrackKitStyle = {
  road: 0x0b0607,
  gridLine: 0x7a0d12,
  gridSpacing: 3,
  curb: 0x8c8f96,
  stud: 0xd90015,
  spike: 0xe6e6ea,
  wall: 0x1a1a1f,
  column: 0xb9bcc4,
  columnLight: 0xd90015,
  pillar: 0x8a6a1c,
};

export const DRAKONIS_KIT: TrackKitStyle = {
  road: 0x241838,
  gridLine: 0x8b2fc9,
  gridSpacing: 3,
  curb: 0x4c2268,
  stud: 0xc084fc,
  spike: 0x818cf8,
  wall: 0x1f2438,
  column: 0x3b4259,
  columnLight: 0x06b6d4,
  pillar: 0x2e1065,
};

export const BOGMIRE_KIT: TrackKitStyle = {
  road: 0x3d271d,
  gridLine: 0x6b4935,
  gridSpacing: 2.5,
  curb: 0x443f38,
  stud: 0xd97706,
  spike: 0x71717a,
  wall: 0x271912,
  column: 0x4a3324,
  columnLight: 0xf59e0b,
  pillar: 0x1c120c,
};

export const NEW_MOJAVE_KIT: TrackKitStyle = {
  road: 0x1c2b1e,
  gridLine: 0x365314,
  gridSpacing: 3,
  curb: 0x52525b,
  stud: 0xeab308,
  spike: 0xa1a1aa,
  wall: 0x142318,
  column: 0x27382b,
  columnLight: 0xf59e0b,
  pillar: 0x1f2e21,
};

export const NHO_KIT: TrackKitStyle = {
  road: 0x1d4ed8,
  gridLine: 0x67e8f9,
  gridSpacing: 2.5,
  curb: 0x93c5fd,
  stud: 0x06b6d4,
  spike: 0xcffafe,
  wall: 0x0f172a,
  column: 0x1e293b,
  columnLight: 0x38bdf8,
  pillar: 0x090d16,
};

export const INFERNO_KIT: TrackKitStyle = {
  road: 0x18181b,
  gridLine: 0xef4444,
  gridSpacing: 3,
  curb: 0x27272a,
  stud: 0xf97316,
  spike: 0x450a0a,
  wall: 0x09090b,
  column: 0x1c1917,
  columnLight: 0xff4500,
  pillar: 0x0c0a09,
};

export function getTrackKitStyle(planet: string): TrackKitStyle {
  switch (planet) {
    case 'drakonis':
      return DRAKONIS_KIT;
    case 'bogmire':
      return BOGMIRE_KIT;
    case 'mojave':
    case 'newMojave':
      return NEW_MOJAVE_KIT;
    case 'nho':
      return NHO_KIT;
    case 'inferno':
      return INFERNO_KIT;
    default:
      return CHEM6_KIT;
  }
}
