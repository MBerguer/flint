// src/data/tracks/snesElevations.ts - 1:1 SNES 1993 per-track elevation profiles (baches/dips, lomaditas/hills, waves, terraces)

export type SnesElevationFeature =
  /** Bache / pozo: drops DOWN (-depth) into a recessed basin and climbs back UP (+depth) */
  | { kind: 'dip'; pieceIdx: number; depth?: number; flatLen?: number }
  /** Lomadita / mound: climbs UP (+height) and drops back DOWN (-height) */
  | { kind: 'hill'; pieceIdx: number; height?: number; flatLen?: number }
  /** Multiple consecutive lomaditas / rolling whoops */
  | { kind: 'wave'; pieceIdx: number; count: 2 | 3; height?: number }
  /** Multi-level terrace: climbs (+height) on upPieceIdx, stays elevated across turns, descends (-height) on downPieceIdx */
  | { kind: 'terrace'; upPieceIdx: number; downPieceIdx: number; height?: number };

/**
 * Exact per-track elevation features transcribed from the 36 SNES 3104x952 VGMaps.
 * Tracks whose elevations are already fully authored in their base track file
 * (e.g. chem6-1, chem6-3, drakonis-4, bogmire-4, bogmire-5, nho-2, inferno-3)
 * or genuinely flat SNES tracks (newMojave-6, nho-1) intentionally have empty arrays.
 */
