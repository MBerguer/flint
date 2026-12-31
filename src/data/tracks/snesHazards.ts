// src/data/tracks/snesHazards.ts - 1:1 SNES 1993 per-track surface hazards transcribed from all 36 VGMaps (zero auto-injection)

import { PLATEAU_BASE } from '../tuning';
import { ROM_CONSTANTS, ROM_TRACK_META } from './romData';
import {
  createLavaPool,
  createOilPuddle,
  createReverseTurboArrow,
  createSlimePuddle,
  createSnowBank,
  createTurboArrow,
  createWarpPad,
  createWaterPuddle,
  type SurfaceHazard,
} from '../../sim/hazards';
import type { TrackGeometry } from '../../sim/track';

export interface SnesHazardSpec {
  /** Normalized arc progress along track loop [0..1) from the start line */
  frac: number;
  /** Lateral offset in world units (+left, -right, default 0) */
  lat?: number;
  kind: SurfaceHazard['kind'];
  /** Optional warp destination progress [0..1) */
  targetFrac?: number;
}

/**
 * Exact surface hazards present on each of the 36 SNES Rock n' Roll Racing (1993) tracks.
 * Every entry corresponds directly to the official 3104x952 VGMaps reference for that track.
 */
export const SNES_TRACK_HAZARDS: Record<string, readonly SnesHazardSpec[]> = {
  // === CHEM VI (4 tracks) — Tutorial planet: clean industrial tracks, zero puddles ===
  'chem6-1': [],
  'chem6-2': [],
  'chem6-3': [],
  'chem6-4': [],

  // === DRAKONIS (5 tracks) — Green alien slime puddles + Drakonis R3 red turbo arrow ===
  'drakonis-1': [
    { frac: 0.34, lat: 0.5, kind: 'slime' },
    { frac: 0.76, lat: -0.5, kind: 'slime' },
  ],
  'drakonis-2': [
    { frac: 0.14, lat: 0.2, kind: 'slime' },
    { frac: 0.64, lat: 0.0, kind: 'slime' },
  ],
  'drakonis-3': [
    { frac: 0.11, lat: 0.0, kind: 'slime' },
    { frac: 0.48, lat: 0.0, kind: 'turbo' },
  ],
  'drakonis-4': [
    { frac: 0.08, lat: 0.0, kind: 'slime' },
  ],
  'drakonis-5': [
    { frac: 0.24, lat: -0.5, kind: 'slime' },
    { frac: 0.30, lat: 0.3, kind: 'slime' },
    { frac: 0.43, lat: -0.3, kind: 'slime' },
  ],

  // === BOGMIRE (6 tracks) — Blue swamp water puddles + exact red turbo arrows ===
  'bogmire-1': [
    { frac: 0.05, lat: 0.0, kind: 'turbo' },
    { frac: 0.20, lat: 0.3, kind: 'water' },
    { frac: 0.24, lat: -0.3, kind: 'turbo' },
    { frac: 0.38, lat: 0.0, kind: 'water' },
    { frac: 0.78, lat: -0.2, kind: 'water' },
    { frac: 0.82, lat: 0.2, kind: 'water' },
    { frac: 0.86, lat: -0.2, kind: 'water' },
    { frac: 0.90, lat: 0.0, kind: 'turbo' },
  ],
  'bogmire-2': [
    { frac: 0.06, lat: 0.3, kind: 'water' },
    { frac: 0.69, lat: -0.3, kind: 'water' },
  ],
  'bogmire-3': [
    { frac: 0.16, lat: 0.0, kind: 'water' },
    { frac: 0.64, lat: -0.4, kind: 'water' },
    { frac: 0.74, lat: 0.4, kind: 'water' },
  ],
  'bogmire-4': [
    { frac: 0.68, lat: 0.0, kind: 'turbo' },
  ],
  'bogmire-5': [],
  'bogmire-6': [
    { frac: 0.18, lat: 0.2, kind: 'water' },
    { frac: 0.54, lat: 0.0, kind: 'turbo' },
    { frac: 0.66, lat: 0.0, kind: 'water' },
  ],

  // === NEW MOJAVE (7 tracks) — Black desert oil slicks + exact red turbo arrows ===
  'newMojave-1': [
    { frac: 0.87, lat: 0.3, kind: 'oil' },
  ],
  'newMojave-2': [
    { frac: 0.30, lat: 0.0, kind: 'turbo' },
    { frac: 0.35, lat: 0.2, kind: 'oil' },
    { frac: 0.38, lat: -0.2, kind: 'oil' },
    { frac: 0.41, lat: 0.2, kind: 'oil' },
  ],
  'newMojave-3': [
    { frac: 0.11, lat: 0.0, kind: 'oil' },
    { frac: 0.25, lat: -0.2, kind: 'oil' },
    { frac: 0.28, lat: 0.2, kind: 'oil' },
    { frac: 0.31, lat: -0.2, kind: 'oil' },
    { frac: 0.33, lat: 0.2, kind: 'oil' },
    { frac: 0.46, lat: 0.0, kind: 'turbo' },
    { frac: 0.65, lat: 0.2, kind: 'oil' },
    { frac: 0.90, lat: 0.0, kind: 'turbo' },
  ],
  'newMojave-4': [
    { frac: 0.04, lat: 0.0, kind: 'turbo' },
    { frac: 0.14, lat: -0.2, kind: 'oil' },
    { frac: 0.36, lat: 0.0, kind: 'oil' },
    { frac: 0.49, lat: 0.0, kind: 'oil' },
    { frac: 0.61, lat: 0.2, kind: 'oil' },
  ],
  'newMojave-5': [
    { frac: 0.42, lat: 0.0, kind: 'oil' },
    { frac: 0.57, lat: 0.0, kind: 'oil' },
    { frac: 0.92, lat: 0.0, kind: 'turbo' },
  ],
  'newMojave-6': [
    { frac: 0.51, lat: 0.0, kind: 'oil' },
  ],
  'newMojave-7': [
    { frac: 0.34, lat: 0.0, kind: 'oil' },
    { frac: 0.71, lat: 0.0, kind: 'oil' },
  ],

  // === N.H.O. (7 tracks) — White snowdrifts + exact red turbo arrows (zero fake warps) ===
  'nho-1': [
    { frac: 0.04, lat: 0.2, kind: 'snow' },
    { frac: 0.13, lat: -0.2, kind: 'turbo' },
    { frac: 0.20, lat: 0.2, kind: 'snow' },
    { frac: 0.68, lat: 0.0, kind: 'snow' },
  ],
  'nho-2': [],
  'nho-3': [
    { frac: 0.20, lat: -0.2, kind: 'snow' },
    { frac: 0.26, lat: 0.2, kind: 'snow' },
    { frac: 0.31, lat: -0.2, kind: 'snow' },
  ],
  'nho-4': [
    { frac: 0.34, lat: 0.0, kind: 'snow' },
    { frac: 0.85, lat: -0.2, kind: 'snow' },
    { frac: 0.91, lat: 0.2, kind: 'snow' },
  ],
  'nho-5': [
    { frac: 0.40, lat: 0.0, kind: 'snow' },
    { frac: 0.49, lat: 0.0, kind: 'turbo' },
    { frac: 0.64, lat: 0.0, kind: 'snow' },
    { frac: 0.79, lat: 0.0, kind: 'turbo' },
  ],
  'nho-6': [
    { frac: 0.07, lat: 0.0, kind: 'snow' },
    { frac: 0.30, lat: 0.0, kind: 'snow' },
    { frac: 0.86, lat: -0.2, kind: 'snow' },
    { frac: 0.91, lat: 0.2, kind: 'snow' },
  ],
  'nho-7': [
    { frac: 0.13, lat: 0.0, kind: 'turbo' },
    { frac: 0.42, lat: 0.0, kind: 'snow' },
  ],

  // === INFERNO (7 tracks) — Molten lava pools + exact red turbo arrows (zero fake warps) ===
  'inferno-1': [
    { frac: 0.14, lat: 0.0, kind: 'lava' },
    { frac: 0.54, lat: 0.0, kind: 'turbo' },
    { frac: 0.85, lat: 0.0, kind: 'turbo' },
  ],
  'inferno-2': [
    { frac: 0.04, lat: 0.0, kind: 'turbo' },
    { frac: 0.18, lat: 0.0, kind: 'lava' },
    { frac: 0.28, lat: 0.0, kind: 'turbo' },
    { frac: 0.51, lat: 0.0, kind: 'lava' },
  ],
  'inferno-3': [
    { frac: 0.05, lat: 0.0, kind: 'turbo' },
    { frac: 0.08, lat: 0.0, kind: 'lava' },
    { frac: 0.27, lat: 0.0, kind: 'turbo' },
    { frac: 0.31, lat: 0.0, kind: 'turbo' },
    { frac: 0.62, lat: 0.0, kind: 'lava' },
    { frac: 0.89, lat: 0.0, kind: 'lava' },
  ],
  'inferno-4': [
    { frac: 0.07, lat: 0.0, kind: 'turbo' },
    { frac: 0.16, lat: 0.0, kind: 'turbo' },
    { frac: 0.26, lat: -0.2, kind: 'lava' },
    { frac: 0.30, lat: 0.2, kind: 'lava' },
    { frac: 0.34, lat: -0.2, kind: 'lava' },
    { frac: 0.48, lat: 0.0, kind: 'turbo' },
  ],
  'inferno-5': [
    { frac: 0.15, lat: 0.0, kind: 'lava' },
    { frac: 0.25, lat: 0.0, kind: 'lava' },
    { frac: 0.47, lat: 0.0, kind: 'turbo' },
    { frac: 0.52, lat: 0.0, kind: 'turbo' },
    { frac: 0.61, lat: 0.0, kind: 'turbo' },
    { frac: 0.85, lat: 0.0, kind: 'lava' },
    { frac: 0.89, lat: 0.0, kind: 'lava' },
  ],
  'inferno-6': [
    { frac: 0.11, lat: 0.0, kind: 'lava' },
    { frac: 0.21, lat: 0.0, kind: 'lava' },
    { frac: 0.29, lat: 0.0, kind: 'lava' },
    { frac: 0.40, lat: 0.0, kind: 'turbo' },
    { frac: 0.64, lat: 0.0, kind: 'turbo' },
    { frac: 0.84, lat: 0.0, kind: 'lava' },
  ],
  'inferno-7': [
    { frac: 0.03, lat: 0.0, kind: 'turbo' },
    { frac: 0.08, lat: 0.0, kind: 'lava' },
    { frac: 0.29, lat: 0.0, kind: 'lava' },
    { frac: 0.37, lat: 0.0, kind: 'lava' },
    { frac: 0.41, lat: 0.0, kind: 'lava' },
    { frac: 0.80, lat: 0.0, kind: 'turbo' },
  ],
};

