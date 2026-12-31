// src/data/tracks/romData.ts - Ground-truth ROM track constants, 32-pt elevation profiles & obstacle lanes
// Extracted from Rock n' Roll Racing ROM (all_tracks.json + RRR_Info.cs + Obstacle.cs)

export const ROM_CONSTANTS = {
  /** Exact ROM center-to-center block spacing in meters (8 * 4 * 6 * sqrt(2) * 0.1). */
  BLOCK_SIZE_M: 27.1529004,
  /** ROM pixel-to-meter scale. */
  PIXEL_SCALE_M: 0.1,
  /** Opposite cathetus factor for isometric height projection. */
  CATHETUS: 1.032795558988,
  /** ROM isometric camera pitch in degrees (arcsin(0.25)). */
  CAM_ANGLE_DEG: 14.47751218593,
  /** Height of 1 ROM elevation unit in meters (0.8 * CATHETUS). */
  HEIGHT_STEP_M: 0.826236447,
  /** Lateral lane offset in meters for leftOrDown / rightOrUp obstacles (Obstacle.cs). */
  OBSTACLE_LATERAL_M: 6.75,
} as const;

export interface RomHazardSpec {
  readonly frac: number;
  /** -1 = leftOrDown, 0 = center, +1 = rightOrUp */
  readonly lane: -1 | 0 | 1;
  readonly kind: 'puddle' | 'turbo';
}

export interface RomTrackMeta {
  readonly romTrack: number;
  readonly blockCount: number;
  readonly lengthM: number;
  /** 32 evenly-spaced elevation deltas (ROM height units, relative to start line). */
  readonly elev: readonly number[];
  /** Exact ROM obstacle placements along the loop. */
  readonly hazards: readonly RomHazardSpec[];
}

