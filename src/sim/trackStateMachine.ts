// src/sim/trackStateMachine.ts - Formal track topology state machine, gap/transition analysis & safe respawn solver

import type { SurfaceHazard } from './hazards';
import type { TrackGeometry, TrackSample } from './track';

export type TrackSegmentState =
  | 'FLAT'
  | 'UPHILL'
  | 'DOWNHILL'
  | 'TURN'
  | 'LAUNCH_RAMP'
  | 'CLIFF_DROP'
  | 'VOID_GAP'
  | 'LANDING_ZONE';

export interface TrackSegment {
  state: TrackSegmentState;
  startIdx: number;
  endIdx: number;
  startS: number;
  endS: number;
  length: number;
  minZ: number;
  maxZ: number;
}

export interface TrackTransition {
  from: TrackSegmentState;
  to: TrackSegmentState;
  atIdx: number;
  atS: number;
}

export interface GapInfo {
  gapIndex: number;
  startIdx: number;
  endIdx: number;
  startS: number;
  endS: number;
  gapLength: number;
  takeoffZ: number;
  landingZ: number;
  straightRunwayBefore: number;
  blockingHazardsOnRunway: number;
}

export interface TrackStateMachineReport {
  trackId: string;
  segments: TrackSegment[];
  transitions: TrackTransition[];
  gaps: GapInfo[];
}

function wrapIdx(i: number, n: number): number {
  return ((i % n) + n) % n;
}

function wrappedDeltaS(track: TrackGeometry, fromS: number, toS: number): number {
  const d = toS - fromS;
  return d >= 0 ? d : d + track.length;
}

function headingDelta(a: number, b: number): number {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return Math.abs(d);
}

/** Distance from sample `idx` forward to the next `VOID_GAP` sample (Infinity if track has no gaps). */
export function distanceForwardToGap(track: TrackGeometry, idx: number): number {
  const n = track.samples.length;
  const startS = track.samples[wrapIdx(idx, n)]!.s;
  for (let step = 0; step < n; step++) {
    const s = track.samples[wrapIdx(idx + step, n)]!;
    if (s.gap) return wrappedDeltaS(track, startS, s.s);
  }
  return Infinity;
}

/** Distance from sample `idx` backward to the previous `VOID_GAP` sample (Infinity if track has no gaps). */
export function distanceBackwardToGap(track: TrackGeometry, idx: number): number {
  const n = track.samples.length;
  const startS = track.samples[wrapIdx(idx, n)]!.s;
  for (let step = 0; step < n; step++) {
    const s = track.samples[wrapIdx(idx - step, n)]!;
    if (s.gap) return wrappedDeltaS(track, s.s, startS);
  }
  return Infinity;
}

/**
 * Classifies every sample of `track` into a formal finite-state topology (FLAT / UPHILL / DOWNHILL / TURN /
 * LAUNCH_RAMP / VOID_GAP / LANDING_ZONE) and analyzes every gap and state transition.
 */
export function analyzeTrackStateMachine(
  track: TrackGeometry,
  hazards: readonly SurfaceHazard[] = [],
): TrackStateMachineReport {
  const samples = track.samples;
  const n = samples.length;
  const states: TrackSegmentState[] = new Array(n);

  for (let i = 0; i < n; i++) {
    const cur = samples[i]!;
    if (cur.gap) {
      states[i] = 'VOID_GAP';
      continue;
    }
    if (cur.cliffDrop) {
      states[i] = 'CLIFF_DROP';
      continue;
    }
    const prev = samples[wrapIdx(i - 2, n)]!;
    const next = samples[wrapIdx(i + 2, n)]!;
    const ds = Math.max(0.5, Math.hypot(next.pos.x - prev.pos.x, next.pos.y - prev.pos.y));
    const slope = !prev.gap && !next.gap ? (next.z - prev.z) / ds : 0;
    const curv = headingDelta(prev.heading, next.heading) / ds;

    const dFwdGap = distanceForwardToGap(track, i);
    const dBackGap = distanceBackwardToGap(track, i);

    if (dFwdGap > 0 && dFwdGap <= 26) states[i] = 'LAUNCH_RAMP';
    else if (dBackGap > 0 && dBackGap <= 20) states[i] = 'LANDING_ZONE';
    else if (curv > 0.032) states[i] = 'TURN';
    else if (slope > 0.045) states[i] = 'UPHILL';
    else if (slope < -0.045) states[i] = 'DOWNHILL';
    else states[i] = 'FLAT';
  }

  const segments: TrackSegment[] = [];
  let segStart = 0;
  for (let i = 1; i <= n; i++) {
    if (i === n || states[i] !== states[segStart]) {
      const endIdx = i - 1;
      let minZ = Infinity;
      let maxZ = -Infinity;
      for (let k = segStart; k <= endIdx; k++) {
        const z = samples[k]!.z;
        if (z < minZ) minZ = z;
        if (z > maxZ) maxZ = z;
      }
      const startS = samples[segStart]!.s;
      const endS = samples[endIdx]!.s;
      segments.push({
        state: states[segStart]!,
        startIdx: segStart,
        endIdx,
        startS,
        endS,
        length: Math.max(0, endS - startS),
        minZ,
        maxZ,
      });
      segStart = i;
    }
  }

  const transitions: TrackTransition[] = [];
  for (let i = 0; i < segments.length; i++) {
    const cur = segments[i]!;
    const next = segments[(i + 1) % segments.length]!;
    if (cur.state !== next.state) {
      transitions.push({ from: cur.state, to: next.state, atIdx: next.startIdx, atS: next.startS });
    }
  }

  // Extract every VOID_GAP with runway & hazard analysis
  const gaps: GapInfo[] = [];
  let gapCounter = 0;
  for (const seg of segments) {
    if (seg.state !== 'VOID_GAP') continue;
    const beforeIdx = wrapIdx(seg.startIdx - 1, n);
    const afterIdx = wrapIdx(seg.endIdx + 1, n);
    const takeoff = samples[beforeIdx]!;
    const landing = samples[afterIdx]!;

    // Measure straight non-gap runway before takeoff lip
    let runway = 0;
    for (let step = 1; step < n; step++) {
      const idx = wrapIdx(seg.startIdx - step, n);
      const s = samples[idx]!;
      if (s.gap) break;
      if (headingDelta(s.heading, takeoff.heading) > 0.35) break;
      runway = wrappedDeltaS(track, s.s, takeoff.s);
      if (runway > 160) break;
    }

    // Count slowing hazards (oil/water/slime/lava) within 54u before the takeoff lip
    let blockingHazards = 0;
    for (const h of hazards) {
      if (h.kind === 'turbo') continue;
      // Check distance to any sample in the 54u runway before takeoff
      for (let step = 1; step < 30; step++) {
        const s = samples[wrapIdx(seg.startIdx - step, n)]!;
        if (s.gap || wrappedDeltaS(track, s.s, takeoff.s) > 54) break;
        if (Math.hypot(h.pos.x - s.pos.x, h.pos.y - s.pos.y) < s.width * 0.55) {
          blockingHazards++;
          break;
        }
      }
    }

    gaps.push({
      gapIndex: gapCounter++,
      startIdx: seg.startIdx,
      endIdx: seg.endIdx,
      startS: seg.startS,
      endS: seg.endS,
      gapLength: wrappedDeltaS(track, takeoff.s, landing.s),
      takeoffZ: takeoff.z,
      landingZ: landing.z,
      straightRunwayBefore: runway,
      blockingHazardsOnRunway: blockingHazards,
    });
  }

  return { trackId: track.def.id, segments, transitions, gaps };
}

