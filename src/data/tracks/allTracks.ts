import { projectOnTrack, type TrackGeometry } from '../../sim/track';
import { buildTrackFromSpec } from '../../sim/trackGrid';
import type { PlanetType } from '../../sim/championship';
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
import { PLATEAU_BASE } from '../tuning';
import { enrichTrackWithSnesHills } from './hills';

// Chem VI
import { CHEM6_1 } from './chem6-1';
import { buildChem6Track2 } from './chem6-2';
import { buildChem6Track3 } from './chem6-3';
import { buildChem6Track4 } from './chem6-4';

// Drakonis
import { buildDrakonisTrack1, createDrakonis1Hazards } from './drakonis-1';
import { buildDrakonisTrack2, createDrakonis2Hazards } from './drakonis-2';
import { buildDrakonisTrack3, createDrakonis3Hazards } from './drakonis-3';
import { buildDrakonisTrack4, createDrakonis4Hazards } from './drakonis-4';
import { buildDrakonisTrack5, createDrakonis5Hazards } from './drakonis-5';

// Bogmire
import { buildBogmireTrack1, createBogmire1Hazards } from './bogmire-1';
import { buildBogmireTrack2, createBogmire2Hazards } from './bogmire-2';
import { buildBogmireTrack3, createBogmire3Hazards } from './bogmire-3';
import { buildBogmireTrack4, createBogmire4Hazards } from './bogmire-4';
import { buildBogmireTrack5, createBogmire5Hazards } from './bogmire-5';
import { buildBogmireTrack6, createBogmire6Hazards } from './bogmire-6';

// New Mojave
import { buildNewMojaveTrack1, createNewMojave1Hazards } from './newMojave-1';
import { buildNewMojaveTrack2, createNewMojave2Hazards } from './newMojave-2';
import { buildNewMojaveTrack3, createNewMojave3Hazards } from './newMojave-3';
import { buildNewMojaveTrack4, createNewMojave4Hazards } from './newMojave-4';
import { buildNewMojaveTrack5, createNewMojave5Hazards } from './newMojave-5';
import { buildNewMojaveTrack6, createNewMojave6Hazards } from './newMojave-6';
import { buildNewMojaveTrack7, createNewMojave7Hazards } from './newMojave-7';

// Nho
import { buildNhoTrack1, createNho1Hazards } from './nho-1';
import { buildNhoTrack2, createNho2Hazards } from './nho-2';
import { buildNhoTrack3, createNho3Hazards } from './nho-3';
import { buildNhoTrack4, createNho4Hazards } from './nho-4';
import { buildNhoTrack5, createNho5Hazards } from './nho-5';
import { buildNhoTrack6, createNho6Hazards } from './nho-6';
import { buildNhoTrack7, createNho7Hazards } from './nho-7';

// Inferno
import { buildInfernoTrack1, createInferno1Hazards } from './inferno-1';
import { buildInfernoTrack2, createInferno2Hazards } from './inferno-2';
import { buildInfernoTrack3, createInferno3Hazards } from './inferno-3';
import { buildInfernoTrack4, createInferno4Hazards } from './inferno-4';
import { buildInfernoTrack5, createInferno5Hazards } from './inferno-5';
import { buildInfernoTrack6, createInferno6Hazards } from './inferno-6';
import { buildInfernoTrack7, createInferno7Hazards } from './inferno-7';

export interface TrackEntry {
  builder: () => TrackGeometry;
  hazardsBuilder?: (track: TrackGeometry) => SurfaceHazard[];
}

