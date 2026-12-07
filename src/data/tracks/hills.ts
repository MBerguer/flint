// src/data/tracks/hills.ts - Authentic SNES rolling hills, mountain bumps & double-waves on long straights

import { buildTrack, type Piece, type TrackGeometry } from '../../sim/track';

/**
 * Sculpts authentic SNES 1993 rolling hills and double-wave bumps into long flat straights of a track
 * while preserving exact 2D closure, zero vertical drift, flat start grids, and overpass clearance.
 */
export function enrichTrackWithSnesHills(base: TrackGeometry): TrackGeometry {
  const pieces = base.def.pieces;
  if (!pieces || pieces.length < 4) return base;
  // Preserve tracks that already have authored height maps (e.g. chem6-1)
  if (base.def.heights && Object.keys(base.def.heights).length > 0) return base;

  // Locate any elevated overpass samples so we never place a hill underneath a bridge
  const elevated = base.samples.filter((s) => s.z > 1.5);
  const nearOverpass = (x: number, y: number): boolean => {
    for (let i = 0; i < elevated.length; i += 6) {
      const e = elevated[i]!;
      if (Math.hypot(e.pos.x - x, e.pos.y - y) < 22) return true;
    }
    return false;
  };

  // Walk piece centers using track samples to know where each piece sits
  let sAccum = 0;
  const sculpted: Piece[] = [];
  let hillsAdded = 0;

  for (let i = 0; i < pieces.length; i++) {
    const pc = pieces[i]!;
    const prev = pieces[i - 1];
    const next = pieces[i + 1];
    const isStartEdge = i === 0 || i === pieces.length - 1;
    const touchesSlope = prev?.kind === 'slope' || next?.kind === 'slope';
    const touchesGap = prev?.kind === 'gap' || next?.kind === 'gap';

    // Approximate world arc length of this piece (TILE = 24)
    const pieceArc =
      pc.kind === 'turn' ? (Math.abs(pc.angle) * Math.PI) / 180 * pc.radius * 24 : pc.len * 24;
    const midS = sAccum + pieceArc * 0.5;
    sAccum += pieceArc;

    const midIdx = Math.min(base.samples.length - 1, Math.max(0, Math.floor(midS / 0.5)));
    const midSmp = base.samples[midIdx];
    const underBridge = midSmp ? nearOverpass(midSmp.pos.x, midSmp.pos.y) : false;

    if (
      pc.kind === 'straight' &&
      !isStartEdge &&
      !touchesSlope &&
      !touchesGap &&
      !underBridge &&
      (pc.len >= 3.0 || (pc.len >= 2.0 && hillsAdded < 2)) &&
      hillsAdded < 4
    ) {
      const w = pc.width ?? base.def.width;
      if (pc.len >= 5.5) {
        // Iconic SNES double-wave mountain bump (like Chem VI R2, Bogmire R2, Nho R5, Inferno R3!)
        const waveLen = 3.8; // two 1.7-tile hills + 0.4 valley
        const lead = (pc.len - waveLen) * 0.5;
        if (lead > 0.05) sculpted.push({ kind: 'straight', len: +lead.toFixed(4), width: w });
        sculpted.push({ kind: 'slope', len: 0.7, rise: 0.2, width: w });
        sculpted.push({ kind: 'straight', len: 0.3, width: w });
        sculpted.push({ kind: 'slope', len: 0.7, rise: -0.2, width: w });
        sculpted.push({ kind: 'straight', len: 0.4, width: w });
        sculpted.push({ kind: 'slope', len: 0.7, rise: 0.18, width: w });
        sculpted.push({ kind: 'straight', len: 0.3, width: w });
        sculpted.push({ kind: 'slope', len: 0.7, rise: -0.18, width: w });
        if (lead > 0.05) sculpted.push({ kind: 'straight', len: +lead.toFixed(4), width: w });
        hillsAdded += 2;
      } else if (pc.len >= 3.0) {
        // Single crisp SNES rolling hill / mound (1.7 tiles total, +0.20 TILE = +4.8 units high)
        const hillLen = 1.7;
        const lead = (pc.len - hillLen) * 0.5;
        if (lead > 0.05) sculpted.push({ kind: 'straight', len: +lead.toFixed(4), width: w });
        sculpted.push({ kind: 'slope', len: 0.7, rise: 0.2, width: w });
        sculpted.push({ kind: 'straight', len: 0.3, width: w });
        sculpted.push({ kind: 'slope', len: 0.7, rise: -0.2, width: w });
        if (lead > 0.05) sculpted.push({ kind: 'straight', len: +lead.toFixed(4), width: w });
        hillsAdded += 1;
      } else {
        // Compact SNES bump for shorter straights (e.g. New Mojave R6 cross arms: 1.5 tiles, +0.16 TILE)
        const bumpLen = 1.5;
        const lead = (pc.len - bumpLen) * 0.5;
        if (lead > 0.05) sculpted.push({ kind: 'straight', len: +lead.toFixed(4), width: w });
        sculpted.push({ kind: 'slope', len: 0.6, rise: 0.16, width: w });
        sculpted.push({ kind: 'straight', len: 0.3, width: w });
        sculpted.push({ kind: 'slope', len: 0.6, rise: -0.16, width: w });
        if (lead > 0.05) sculpted.push({ kind: 'straight', len: +lead.toFixed(4), width: w });
        hillsAdded += 1;
      }
    } else {
      sculpted.push(pc);
    }
  }

  if (hillsAdded === 0) return base;
  return buildTrack({ ...base.def, pieces: sculpted });
}