/** Tracks that were originally authored in SE/SW and flipped 180° in hills.ts to match SNES NW/NE direction. */
const FLIPPED_TO_SNES_DIR = new Set([
  'chem6-2', 'chem6-3', 'chem6-4',
  'drakonis-1', 'drakonis-3', 'drakonis-4', 'drakonis-5',
  'bogmire-1', 'bogmire-3', 'bogmire-5', 'bogmire-6',
  'newMojave-1', 'newMojave-2', 'newMojave-3', 'newMojave-4', 'newMojave-5', 'newMojave-6', 'newMojave-7',
  'nho-1', 'nho-2', 'nho-3', 'nho-4', 'nho-5', 'nho-6',
  'inferno-1', 'inferno-2', 'inferno-3', 'inferno-4', 'inferno-5', 'inferno-7',
]);

const PLANET_PUDDLE_KIND: Record<string, SurfaceHazard['kind'] | null> = {
  chem6: null,
  drakonis: 'slime',
  bogmire: 'water',
  newMojave: 'oil',
  nho: 'snow',
  inferno: 'lava',
};

/** Lateral lane scale derived from Obstacle.cs (6.75m / 27.1529m = 0.2486 of block width, kept inside curbs). */
const ROM_LANE_RATIO = (ROM_CONSTANTS.OBSTACLE_LATERAL_M / ROM_CONSTANTS.BLOCK_SIZE_M) * 0.65;

