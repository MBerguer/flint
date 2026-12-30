// src/data/tracks/hills.ts - Applies exact per-track SNES 1993 elevation features (dips/baches, hills/lomaditas, waves, terraces)

import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';
import { SNES_TRACK_ELEVATIONS, type SnesElevationFeature } from './snesElevations';

function pushFlat(out: Piece[], len: number, width: number): void {
  const clean = +len.toFixed(4);
  if (clean > 0.02) out.push({ kind: 'straight', len: clean, width });
}

function sculptSymmetric(
  out: Piece[],
  totalLen: number,
  width: number,
  signedRise: number,
  desiredFlat: number,
  afterStart: boolean,
): void {
  const slopeLen = Math.min(0.7, totalLen * 0.34);
  const flatLen = Math.min(desiredFlat, Math.max(0.2, totalLen - slopeLen * 2 - 0.1));
  const used = slopeLen * 2 + flatLen;
  const rem = Math.max(0, totalLen - used);
  // Keep start-grid zone flat when sculpting piece 0
  const lead = afterStart ? Math.min(rem, Math.max(rem * 0.65, Math.min(rem, 2.0))) : rem * 0.5;
  const trail = rem - lead;
  pushFlat(out, lead, width);
  out.push({ kind: 'slope', len: +slopeLen.toFixed(4), rise: signedRise, width });
  pushFlat(out, flatLen, width);
  out.push({ kind: 'slope', len: +slopeLen.toFixed(4), rise: -signedRise, width });
  pushFlat(out, trail, width);
}

function sculptWave(out: Piece[], totalLen: number, width: number, count: 2 | 3, height: number): void {
  const gap = 0.25;
  const peakFlat = 0.25;
  const maxSlope = (totalLen - gap * (count - 1) - peakFlat * count - 0.2) / (count * 2);
  const slopeLen = Math.max(0.35, Math.min(0.65, maxSlope));
  const waveLen = count * (slopeLen * 2 + peakFlat) + (count - 1) * gap;
  const rem = Math.max(0, totalLen - waveLen);
  pushFlat(out, rem * 0.5, width);
  for (let k = 0; k < count; k++) {
    out.push({ kind: 'slope', len: +slopeLen.toFixed(4), rise: height, width });
    pushFlat(out, peakFlat, width);
    out.push({ kind: 'slope', len: +slopeLen.toFixed(4), rise: -height, width });
    if (k < count - 1) pushFlat(out, gap, width);
  }
  pushFlat(out, rem * 0.5, width);
}

function sculptStep(out: Piece[], totalLen: number, width: number, signedRise: number, afterStart: boolean): void {
  const slopeLen = Math.min(0.8, totalLen * 0.55);
  const rem = Math.max(0, totalLen - slopeLen);
  const lead = afterStart ? Math.min(rem, Math.max(rem * 0.72, Math.min(rem, 2.2))) : rem * 0.5;
  const trail = rem - lead;
  pushFlat(out, lead, width);
  out.push({ kind: 'slope', len: +slopeLen.toFixed(4), rise: signedRise, width });
  pushFlat(out, trail, width);
}

// Verified frame-by-frame (4-8 fps) from SNES 1993 longplay: ALL 13 crossing tracks have launch rampitas!
const RAMPED_CROSSING_TRACKS = new Set([
  'chem6-3',
  'drakonis-4',
  'bogmire-4',
  'bogmire-5',
  'bogmire-6',
  'newMojave-1',
  'newMojave-4',
  'newMojave-7',
  'nho-2',
  'nho-6',
  'inferno-1',
  'inferno-3',
  'inferno-7',
]);

/**
 * Sculpts subtle SNES-authentic micro-rampitas right BEFORE every void gap takeoff lip
 * (must run AFTER reverseTrackDirection so the rampita is always on the driving entry side!).
 * Gives a gentle ~9-10° nose-up tilt and natural launch lip without giant exaggerated ramps.
 */