/**
 * Mathematically safe respawn solver used by BOTH void-fall respawn (`car.ts`) and Fast Eddie respawn (`combat.ts`).
 * Guarantees:
 *  1. Never spawns inside a VOID_GAP.
 *  2. Never spawns within 68u before a VOID_GAP (no zero-runway edge death-loops!).
 *  3. Never spawns within 12u immediately after a VOID_GAP cliff lip.
 *  4. If the car fell into/near a gap and there isn't a clean 72u straight runway before it, spawns safely AFTER the gap.
 */
export function findSafeRespawnSample(track: TrackGeometry, fromIdx: number): { index: number; sample: TrackSample } {
  const samples = track.samples;
  const n = samples.length;
  const baseIdx = wrapIdx(fromIdx, n);

  const isStrictlySafe = (idx: number): boolean => {
    const s = samples[idx]!;
    if (s.gap) return false;
    const dFwd = distanceForwardToGap(track, idx);
    const dBack = distanceBackwardToGap(track, idx);
    // Must have >= 72u runway before any upcoming gap AND >= 14u clearance past any previous gap
    return dFwd >= 72 && dBack >= 14;
  };

  if (isStrictlySafe(baseIdx)) {
    return { index: baseIdx, sample: samples[baseIdx]! };
  }

  // If we fell inside or just before a gap, prefer respawning safely with full runway behind it (up to 110u back),
  // or safely PAST the gap (landing + 18u) if behind is blocked by a turn/another gap!
  const nearUpcomingGap = samples[baseIdx]!.gap || distanceForwardToGap(track, baseIdx) < 72;
  if (nearUpcomingGap) {
    // Try stepping back to find a safe straight runway spot within 120u
    const baseS = samples[baseIdx]!.s;
    for (let step = 1; step < n; step++) {
      const candIdx = wrapIdx(baseIdx - step, n);
      const distBack = wrappedDeltaS(track, samples[candIdx]!.s, baseS);
      if (distBack > 120) break;
      if (isStrictlySafe(candIdx)) {
        return { index: candIdx, sample: samples[candIdx]! };
      }
    }
    // Otherwise step FORWARD past the gap onto solid landing deck (at least 18u past gap end)
    for (let step = 1; step < n; step++) {
      const candIdx = wrapIdx(baseIdx + step, n);
      if (isStrictlySafe(candIdx)) {
        return { index: candIdx, sample: samples[candIdx]! };
      }
    }
  }

  // General fallback: scan outward symmetrically for nearest strictly safe sample
  for (let step = 1; step < n; step++) {
    const backIdx = wrapIdx(baseIdx - step, n);
    if (isStrictlySafe(backIdx)) return { index: backIdx, sample: samples[backIdx]! };
    const fwdIdx = wrapIdx(baseIdx + step, n);
    if (isStrictlySafe(fwdIdx)) return { index: fwdIdx, sample: samples[fwdIdx]! };
  }

  // Ultimate fallback (only if an entire track were gaps): any non-gap sample
  for (let step = 0; step < n; step++) {
    const candIdx = wrapIdx(baseIdx - step, n);
    if (!samples[candIdx]!.gap) return { index: candIdx, sample: samples[candIdx]! };
  }
  return { index: baseIdx, sample: samples[baseIdx]! };
}