/** Builds the exact ROM/SNES surface hazards for a track, snapped cleanly onto real road elevation & heading. */
export function buildSnesHazardsForTrack(track: TrackGeometry): SurfaceHazard[] {
  if (track.samples.length === 0) return [];
  const romMeta = ROM_TRACK_META[track.def.id];
  const planetKey = track.def.id.split('-')[0] ?? '';
  const puddleKind = PLANET_PUDDLE_KIND[planetKey] ?? 'oil';

  // Prefer exact ROM obstacle placements (fixes 5 missing hazards + authentic 3-lane offsets from Obstacle.cs)
  const specs: SnesHazardSpec[] = romMeta
    ? romMeta.hazards
        .map((h): SnesHazardSpec | null => {
          const kind = h.kind === 'turbo' ? 'turbo' : puddleKind;
          if (!kind) return null;
          return { frac: h.frac, lat: h.lane * 14.4 * ROM_LANE_RATIO, kind };
        })
        .filter((x): x is SnesHazardSpec => x !== null)
    : [...(SNES_TRACK_HAZARDS[track.def.id] ?? [])];

  if (specs.length === 0) return [];

  const n = track.samples.length;
  const flipped = !romMeta && FLIPPED_TO_SNES_DIR.has(track.def.id);
  const list: SurfaceHazard[] = [];
  let nextId = 1;

  for (const spec of specs) {
    const f = flipped ? (1 - spec.frac + 1) % 1 : spec.frac;
    const idx = ((Math.floor(f * n) % n) + n) % n;
    const smp = track.samples[idx];
    if (!smp || smp.gap || smp.cliffVoid) continue;
    // Never drop lava/oil/slime hazards right on top of a jump/gap landing lip or X-crossing cliff/plaza
    if (spec.kind !== 'turbo' && spec.kind !== 'warp') {
      let nearJumpOrCross = false;
      for (let d = -24; d <= 24; d++) {
        const sNear = track.samples[(idx + d + n) % n];
        if (sNear && (sNear.gap || sNear.rampLip || sNear.cliffDrop || sNear.cliffVoid)) {
          nearJumpOrCross = true;
          break;
        }
      }
      if (nearJumpOrCross) continue;
    }
    const nx = -Math.sin(smp.heading);
    const ny = Math.cos(smp.heading);
    const lat = (spec.lat ?? 0) * (flipped ? -1 : 1);
    const pos = { x: smp.pos.x + nx * lat, y: smp.pos.y + ny * lat };
    const z = PLATEAU_BASE + smp.z;

    if (spec.kind === 'slime') list.push(createSlimePuddle(nextId++, pos, z));
    else if (spec.kind === 'water') list.push(createWaterPuddle(nextId++, pos, z));
    else if (spec.kind === 'oil') list.push(createOilPuddle(nextId++, pos, z));
    else if (spec.kind === 'snow') list.push(createSnowBank(nextId++, pos, z));
    else if (spec.kind === 'lava') list.push(createLavaPool(nextId++, pos, z));
    else if (spec.kind === 'turbo') list.push(createTurboArrow(nextId++, pos, z, smp.heading));
    else if (spec.kind === 'reverse_turbo') list.push(createReverseTurboArrow(nextId++, pos, z, smp.heading));
    else if (spec.kind === 'warp' && spec.targetFrac !== undefined) {
      const tIdx = ((Math.floor(spec.targetFrac * n) % n) + n) % n;
      const tSmp = track.samples[tIdx];
      if (tSmp && !tSmp.gap) {
        const tPos = { x: tSmp.pos.x, y: tSmp.pos.y };
        const tZ = PLATEAU_BASE + tSmp.z;
        list.push(createWarpPad(nextId++, pos, z, tPos, tZ, tSmp.heading));
        list.push(createWarpPad(nextId++, tPos, tZ));
      }
    }
  }

  return list;
}
