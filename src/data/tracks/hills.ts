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

/**
 * Applies the exact transcribed SNES 1993 elevation profile (dips/baches, hills/lomaditas,
 * rolling waves, and multi-level terraces) for a track while preserving exact 2D closure and sum(rise) === 0.
 */
export function enrichTrackWithSnesHills(base: TrackGeometry): TrackGeometry {
  const pieces = base.def.pieces;
  if (!pieces || pieces.length < 4) return base;
  if (base.def.heights && Object.keys(base.def.heights).length > 0) return base;

  const features = SNES_TRACK_ELEVATIONS[base.def.id];
  if (!features || features.length === 0) return base;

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

  if (applied === 0) return base;
  return buildTrack({ ...base.def, pieces: sculpted });
}