function applySnesGapMicroRamps(track: TrackGeometry): void {
  const s = track.samples;
  const n = s.length;
  if (n < 20) return;

  const rampSmp = 8; // 4.0 world units (~2.5 m) before the gap edge
  const peakZ = 0.72; // subtle micro-rampita lip

  for (let i = 0; i < n; i++) {
    const prev = s[(i - 1 + n) % n]!;
    if (s[i]!.gap && !prev.gap && !prev.cliffDrop) {
      for (let k = 1; k <= rampSmp; k++) {
        const idx = (i - k + n) % n;
        if (s[idx]!.gap) break;
        const distStart = Math.min(idx, n - idx);
        if (distStart < 6) continue;
        // t goes from 0 (start of rampita) to 1 (right at the gap lip, k=1)
        const t = (rampSmp - k + 1) / rampSmp;
        s[idx]!.z += peakZ * t * t;
      }
      prev.rampLip = true;
    }
  }
}

/**
 * Sculpts authentic SNES one-way cliff crossings on 4-way X-intersections (must run AFTER reverseTrackDirection):
 *  - The FIRST crossing pass (overArm, c.i) gently climbs to a +2.4u upper deck lip right at the edge
 *    of the perpendicular road and drops in a sheer ONE-WAY VERTICAL CLIFF (`cliffDrop = true`, `rampLip = true`).
 *    Cars driving forward launch off the cliff lip over the crossing; driving backward hits the sheer cliff wall!
 *  - The SECOND crossing pass (underArm, c.j) stays flat & continuous at z=0 passing cleanly along the cliff base
 *    (matching the SNES minimap where the continuous arm cuts across the cliff arm's lines).
 */
function applySnesCrossingRamps(track: TrackGeometry): void {
  if (!RAMPED_CROSSING_TRACKS.has(track.def.id)) return;
  const s = track.samples;
  const n = s.length;
  const crossings: { i: number; j: number }[] = [];
  for (let i = 0; i < n; i += 2) {
    for (let j = i + 40; j < n; j += 2) {
      if (n - (j - i) < 40) continue;
      if (Math.hypot(s[i]!.pos.x - s[j]!.pos.x, s[i]!.pos.y - s[j]!.pos.y) < 4.5) {
        if (!crossings.some((c) => Math.abs(c.i - i) < 25 && Math.abs(c.j - j) < 25)) {
          crossings.push({ i, j });
        }
      }
    }
  }
  if (crossings.length === 0) return;

  const peakZ = 2.4; // crisp SNES one-way cliff step height
  const rampSmp = 16; // 8.0 world units gentle climb up to the cliff lip
  const cliffGapSmp = 8; // 4.0 world units empty void from cliff lip cleanly up to inside the lower road's continuous curb
  const boost = new Float32Array(n);

  for (const c of crossings) {
    // Place cliff lip ~3u BEFORE the lower road's outer curb; cliffVoid runs cleanly under the curb so zero tiles peek out!
    const halfW = (s[c.j]!.width || 14.4) * 0.5;
    const edgeOffset = Math.max(12, Math.round(halfW / 0.5));
    const lipIdx = (c.i - edgeOffset - 6 + n) % n;

    for (let k = 0; k < rampSmp; k++) {
      const idx = (lipIdx - k + n) % n;
      const distStart = Math.min(idx, n - idx);
      if (distStart < 10 || s[idx]!.gap) continue;
      const t = (rampSmp - k) / rampSmp;
      const h = peakZ * t;
      if (h > boost[idx]!) boost[idx] = h;
    }

    if (!s[lipIdx]!.gap) {
      s[lipIdx]!.rampLip = true;
      s[lipIdx]!.cliffDrop = true;
    }

    // Mark the non-drivable strip between the cliff lip and the lower road's curb as cliffVoid
    // so neither 3D pavement nor minimap lines appear in that strip, while keeping real VOID_GAPs distinct!
    for (let g = 1; g <= cliffGapSmp; g++) {
      const gIdx = (lipIdx + g) % n;
      const distStart = Math.min(gIdx, n - gIdx);
      if (distStart >= 10) s[gIdx]!.cliffVoid = true;
    }
  }

  for (let i = 0; i < n; i++) {
    if (boost[i]! > 0 && !s[i]!.gap) s[i]!.z += boost[i]!;
  }
}

/**
 * Returns true if a base track's start heading points SE (0°) or SW (270°) instead of
 * the authentic SNES 1993 upward start direction (NW = 180° or NE = 90°).
 */