export const PLANET_TRACK_ENTRIES: Record<PlanetType, readonly TrackEntry[]> = {
  chem6: [
    { builder: () => buildTrackFromSpec(CHEM6_1) },
    { builder: buildChem6Track2 },
    { builder: buildChem6Track3 },
    { builder: buildChem6Track4 },
  ],
  drakonis: [
    { builder: buildDrakonisTrack1, hazardsBuilder: createDrakonis1Hazards },
    { builder: buildDrakonisTrack2, hazardsBuilder: createDrakonis2Hazards },
    { builder: buildDrakonisTrack3, hazardsBuilder: createDrakonis3Hazards },
    { builder: buildDrakonisTrack4, hazardsBuilder: createDrakonis4Hazards },
    { builder: buildDrakonisTrack5, hazardsBuilder: createDrakonis5Hazards },
  ],
  bogmire: [
    { builder: buildBogmireTrack1, hazardsBuilder: createBogmire1Hazards },
    { builder: buildBogmireTrack2, hazardsBuilder: createBogmire2Hazards },
    { builder: buildBogmireTrack3, hazardsBuilder: createBogmire3Hazards },
    { builder: buildBogmireTrack4, hazardsBuilder: createBogmire4Hazards },
    { builder: buildBogmireTrack5, hazardsBuilder: createBogmire5Hazards },
    { builder: buildBogmireTrack6, hazardsBuilder: createBogmire6Hazards },
  ],
  newMojave: [
    { builder: buildNewMojaveTrack1, hazardsBuilder: createNewMojave1Hazards },
    { builder: buildNewMojaveTrack2, hazardsBuilder: createNewMojave2Hazards },
    { builder: buildNewMojaveTrack3, hazardsBuilder: createNewMojave3Hazards },
    { builder: buildNewMojaveTrack4, hazardsBuilder: createNewMojave4Hazards },
    { builder: buildNewMojaveTrack5, hazardsBuilder: createNewMojave5Hazards },
    { builder: buildNewMojaveTrack6, hazardsBuilder: createNewMojave6Hazards },
    { builder: buildNewMojaveTrack7, hazardsBuilder: createNewMojave7Hazards },
  ],
  nho: [
    { builder: buildNhoTrack1, hazardsBuilder: createNho1Hazards },
    { builder: buildNhoTrack2, hazardsBuilder: createNho2Hazards },
    { builder: buildNhoTrack3, hazardsBuilder: createNho3Hazards },
    { builder: buildNhoTrack4, hazardsBuilder: createNho4Hazards },
    { builder: buildNhoTrack5, hazardsBuilder: createNho5Hazards },
    { builder: buildNhoTrack6, hazardsBuilder: createNho6Hazards },
    { builder: buildNhoTrack7, hazardsBuilder: createNho7Hazards },
  ],
  inferno: [
    { builder: buildInfernoTrack1, hazardsBuilder: createInferno1Hazards },
    { builder: buildInfernoTrack2, hazardsBuilder: createInferno2Hazards },
    { builder: buildInfernoTrack3, hazardsBuilder: createInferno3Hazards },
    { builder: buildInfernoTrack4, hazardsBuilder: createInferno4Hazards },
    { builder: buildInfernoTrack5, hazardsBuilder: createInferno5Hazards },
    { builder: buildInfernoTrack6, hazardsBuilder: createInferno6Hazards },
    { builder: buildInfernoTrack7, hazardsBuilder: createInferno7Hazards },
  ],
};

/** Returns the track index (0-based) for a given 1-based race number in season order. */
export function getTrackIndexForRace(planet: PlanetType, raceNumber: number): number {
  const entries = PLANET_TRACK_ENTRIES[planet];
  return ((raceNumber - 1) % entries.length + entries.length) % entries.length;
}

/** Builds and returns the TrackGeometry for a given race number in the season. */
export function getTrackForRace(planet: PlanetType, raceNumber: number): TrackGeometry {
  const entries = PLANET_TRACK_ENTRIES[planet];
  const idx = getTrackIndexForRace(planet, raceNumber);
  const entry = entries[idx];
  if (!entry) throw new Error(`Invalid track entry for ${planet} race ${raceNumber}`);
  return enrichTrackWithSnesHills(entry.builder());
}