export const ROM_TRACK_META: Record<string, RomTrackMeta> = {
  'chem6-1': { romTrack: 1, blockCount: 28, lengthM: 760.3, elev: [0,0,0,0,0,0,2,0,0,0,0,0,0,2,3,2,0,0,0,0,0,0,2,2,2,2,2,0,2,3,0,0], hazards: [] },
  'chem6-2': { romTrack: 2, blockCount: 28, lengthM: 760.3, elev: [0,0,0,-3,0,0,-3,0,0,0,-3,0,0,0,-3,0,-3,0,-3,-2,-3,0,-3,0,0,-1,-1,-3,0,0,-3,0], hazards: [] },
  'chem6-3': { romTrack: 3, blockCount: 23, lengthM: 624.5, elev: [0,0,-2,0,-2,0,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,0,0,-2,0,0,0,-2,0], hazards: [] },
  'chem6-4': { romTrack: 4, blockCount: 28, lengthM: 760.3, elev: [0,0,1,0,0,0,-1,0,1,0,0,1,0,0,-1,0,0,-1,0,0,1,-1,1,1,0,0,0,-1,0,1,-1,1], hazards: [] },
  'drakonis-1': { romTrack: 5, blockCount: 28, lengthM: 760.3, elev: [0,0,0,-1,0,0,2,0,0,0,0,-1,0,2,3,3,1,-1,1,1,-1,1,-1,1,1,1,1,-1,1,3,0,0], hazards: [{ frac: 0.304, lane: 0, kind: 'puddle' }, { frac: 0.661, lane: -1, kind: 'puddle' }] },
  'drakonis-2': { romTrack: 6, blockCount: 30, lengthM: 814.6, elev: [0,0,-2,0,-2,0,-2,0,0,0,-2,0,-2,0,0,0,0,0,-2,0,0,-2,-2,0,1,0,-2,0,0,-2,0,-2], hazards: [{ frac: 0.65, lane: 1, kind: 'puddle' }, { frac: 0.95, lane: 0, kind: 'puddle' }] },
  'drakonis-3': { romTrack: 7, blockCount: 28, lengthM: 760.3, elev: [0,0,-3,-2,-3,0,-3,0,0,-2,-3,-3,-1,-2,-3,-2,1,-2,1,-3,-3,-3,-3,-3,-3,-1,0,-3,0,0,-3,0], hazards: [{ frac: 0.554, lane: 0, kind: 'turbo' }, { frac: 0.875, lane: 0, kind: 'puddle' }] },
  'drakonis-4': { romTrack: 8, blockCount: 27, lengthM: 733.1, elev: [0,0,0,-2,0,0,-2,0,0,-2,0,-2,0,0,-2,0,-2,0,-2,-2,-2,0,-2,2,2,-2,2,-2,0,-2,-2,0], hazards: [{ frac: 0.982, lane: 0, kind: 'puddle' }] },
  'drakonis-5': { romTrack: 9, blockCount: 28, lengthM: 760.3, elev: [0,0,-1,1,-1,-1,-1,1,1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,-1,2,-1,0,-1,-1,-1,-1,0], hazards: [{ frac: 0.339, lane: 0, kind: 'puddle' }, { frac: 0.482, lane: -1, kind: 'puddle' }, { frac: 0.589, lane: 1, kind: 'puddle' }] },
  'bogmire-1': { romTrack: 10, blockCount: 40, lengthM: 1086.1, elev: [0,-1,-2,-2,0,-2,-2,-2,-2,-1,-1,-2,-1,-2,-2,-1,-1,-1,-2,-1,-1,-1,-2,-1,-1,-1,-1,-2,1,-2,1,1], hazards: [{ frac: 0.138, lane: 0, kind: 'turbo' }, { frac: 0.163, lane: 1, kind: 'puddle' }, { frac: 0.188, lane: 0, kind: 'puddle' }, { frac: 0.212, lane: -1, kind: 'puddle' }, { frac: 0.613, lane: 1, kind: 'puddle' }, { frac: 0.787, lane: 1, kind: 'turbo' }, { frac: 0.813, lane: 1, kind: 'puddle' }, { frac: 0.963, lane: -1, kind: 'turbo' }] },
  'bogmire-2': { romTrack: 11, blockCount: 35, lengthM: 950.4, elev: [0,0,0,-2,-1,-2,-1,-1,-1,-1,-1,-2,-1,-1,-2,0,2,0,-1,-2,-1,-1,-1,-2,-1,-1,-2,-1,-1,-2,-2,0], hazards: [{ frac: 0.125, lane: 1, kind: 'puddle' }, { frac: 0.304, lane: 0, kind: 'puddle' }] },
  'bogmire-3': { romTrack: 12, blockCount: 28, lengthM: 760.3, elev: [0,0,0,0,0,0,0,0,0,0,0,1,1,0,1,1,1,1,0,0,0,1,1,1,0,0,2,0,2,0,2,2], hazards: [{ frac: 0.375, lane: -1, kind: 'puddle' }, { frac: 0.446, lane: 0, kind: 'puddle' }, { frac: 0.875, lane: 0, kind: 'puddle' }] },
  'bogmire-4': { romTrack: 13, blockCount: 32, lengthM: 868.9, elev: [0,3,0,3,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1,0], hazards: [{ frac: 0.309, lane: 0, kind: 'turbo' }] },
  'bogmire-5': { romTrack: 14, blockCount: 26, lengthM: 706, elev: [0,0,-3,0,1,-3,-2,-3,-2,-1,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,-1,-1,-3,-1,-1,-3,-1], hazards: [] },
  'bogmire-6': { romTrack: 15, blockCount: 35, lengthM: 950.4, elev: [0,0,0,0,2,1,0,0,0,0,0,0,0,0,2,0,0,0,0,1,3,0,0,0,0,1,2,2,0,0,0,0], hazards: [{ frac: 0.319, lane: 0, kind: 'puddle' }, { frac: 0.486, lane: 0, kind: 'puddle' }, { frac: 0.819, lane: -1, kind: 'turbo' }] },
  'newMojave-1': { romTrack: 16, blockCount: 40, lengthM: 1086.1, elev: [0,0,0,1,1,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], hazards: [{ frac: 0.25, lane: -1, kind: 'puddle' }] },
  'newMojave-2': { romTrack: 17, blockCount: 28, lengthM: 760.3, elev: [0,0,-2,0,2,-2,-2,-2,2,2,-2,2,0,-2,-2,-2,-1,-2,-2,-2,-2,-1,-1,-2,-2,-2,-2,-1,-2,-2,-1,-1], hazards: [{ frac: 0.589, lane: -1, kind: 'puddle' }, { frac: 0.625, lane: 0, kind: 'puddle' }, { frac: 0.661, lane: 1, kind: 'puddle' }, { frac: 0.696, lane: 0, kind: 'turbo' }] },
  'newMojave-3': { romTrack: 18, blockCount: 37, lengthM: 1004.7, elev: [0,0,-2,0,0,-2,0,-2,-2,0,-2,-2,-2,0,-2,0,-2,-2,-1,-2,-2,-2,-2,-2,-1,-1,-1,-2,-1,0,0,0], hazards: [{ frac: 0.122, lane: 1, kind: 'turbo' }, { frac: 0.338, lane: -1, kind: 'puddle' }, { frac: 0.5, lane: -1, kind: 'turbo' }, { frac: 0.689, lane: 0, kind: 'puddle' }, { frac: 0.716, lane: 1, kind: 'puddle' }, { frac: 0.743, lane: -1, kind: 'puddle' }, { frac: 0.77, lane: 0, kind: 'puddle' }, { frac: 0.878, lane: 0, kind: 'puddle' }] },
  'newMojave-4': { romTrack: 19, blockCount: 35, lengthM: 950.4, elev: [0,0,0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,4,0,2,0,0,2,1,1,0,0,0,2,0,2,0], hazards: [{ frac: 0.069, lane: -1, kind: 'turbo' }, { frac: 0.236, lane: -1, kind: 'puddle' }, { frac: 0.514, lane: 0, kind: 'puddle' }, { frac: 0.847, lane: 1, kind: 'puddle' }, { frac: 0.903, lane: 0, kind: 'puddle' }] },
  'newMojave-5': { romTrack: 20, blockCount: 34, lengthM: 923.2, elev: [0,0,-4,-1,-3,-3,-3,-3,-1,-4,-1,-4,-1,-1,-4,-1,-1,-1,-4,-1,-1,-4,-3,-4,-4,-3,-3,-4,-3,0,-4,0], hazards: [{ frac: 0.132, lane: -1, kind: 'turbo' }, { frac: 0.456, lane: 0, kind: 'puddle' }, { frac: 0.809, lane: 0, kind: 'puddle' }] },
  'newMojave-6': { romTrack: 21, blockCount: 28, lengthM: 760.3, elev: [0,0,-3,0,-3,0,-3,0,0,0,-3,0,-3,0,-3,0,0,0,-3,0,-3,0,-3,0,0,0,-3,0,-3,0,-3,0], hazards: [{ frac: 0.518, lane: 0, kind: 'puddle' }] },
  'newMojave-7': { romTrack: 22, blockCount: 37, lengthM: 1004.7, elev: [0,-1,0,1,0,0,0,-1,0,-1,1,-1,1,-1,1,-1,1,-1,-1,-1,-1,0,-1,0,-1,0,0,-1,-1,0,-1,0], hazards: [{ frac: 0.382, lane: 0, kind: 'puddle' }, { frac: 0.671, lane: 1, kind: 'puddle' }] },
  'nho-1': { romTrack: 23, blockCount: 28, lengthM: 760.3, elev: [0,0,-3,-3,0,-3,0,-3,0,-3,0,0,0,-3,0,0,0,0,-3,-3,0,-3,0,0,-3,-3,0,0,0,-3,0,0], hazards: [{ frac: 0.304, lane: -1, kind: 'puddle' }, { frac: 0.839, lane: -1, kind: 'puddle' }, { frac: 0.946, lane: 0, kind: 'turbo' }, { frac: 0.982, lane: 0, kind: 'puddle' }] },
  'nho-2': { romTrack: 24, blockCount: 40, lengthM: 1086.1, elev: [0,0,0,0,0,0,0,0,0,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0], hazards: [] },
  'nho-3': { romTrack: 25, blockCount: 34, lengthM: 923.2, elev: [0,0,2,0,2,0,0,0,0,0,0,2,0,2,0,2,2,3,3,3,0,3,1,0,0,3,3,0,3,0,2,0], hazards: [{ frac: 0.662, lane: 1, kind: 'puddle' }, { frac: 0.721, lane: 0, kind: 'puddle' }, { frac: 0.809, lane: -1, kind: 'puddle' }] },
  'nho-4': { romTrack: 26, blockCount: 32, lengthM: 868.9, elev: [0,0,0,0,0,4,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0], hazards: [{ frac: 0.078, lane: 0, kind: 'puddle' }, { frac: 0.109, lane: -1, kind: 'puddle' }, { frac: 0.141, lane: 1, kind: 'puddle' }, { frac: 0.797, lane: 1, kind: 'puddle' }] },
  'nho-5': { romTrack: 27, blockCount: 35, lengthM: 950.4, elev: [0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,0,0,2,2,0,0,0,0,0,0,0,0,0,0,1,1], hazards: [{ frac: 0.129, lane: 0, kind: 'turbo' }, { frac: 0.329, lane: 0, kind: 'puddle' }, { frac: 0.5, lane: 0, kind: 'puddle' }, { frac: 0.529, lane: 0, kind: 'turbo' }, { frac: 0.614, lane: 0, kind: 'puddle' }] },
  'nho-6': { romTrack: 28, blockCount: 36, lengthM: 977.5, elev: [0,0,0,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,2,0,0,0,0,0,0,0,0,0,0,0], hazards: [{ frac: 0.068, lane: 0, kind: 'turbo' }, { frac: 0.149, lane: 0, kind: 'puddle' }, { frac: 0.176, lane: 1, kind: 'puddle' }, { frac: 0.554, lane: 1, kind: 'puddle' }, { frac: 0.959, lane: 0, kind: 'puddle' }] },
  'nho-7': { romTrack: 29, blockCount: 33, lengthM: 896, elev: [0,-2,-2,-2,-2,2,-2,-2,-1,-2,-1,0,-2,-2,0,-2,0,0,-2,-2,-2,-2,-1,-1,-2,-2,-2,-2,0,-2,0,0], hazards: [{ frac: 0.197, lane: 1, kind: 'turbo' }, { frac: 0.318, lane: 0, kind: 'puddle' }] },
  'inferno-1': { romTrack: 30, blockCount: 41, lengthM: 1113.3, elev: [0,-2,0,-2,-2,-1,0,-2,0,-2,-2,-2,0,-2,0,0,0,1,0,0,-2,-2,0,-2,0,-2,0,0,0,1,-2,0], hazards: [{ frac: 0.105, lane: -1, kind: 'turbo' }, { frac: 0.36, lane: 1, kind: 'turbo' }, { frac: 0.733, lane: 1, kind: 'puddle' }] },
  'inferno-2': { romTrack: 31, blockCount: 27, lengthM: 733.1, elev: [0,0,-2,0,2,-2,2,-2,-2,2,-2,1,-2,1,-2,-2,0,-2,-2,-2,-2,-2,-2,-2,-2,-2,-2,-1,-2,-2,-1,-1], hazards: [{ frac: 0.463, lane: -1, kind: 'puddle' }, { frac: 0.722, lane: -1, kind: 'turbo' }, { frac: 0.796, lane: 0, kind: 'puddle' }, { frac: 0.981, lane: 1, kind: 'turbo' }] },
  'inferno-3': { romTrack: 32, blockCount: 36, lengthM: 977.5, elev: [0,0,-3,-3,-3,-3,-3,-1,-3,1,-3,1,0,-3,-3,-2,-3,0,0,-1,-1,-3,-3,-3,0,-3,0,-2,-3,0,0,-3], hazards: [{ frac: 0.122, lane: 0, kind: 'puddle' }, { frac: 0.554, lane: 1, kind: 'puddle' }, { frac: 0.689, lane: 1, kind: 'turbo' }, { frac: 0.797, lane: 1, kind: 'turbo' }, { frac: 0.905, lane: 0, kind: 'puddle' }, { frac: 0.932, lane: -1, kind: 'turbo' }] },
  'inferno-4': { romTrack: 33, blockCount: 37, lengthM: 1004.7, elev: [0,0,-4,-3,-3,-3,-4,-3,-4,-3,-4,-3,-4,-4,-4,-3,-3,-3,-3,-2,-3,-3,-3,-3,-3,-3,-3,-3,-3,-3,0,-4], hazards: [{ frac: 0.422, lane: 0, kind: 'turbo' }, { frac: 0.672, lane: -1, kind: 'puddle' }, { frac: 0.703, lane: 1, kind: 'puddle' }, { frac: 0.734, lane: 0, kind: 'puddle' }, { frac: 0.797, lane: -1, kind: 'turbo' }, { frac: 0.922, lane: 0, kind: 'turbo' }] },
  'inferno-5': { romTrack: 34, blockCount: 28, lengthM: 760.3, elev: [0,0,0,-3,0,0,-3,1,0,1,-3,0,-2,-2,-3,-3,-3,-3,-3,-2,-3,0,-3,0,0,-1,-1,-3,0,0,-3,0], hazards: [{ frac: 0.125, lane: 0, kind: 'puddle' }, { frac: 0.161, lane: -1, kind: 'puddle' }, { frac: 0.411, lane: -1, kind: 'turbo' }, { frac: 0.518, lane: -1, kind: 'turbo' }, { frac: 0.554, lane: 0, kind: 'turbo' }, { frac: 0.732, lane: 0, kind: 'puddle' }, { frac: 0.839, lane: 0, kind: 'puddle' }, { frac: 0.911, lane: 1, kind: 'turbo' }] },
  'inferno-6': { romTrack: 35, blockCount: 37, lengthM: 1004.7, elev: [0,0,1,-2,-2,0,-3,0,0,0,0,0,-3,-3,-1,-2,-1,-3,-1,-3,-2,-1,0,-3,0,0,0,1,1,0,-3,0], hazards: [{ frac: 0.149, lane: -1, kind: 'puddle' }, { frac: 0.257, lane: -1, kind: 'puddle' }, { frac: 0.338, lane: 0, kind: 'puddle' }, { frac: 0.446, lane: 0, kind: 'turbo' }, { frac: 0.689, lane: 0, kind: 'turbo' }, { frac: 0.851, lane: 0, kind: 'puddle' }] },
  'inferno-7': { romTrack: 36, blockCount: 35, lengthM: 950.4, elev: [0,0,0,0,2,4,2,1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2,0,0,0,2,0,0,0,0,0], hazards: [{ frac: 0.097, lane: 1, kind: 'puddle' }, { frac: 0.236, lane: 1, kind: 'turbo' }, { frac: 0.514, lane: -1, kind: 'puddle' }, { frac: 0.542, lane: 0, kind: 'puddle' }, { frac: 0.653, lane: -1, kind: 'puddle' }, { frac: 0.931, lane: 0, kind: 'puddle' }, { frac: 0.986, lane: 1, kind: 'turbo' }] },
};