export function needsSnesDirectionFlip(startHeading: number): boolean {
  const deg = (((startHeading * 180) / Math.PI) % 360 + 360) % 360;
  return deg < 45 || deg > 225;
}

/**
 * Reverses a closed track's sample order around index 0 (preserving exact 2D/3D shape
 * and start-line position while flipping driving direction 180° to match SNES 1993).
 */
function reverseTrackDirection(track: TrackGeometry): TrackGeometry {
  const s = track.samples;
  const n = s.length;
  if (n < 2) return track;
  const total = track.length;
  const flipH = (h: number): number => {
    let a = h + Math.PI;
    while (a > Math.PI) a -= Math.PI * 2;
    while (a <= -Math.PI) a += Math.PI * 2;
    return a;
  };
  const rev = new Array(n);
  rev[0] = { ...s[0]!, heading: flipH(s[0]!.heading), s: 0 };
  for (let k = 1; k < n; k++) {
    const src = s[n - k]!;
    rev[k] = { ...src, heading: flipH(src.heading), s: Math.max(0, total - src.s) };
  }
  return { ...track, samples: rev };
}

/**
 * Applies the exact transcribed SNES 1993 elevation profile (dips/baches, hills/lomaditas,
 * rolling waves, terraces, and ramped 4-way X-intersection launch crests) and ensures
 * every single track drives in the exact SNES 1993 direction (NW or NE at the start line).
 */
export function enrichTrackWithSnesHills(base: TrackGeometry): TrackGeometry {
  const pieces = base.def.pieces;
  if (!pieces || pieces.length < 4) return base;
  if (base.def.heights && Object.keys(base.def.heights).length > 0) {
    const oriented = needsSnesDirectionFlip(base.samples[0]!.heading) ? reverseTrackDirection(base) : base;
    applySnesGapMicroRamps(oriented);
    return oriented;
  }

  const features = SNES_TRACK_ELEVATIONS[base.def.id];
  if (!features || features.length === 0) {
    const oriented = needsSnesDirectionFlip(base.samples[0]!.heading) ? reverseTrackDirection(base) : base;
    applySnesCrossingRamps(oriented);
    applySnesGapMicroRamps(oriented);
    return oriented;
  }

  // Map each pieceIdx -> elevation action (symmetric feature or terrace step)
  const byPiece = new Map<number, SnesElevationFeature | { kind: 'step'; rise: number }>();
  for (const f of features) {
    if (f.kind === 'terrace') {
      const h = f.height ?? 0.18;
      byPiece.set(f.upPieceIdx, { kind: 'step', rise: h });
      byPiece.set(f.downPieceIdx, { kind: 'step', rise: -h });
    } else {
      byPiece.set(f.pieceIdx, f);
    }
  }

  const sculpted: Piece[] = [];
  let applied = 0;

  for (let i = 0; i < pieces.length; i++) {
    const pc = pieces[i]!;
    const action = byPiece.get(i);
    if (!action || pc.kind !== 'straight') {
      sculpted.push(pc);
      continue;
    }
    const w = pc.width ?? base.def.width;
    const afterStart = i === 0;
    if (action.kind === 'dip') {
      sculptSymmetric(sculpted, pc.len, w, -(action.depth ?? 0.18), action.flatLen ?? 0.6, afterStart);
      applied++;
    } else if (action.kind === 'hill') {
      sculptSymmetric(sculpted, pc.len, w, action.height ?? 0.18, action.flatLen ?? 0.4, afterStart);
      applied++;
    } else if (action.kind === 'wave') {
      sculptWave(sculpted, pc.len, w, action.count, action.height ?? 0.18);
      applied++;
    } else if (action.kind === 'step') {
      sculptStep(sculpted, pc.len, w, action.rise, afterStart);
      applied++;
    } else {
      sculpted.push(pc);
    }
  }

  const result = applied === 0 ? base : buildTrack({ ...base.def, pieces: sculpted });
  const oriented = needsSnesDirectionFlip(result.samples[0]!.heading) ? reverseTrackDirection(result) : result;
  applySnesCrossingRamps(oriented);
  applySnesGapMicroRamps(oriented);
  return oriented;
}