/** Builds and returns surface hazards for a given planet and track index, snapped to real road height. */
export function getHazardsForTrack(planet: PlanetType, trackIndex: number, track: TrackGeometry): SurfaceHazard[] {
  const entries = PLANET_TRACK_ENTRIES[planet];
  const entry = entries[trackIndex];
  const raw = entry?.hazardsBuilder ? entry.hazardsBuilder(track) : [];
  // Snap every authored hazard onto the real road surface (PLATEAU_BASE + smp.z) so none are buried underground
  const list: SurfaceHazard[] = raw.map((h) => {
    const proj = projectOnTrack(track, h.pos);
    const smp = track.samples[proj.index];
    return smp ? { ...h, z: PLATEAU_BASE + smp.z } : { ...h, z: Math.max(h.z, PLATEAU_BASE) };
  });

  if (track.samples.length <= 40) return list;
  let nextId = list.reduce((m, h) => Math.max(m, h.id), 200) + 1;

  // Place an iconic SNES Red Turbo Arrow on the approach straight before every jump gap!
  const nSmp = track.samples.length;
  for (let i = 1; i < nSmp; i++) {
    if (track.samples[i]!.gap && !track.samples[i - 1]!.gap) {
      const preIdx = (i - 28 + nSmp) % nSmp;
      const pre = track.samples[preIdx];
      if (pre && !pre.gap) {
        const hasNearTurbo = list.some(
          (h) => h.kind === 'turbo' && Math.hypot(h.pos.x - pre.pos.x, h.pos.y - pre.pos.y) < 14,
        );
        if (!hasNearTurbo) {
          list.push(createTurboArrow(nextId++, { x: pre.pos.x, y: pre.pos.y }, PLATEAU_BASE + pre.z, pre.heading));
        }
      }
    }
  }

  // Ensure every track has at least 2 iconic turbo arrows
  const turboCount = list.filter((h) => h.kind === 'turbo').length;
  if (turboCount < 2) {
    for (const frac of [0.22, 0.72]) {
      const smp = track.samples[Math.floor(track.samples.length * frac)];
      if (smp && !smp.gap) {
        list.push(createTurboArrow(nextId++, { x: smp.pos.x, y: smp.pos.y }, PLATEAU_BASE + smp.z, smp.heading));
      }
    }
  }

  // Enrich planet-signature hazards so every planet visibly showcases its iconic SNES obstacle
  const planetHazardKind: Partial<Record<PlanetType, SurfaceHazard['kind']>> = {
    drakonis: 'slime',
    bogmire: 'water',
    newMojave: 'oil',
    nho: 'snow',
    inferno: 'lava',
  };
  const sigKind = planetHazardKind[planet];
  if (sigKind) {
    const targetFracs = [0.14, 0.38, 0.62, 0.84];
    const latOffsets = [-2.2, 2.2, -2.0, 2.2];
    for (let i = 0; i < targetFracs.length; i++) {
      const smp = track.samples[Math.floor(track.samples.length * targetFracs[i]!)];
      if (!smp || smp.gap) continue;
      // Only add if no hazard of this signature kind already sits within 18 units
      const alreadyNear = list.some(
        (h) => h.kind === sigKind && Math.hypot(h.pos.x - smp.pos.x, h.pos.y - smp.pos.y) < 18,
      );
      if (alreadyNear) continue;
      const nx = -Math.sin(smp.heading);
      const ny = Math.cos(smp.heading);
      const lat = latOffsets[i % latOffsets.length]!;
      const pos = { x: smp.pos.x + nx * lat, y: smp.pos.y + ny * lat };
      const z = PLATEAU_BASE + smp.z;
      if (sigKind === 'slime') list.push(createSlimePuddle(nextId++, pos, z));
      else if (sigKind === 'water') list.push(createWaterPuddle(nextId++, pos, z));
      else if (sigKind === 'oil') list.push(createOilPuddle(nextId++, pos, z));
      else if (sigKind === 'snow') list.push(createSnowBank(nextId++, pos, z));
      else if (sigKind === 'lava') list.push(createLavaPool(nextId++, pos, z));
    }
    // Inferno also features treacherous reverse turbo arrows
    if (planet === 'inferno' && !list.some((h) => h.kind === 'reverse_turbo')) {
      const smp = track.samples[Math.floor(track.samples.length * 0.52)];
      if (smp && !smp.gap) {
        list.push(createReverseTurboArrow(nextId++, { x: smp.pos.x, y: smp.pos.y }, PLATEAU_BASE + smp.z, smp.heading));
      }
    }
    // Nho & Inferno feature iconic SNES Warp / Teleporter shortcut pads (entry -> exit 8% ahead)
    if ((planet === 'nho' || planet === 'inferno') && !list.some((h) => h.kind === 'warp')) {
      const entrySmp = track.samples[Math.floor(track.samples.length * 0.45)];
      const exitSmp = track.samples[Math.floor(track.samples.length * 0.53)];
      if (entrySmp && exitSmp && !entrySmp.gap && !exitSmp.gap) {
        const enx = -Math.sin(entrySmp.heading);
        const eny = Math.cos(entrySmp.heading);
        const entryPos = { x: entrySmp.pos.x + enx * 2.2, y: entrySmp.pos.y + eny * 2.2 };
        const exitPos = { x: exitSmp.pos.x, y: exitSmp.pos.y };
        const exitZ = PLATEAU_BASE + exitSmp.z;
        list.push(createWarpPad(nextId++, entryPos, PLATEAU_BASE + entrySmp.z, exitPos, exitZ, exitSmp.heading));
        list.push(createWarpPad(nextId++, exitPos, exitZ));
      }
    }
  }
  return list;
}

/** Builds all 36 tracks in the game. */
export function getAllTracks(): TrackGeometry[] {
  const all: TrackGeometry[] = [];
  const planets: PlanetType[] = ['chem6', 'drakonis', 'bogmire', 'newMojave', 'nho', 'inferno'];
  for (const p of planets) {
    for (const entry of PLANET_TRACK_ENTRIES[p]) {
      all.push(enrichTrackWithSnesHills(entry.builder()));
    }
  }
  return all;
}