export const SNES_TRACK_ELEVATIONS: Record<string, readonly SnesElevationFeature[]> = {
  // === CHEM VI ===
  'chem6-1': [], // Authored in chem6-1.ts (heights: { '0,4': 1, '3,0': 1 })
  'chem6-2': [
    { kind: 'dip', pieceIdx: 2, depth: 0.18, flatLen: 0.8 }, // Bache along bottom-left straight
    { kind: 'wave', pieceIdx: 4, count: 2, height: 0.18 }, // Double lomadita on bottom-right straight
  ],
  'chem6-3': [], // Figure-8: flat outside authored overpass (pieces 10-12)
  'chem6-4': [
    { kind: 'dip', pieceIdx: 4, depth: 0.18, flatLen: 0.6 }, // Bache on middle S-bend straight
    { kind: 'dip', pieceIdx: 10, depth: 0.18, flatLen: 1.0 }, // Recessed basin on top-left straight
  ],

  // === DRAKONIS ===
  'drakonis-1': [
    { kind: 'terrace', upPieceIdx: 2, downPieceIdx: 0, height: 0.18 }, // Recessed bottom terrace (down after start, up before right alcove)
    { kind: 'hill', pieceIdx: 10, height: 0.20, flatLen: 0.6 }, // Raised section on top-left straight
  ],
  'drakonis-2': [
    { kind: 'hill', pieceIdx: 6, height: 0.18, flatLen: 0.5 }, // Lomadita on top-right straight
    { kind: 'dip', pieceIdx: 12, depth: 0.16, flatLen: 0.4 }, // Bache on bottom-left straight
  ],
  'drakonis-3': [
    { kind: 'terrace', upPieceIdx: 6, downPieceIdx: 4, height: 0.18 }, // Low bottom corner basin (down on piece 4, up on piece 6 before turbo)
    { kind: 'hill', pieceIdx: 8, height: 0.20, flatLen: 0.5 }, // Lomadita on top-right straight
  ],
  'drakonis-4': [], // Authored overpass (pieces 6-8), flat outside overpass
  'drakonis-5': [
    { kind: 'dip', pieceIdx: 2, depth: 0.18, flatLen: 0.6 }, // Bache on bottom-left bend
    { kind: 'terrace', upPieceIdx: 8, downPieceIdx: 6, height: 0.18 }, // Elevated top chicane terrace
  ],

  // === BOGMIRE ===
  'bogmire-1': [
    { kind: 'dip', pieceIdx: 2, depth: 0.18, flatLen: 0.8 }, // Bache along bottom-right straight
    { kind: 'dip', pieceIdx: 17, depth: 0.18, flatLen: 1.4 }, // 3-puddle sunken basin on top-left straight
  ],
  'bogmire-2': [
    { kind: 'terrace', upPieceIdx: 9, downPieceIdx: 6, height: 0.18 }, // Sunken bottom basin
    { kind: 'wave', pieceIdx: 15, count: 2, height: 0.20 }, // Iconic double-wave lomaditas on top-right straight
  ],
  'bogmire-3': [
    { kind: 'terrace', upPieceIdx: 10, downPieceIdx: 6, height: 0.16 }, // Sunken bottom straight
    { kind: 'hill', pieceIdx: 16, height: 0.18, flatLen: 0.4 }, // Lomadita on top-left straight
  ],
  'bogmire-4': [], // 2 authored overpasses (pieces 1-3 & 9-11), flat loops
  'bogmire-5': [], // Triple-8: 2 authored overpasses (pieces 7-9 & 19-21)
  'bogmire-6': [
    { kind: 'hill', pieceIdx: 10, height: 0.18, flatLen: 0.4 }, // Lomadita on far-bottom-right straight
    { kind: 'hill', pieceIdx: 18, height: 0.18, flatLen: 0.5 }, // Lomadita on top-left straight
  ],

  // === NEW MOJAVE ===
  'newMojave-1': [
    { kind: 'hill', pieceIdx: 20, height: 0.18, flatLen: 0.4 }, // Lomadita on left-top straight
    { kind: 'hill', pieceIdx: 29, height: 0.18, flatLen: 0.6 }, // Lomadita on right-top straight
  ],
  'newMojave-2': [
    { kind: 'terrace', upPieceIdx: 5, downPieceIdx: 3, height: 0.18 }, // Bache after start, climbing back up after red turbo arrow
    { kind: 'hill', pieceIdx: 7, height: 0.18, flatLen: 0.4 }, // Lomadita on top-right straight
  ],
  'newMojave-3': [
    { kind: 'hill', pieceIdx: 2, height: 0.18, flatLen: 0.4 }, // Lomadita on inner-middle straight
    { kind: 'dip', pieceIdx: 16, depth: 0.18, flatLen: 0.8 }, // Bache on top-right straight
  ],
  'newMojave-4': [
    { kind: 'hill', pieceIdx: 2, height: 0.18, flatLen: 0.6 }, // Lomadita on top-left straight
    { kind: 'dip', pieceIdx: 10, depth: 0.18, flatLen: 0.4 }, // Sunken basin on far-right straight (away from flat X-crossing)
  ],
  'newMojave-5': [
    { kind: 'dip', pieceIdx: 6, depth: 0.16, flatLen: 0.3 }, // Bache on bottom-middle straight
    { kind: 'hill', pieceIdx: 22, height: 0.20, flatLen: 0.8 }, // Lomadita on top-left long straight before red turbo
  ],
  'newMojave-6': [], // Flat symmetrical desert bowtie
  'newMojave-7': [
    { kind: 'hill', pieceIdx: 2, height: 0.18, flatLen: 0.4 }, // Lomadita on bottom-right straight
    { kind: 'dip', pieceIdx: 8, depth: 0.18, flatLen: 0.6 }, // Bache on top-right straight
  ],

  // === N.H.O. ===
  'nho-1': [], // Flat high-speed glacial ice diamond
  'nho-2': [], // 4-leaf clover with 4 authored overpasses
  'nho-3': [
    { kind: 'dip', pieceIdx: 6, depth: 0.18, flatLen: 0.8 }, // Bache on bottom-right straight between snowbanks
    { kind: 'hill', pieceIdx: 12, height: 0.16, flatLen: 0.3 }, // Lomadita on middle-left straight
  ],
  'nho-4': [
    { kind: 'hill', pieceIdx: 5, height: 0.16, flatLen: 0.3 }, // Lomadita on bottom-left straight
    { kind: 'wave', pieceIdx: 20, count: 2, height: 0.20 }, // Double-step ice wave on top-left straight
  ],
  'nho-5': [
    { kind: 'wave', pieceIdx: 10, count: 2, height: 0.20 }, // Iconic double-wave ice mounds on top-left straight
    { kind: 'wave', pieceIdx: 12, count: 2, height: 0.20 }, // Iconic double-wave ice mounds on bottom-left straight
  ],
  'nho-6': [
    { kind: 'dip', pieceIdx: 8, depth: 0.16, flatLen: 0.4 }, // Bache on bottom straight
    { kind: 'hill', pieceIdx: 27, height: 0.18, flatLen: 0.6 }, // Lomadita on top-left straight
  ],
  'nho-7': [
    { kind: 'dip', pieceIdx: 14, depth: 0.16, flatLen: 0.3 }, // Bache on middle-left straight
    { kind: 'hill', pieceIdx: 18, height: 0.18, flatLen: 0.5 }, // Lomadita on far-left straight
  ],

  // === INFERNO ===
  'inferno-1': [
    { kind: 'hill', pieceIdx: 32, height: 0.18, flatLen: 0.4 }, // Lomadita on top-left outer straight (away from flat X-crossings)
  ],
  'inferno-2': [
    { kind: 'dip', pieceIdx: 9, depth: 0.18, flatLen: 0.5 }, // Bache on top-right straight (lava #2 sits in dip)
  ],
  'inferno-3': [], // Authored 1:1 in inferno-3.ts (triple wave + jump + overpass)
  'inferno-4': [
    { kind: 'hill', pieceIdx: 2, height: 0.18, flatLen: 0.6 }, // Lomadita on bottom-right straight
    { kind: 'dip', pieceIdx: 4, depth: 0.18, flatLen: 0.8 }, // Bache on bottom-left straight with 3 lava pools
  ],
  'inferno-5': [
    { kind: 'dip', pieceIdx: 2, depth: 0.18, flatLen: 0.8 }, // Bache on bottom-left straight
    { kind: 'hill', pieceIdx: 4, height: 0.20, flatLen: 0.6 }, // Lomadita on bottom-right straight before 2 red turbos
  ],
  'inferno-6': [
    { kind: 'hill', pieceIdx: 0, height: 0.18, flatLen: 0.5 }, // Lomadita on bottom-right straight
    { kind: 'wave', pieceIdx: 2, count: 2, height: 0.18 }, // Double-step ramps on top-right straight
  ],
  'inferno-7': [
    { kind: 'hill', pieceIdx: 22, height: 0.20, flatLen: 0.8 }, // Lomadita on top-left long straight
  ],
};
