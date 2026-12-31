// src/data/tracks/romTrackBuilder.ts - Compiles exact 1:1 ROM 8x8 track grids into TrackGeometry
// with exact ROM distances, flat 4-way crossroads (X), one-way cliff jumps (C), void gaps (G), and elevations.

import { buildTrack, projectOnTrack, TILE, type Piece, type TrackGeometry, type TrackSample } from '../../sim/track';
import { ROM_CONSTANTS, ROM_TRACK_META, type RomAltBranchSpec } from './romData';

const ROAD_WIDTH_TILES = 0.6;
const ROM_HEIGHT_STEP_U = (ROM_CONSTANTS.HEIGHT_STEP_M / ROM_CONSTANTS.BLOCK_SIZE_M) * TILE;

interface CompiledRomPieces {
  pieces: Piece[];
  /** Exact arc-length (in world units) of the exit edge of each 'C' (one-way cliff launch) block. */
  cliffExitS: number[];
  /** Exact arc-length (in world units) of the center of each 'X' (flat 4-way crossroads) block. */
  crossroadsS: number[];
}

function compileSteps(steps: string): CompiledRomPieces {
  const pieces: Piece[] = [];
  const cliffExitS: number[] = [];
  const crossroadsS: number[] = [];
  let sTiles = 0;

  for (let i = 0; i < steps.length; i++) {
    const ch = steps[i]!;
    if (ch === 'L' || ch === 'R') {
      pieces.push({ kind: 'turn', dir: ch, angle: 90, radius: 0.5, width: ROAD_WIDTH_TILES });
      sTiles += (Math.PI * 0.5) * 0.5;
    } else if (ch === 'G') {
      // Exact 2.00-tile jump: approach + micro-rampita (0.55) -> void gap (0.85) -> landing apron (0.60)
      pieces.push({ kind: 'straight', len: 0.55, width: ROAD_WIDTH_TILES });
      pieces.push({ kind: 'gap', len: 0.85, width: ROAD_WIDTH_TILES });
      pieces.push({ kind: 'straight', len: 0.60, width: ROAD_WIDTH_TILES });
      sTiles += 2.0;
    } else {
      pieces.push({ kind: 'straight', len: 1.0, width: ROAD_WIDTH_TILES });
      if (ch === 'C') cliffExitS.push((sTiles + 1.0) * TILE);
      if (ch === 'X') crossroadsS.push((sTiles + 0.5) * TILE);
      sTiles += 1.0;
    }
  }
  return { pieces, cliffExitS, crossroadsS };
}

function nearestIndexByS(track: TrackGeometry, targetS: number): number {
  const s = track.samples;
  let best = 0;
  let bestDiff = Infinity;
  for (let i = 0; i < s.length; i++) {
    const d = Math.abs(s[i]!.s - targetS);
    if (d < bestDiff) {
      bestDiff = d;
      best = i;
    }
  }
  return best;
}

/**
 * Applies authentic SNES one-way cliff crossings strictly at ROM 'C' blocks (hJump/vJump -> T_Junction).
 * Flat 'X' crossroads (bogmire-4, nho-2, inferno-1) are intentionally left flush at z=0 with zero cliffDrop.
 */
function applyRomCliffCrossings(track: TrackGeometry, cliffExitS: readonly number[]): void {
  if (cliffExitS.length === 0) return;
  const s = track.samples;
  const n = s.length;
  const peakZ = 2.4;
  const rampSmp = 16;
  const boost = new Float32Array(n);

  for (const exitS of cliffExitS) {
    // The crossing center sits 0.5 TILE ahead of the 'C' block's exit edge (center of the T_Junction block)
    const crossCenterS = (exitS + 0.5 * TILE) % track.length;
    const crossIdx = nearestIndexByS(track, crossCenterS);
    const halfW = (s[crossIdx]!.width || 14.4) * 0.5;
    const edgeOffset = Math.max(12, Math.round(halfW / 0.5));
    const lipIdx = (crossIdx - edgeOffset - 6 + n) % n;
    const voidLen = 6 + edgeOffset * 2 - 2;

    for (let k = 0; k < rampSmp; k++) {
      const idx = (lipIdx - k + n) % n;
      if (Math.min(idx, n - idx) < 10 || s[idx]!.gap) continue;
      const h = peakZ * ((rampSmp - k) / rampSmp);
      if (h > boost[idx]!) boost[idx] = h;
    }

    if (!s[lipIdx]!.gap) {
      s[lipIdx]!.rampLip = true;
      s[lipIdx]!.cliffDrop = true;
    }
    for (let g = 1; g <= voidLen; g++) {
      const gIdx = (lipIdx + g) % n;
      if (Math.min(gIdx, n - gIdx) >= 10) s[gIdx]!.cliffVoid = true;
    }
  }

  for (let i = 0; i < n; i++) {
    if (boost[i]! > 0 && !s[i]!.gap) s[i]!.z += boost[i]!;
  }
}

/**
 * Adds a subtle SNES micro-rampita immediately before every void jump gap (hJump/vJump -> border_*).
 */
function applyRomGapMicroRamps(track: TrackGeometry): void {
  const s = track.samples;
  const n = s.length;
  const rampSmp = 14;
  const liftZ = 0.75;
  const boost = new Float32Array(n);

  for (let i = 1; i < n; i++) {
    if (s[i]!.gap && !s[i - 1]!.gap) {
      const lipIdx = (i - 1 + n) % n;
      s[lipIdx]!.rampLip = true;
      for (let k = 0; k < rampSmp; k++) {
        const idx = (lipIdx - k + n) % n;
        if (s[idx]!.gap) break;
        const t = (rampSmp - k) / rampSmp;
        const h = liftZ * t * t;
        if (h > boost[idx]!) boost[idx] = h;
      }
    }
  }
  for (let i = 0; i < n; i++) {
    if (boost[i]! > 0 && !s[i]!.gap) s[i]!.z += boost[i]!;
  }
}

/**
 * Applies the 32-pt ROM elevation profile (from all_tracks.json heights[0..6])
 * keeping turns flat (TrackBlock.cs rule), start grid level, and crossings/gaps crisp.
 */
function applyRomElevations(track: TrackGeometry, elev: readonly number[], startIdx = 0): void {
  const m = elev.length;
  const s = track.samples;
  const n = s.length;
  if (m < 4 || n < 32) return;

  const mask = new Float32Array(n);
  mask.fill(1);
  const fadeRadius = 22;
  const dampAt = (center: number) => {
    for (let k = -fadeRadius; k <= fadeRadius; k++) {
      const idx = (center + k + n) % n;
      const w = Math.abs(k) / fadeRadius;
      mask[idx] = Math.min(mask[idx]!, w * w * (3 - 2 * w));
    }
  };

  for (let i = 0; i < n; i++) {
    const smp = s[i]!;
    const distFromStart = Math.min((i - startIdx + n) % n, (startIdx - i + n) % n);
    if (distFromStart < 20) {
      mask[i] = Math.min(mask[i]!, Math.max(0, (distFromStart - 8) / 12));
    }
    if (smp.gap || smp.cliffDrop || smp.cliffVoid) dampAt(i);
    const next = s[(i + 1) % n]!;
    let dh = Math.abs(next.heading - smp.heading);
    if (dh > Math.PI) dh = Math.PI * 2 - dh;
    if (dh > 0.03) mask[i] = Math.min(mask[i]!, 0.25);
  }
  // Keep both arms of every 2D crossing flush so flat X-intersections stay strictly level
  for (let i = 0; i < n; i += 4) {
    for (let j = i + 40; j < n; j += 4) {
      if (n - (j - i) < 40) continue;
      if (Math.hypot(s[i]!.pos.x - s[j]!.pos.x, s[i]!.pos.y - s[j]!.pos.y) < 6.0) {
        dampAt(i);
        dampAt(j);
      }
    }
  }

  const rawZ = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const smp = s[i]!;
    if (smp.gap || smp.cliffVoid) continue;
    const f = (i / n) * m;
    const i0 = Math.floor(f) % m;
    const i1 = (i0 + 1) % m;
    const t = f - Math.floor(f);
    const st = t * t * (3 - 2 * t);
    const hRom = elev[i0]! * (1 - st) + elev[i1]! * st;
    rawZ[i] = Math.max(-2.6, Math.min(3.2, hRom * ROM_HEIGHT_STEP_U)) * mask[i]!;
  }

  const win = 8;
  for (let i = 0; i < n; i++) {
    const smp = s[i]!;
    if (smp.gap || smp.cliffVoid) continue;
    let sum = 0;
    for (let k = -win; k <= win; k++) sum += rawZ[(i + k + n) % n]!;
    smp.z += (sum / (win * 2 + 1)) * mask[i]!;
  }
}

function computeStartLineShift(track: TrackGeometry): number {
  const s = track.samples;
  const n = s.length;
  if (n < 40) return 0;
  const h0 = s[0]!.heading;
  let shift = 0;
  const maxShift = Math.min(Math.floor((0.65 * TILE) / 0.5), n - 1);
  for (let i = 1; i <= maxShift; i++) {
    let dh = Math.abs(s[i]!.heading - h0);
    if (dh > Math.PI) dh = Math.PI * 2 - dh;
    if (dh > 0.01 || s[i]!.gap) break;
    shift = i;
  }
  return shift;
}

/**
 * Rotates sample index 0 forward along the straight hStart/vStart block so the checkered line sits near
 * the front of the start tile (matching SNES/Genesis) and all 4–6 grid cars spawn on straight asphalt.
 */
function alignStartLineOnStartBlock(track: TrackGeometry, shift: number): TrackGeometry {
  if (shift === 0) return track;
  const s = track.samples;
  const n = s.length;
  const baseS = s[shift]!.s;
  const rotated = new Array(n);
  for (let k = 0; k < n; k++) {
    const src = s[(shift + k) % n]!;
    let newS = src.s - baseS;
    if (newS < 0) newS += track.length;
    rotated[k] = { ...src, s: k === 0 ? 0 : newS };
  }
  return { ...track, samples: rotated };
}

/** Compiles an optional ROM T-Junction shortcut branch, interpolating its arc `s` and `z` cleanly between split & merge. */
function buildAltBranch(main: TrackGeometry, spec: RomAltBranchSpec): TrackSample[] {
  const { pieces } = compileSteps(spec.steps);
  const branchGeo = buildTrack({
    id: `${main.def.id}-shortcut`,
    name: `${main.def.name} Shortcut`,
    width: ROAD_WIDTH_TILES,
    pieces,
    start: { row: spec.start.row, col: spec.start.col, heading: spec.start.heading },
  });
  const bs = branchGeo.samples;
  if (bs.length < 2) return bs;
  const p0 = projectOnTrack(main, bs[0]!.pos);
  const p1 = projectOnTrack(main, bs[bs.length - 1]!.pos);
  let deltaS = p1.s - p0.s;
  if (deltaS < 0) deltaS += main.length;
  for (let i = 0; i < bs.length; i++) {
    const t = i / (bs.length - 1);
    bs[i]!.s = (p0.s + deltaS * t) % main.length;
    bs[i]!.z = p0.z * (1 - t) + p1.z * t;
  }
  return bs;
}

/** Builds a complete TrackGeometry directly from the exact ROM 8x8 grid metadata. */
export function buildRomTrack(id: string): TrackGeometry | null {
  const meta = ROM_TRACK_META[id];
  if (!meta) return null;
  const { pieces, cliffExitS } = compileSteps(meta.steps);
  const raw = buildTrack({
    id,
    name: meta.name,
    width: ROAD_WIDTH_TILES,
    pieces,
    start: { row: meta.start.row, col: meta.start.col, heading: meta.start.heading },
  });
  const shift = computeStartLineShift(raw);
  applyRomCliffCrossings(raw, cliffExitS);
  applyRomElevations(raw, meta.elev, shift);
  applyRomGapMicroRamps(raw);
  const aligned = alignStartLineOnStartBlock(raw, shift);
  if (meta.altBranch) {
    aligned.altBranches = [buildAltBranch(aligned, meta.altBranch)];
  }
  return aligned;
}
