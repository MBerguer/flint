// scripts/import-rom-tracks.mjs - Extracts exact ROM elevation profiles, obstacles, and planet palettes
// from /Users/mberguer/src/rrr-boosty/extracted/ into src/data/tracks/romData.ts and src/data/romPalettes.ts.

import fs from 'node:fs';
import path from 'node:path';

const EXTRACTED = '/Users/mberguer/src/rrr-boosty/extracted';
const REPO = '/Users/mberguer/src/flint-racer-antigravity';

const OUR_IDS = [
  'chem6-1', 'chem6-2', 'chem6-3', 'chem6-4',
  'drakonis-1', 'drakonis-2', 'drakonis-3', 'drakonis-4', 'drakonis-5',
  'bogmire-1', 'bogmire-2', 'bogmire-3', 'bogmire-4', 'bogmire-5', 'bogmire-6',
  'newMojave-1', 'newMojave-2', 'newMojave-3', 'newMojave-4', 'newMojave-5', 'newMojave-6', 'newMojave-7',
  'nho-1', 'nho-2', 'nho-3', 'nho-4', 'nho-5', 'nho-6', 'nho-7',
  'inferno-1', 'inferno-2', 'inferno-3', 'inferno-4', 'inferno-5', 'inferno-6', 'inferno-7',
];

const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };

function exits(btype, d) {
  if (['h', 'hStart', 'hJump', 'border_right'].includes(btype)) return ['E', 'W'].includes(d) ? [d] : [];
  if (['v', 'vStart', 'vJump', 'border_down'].includes(btype)) return ['N', 'S'].includes(d) ? [d] : [];
  if (btype === 'crossroads') return [d];
  if (btype === 'turnDR') return d === 'N' ? ['E'] : d === 'W' ? ['S'] : [];
  if (btype === 'turnLD') return d === 'N' ? ['W'] : d === 'E' ? ['S'] : [];
  if (btype === 'turnLU') return d === 'S' ? ['W'] : d === 'E' ? ['N'] : [];
  if (btype === 'turnUR') return d === 'S' ? ['E'] : d === 'W' ? ['N'] : [];
  const tmap = {
    T_JunctionU: ['W', 'E', 'N'],
    T_JunctionD: ['W', 'E', 'S'],
    T_JunctionL: ['N', 'S', 'W'],
    T_JunctionR: ['N', 'S', 'E'],
  };
  if (tmap[btype]) return tmap[btype].filter((s) => s !== OPP[d]);
  return [];
}

function walkTrack(t) {
  const grid = new Map(t.blocks.map((b) => [`${b.col},${b.row}`, b]));
  const sb = t.blocks.find((b) => b.type === 'hStart' || b.type === 'vStart');
  const roadCount = t.blocks.filter((b) => !b.type.startsWith('border_')).length;
  const initDirs = sb.type === 'vStart' ? ['N', 'S'] : ['W', 'E'];
  let best = null;

  for (const initD of initDirs) {
    const used = new Set();
    const pathArr = [{ block: sb, dir: initD }];

    function dfs(c, r, d) {
      if (pathArr.length > 70) return;
      const b = grid.get(`${c},${r}`);
      if (!b) return;
      for (const nd of exits(b.type, d)) {
        const [dx, dy] = DIRS[nd];
        let nc = c + dx;
        let nr = r + dy;
        const nextB = grid.get(`${nc},${nr}`);
        if (!nextB || nextB.type.startsWith('border_')) {
          const jumpB = grid.get(`${nc + dx},${nr + dy}`);
          if (jumpB && !jumpB.type.startsWith('border_')) {
            nc += dx;
            nr += dy;
          } else {
            continue;
          }
        }
        const edge = `${c},${r},${nd}`;
        if (used.has(edge)) continue;
        if (nc === sb.col && nr === sb.row && nd === initD && pathArr.length >= 8) {
          const uniq = new Set(pathArr.map((p) => `${p.block.col},${p.block.row}`)).size;
          if (!best || uniq > best.uniq) best = { uniq, path: [...pathArr] };
          continue;
        }
        used.add(edge);
        pathArr.push({ block: grid.get(`${nc},${nr}`), dir: nd });
        dfs(nc, nr, nd);
        pathArr.pop();
        used.delete(edge);
        if (best && best.uniq >= roadCount) return;
      }
    }
    dfs(sb.col, sb.row, initD);
    if (best && best.uniq >= roadCount) break;
  }
  return best.path;
}

const rom = JSON.parse(fs.readFileSync(path.join(EXTRACTED, 'tracks/all_tracks.json'), 'utf8')).tracks;
const SAMPLES = 32;
const entries = [];

for (let i = 0; i < OUR_IDS.length; i++) {
  const id = OUR_IDS[i];
  const t = rom[i];
  const loop = walkTrack(t);
  const startH = loop[0].block.heights?.[0] ?? 0;

  // Flatten 7-point height profile along the ordered loop (reversing block heights when driving W or N)
  const denseH = [];
  const hazards = [];
  for (let k = 0; k < loop.length; k++) {
    const { block, dir } = loop[k];
    const hs = block.heights ?? [0, 0, 0, 0, 0, 0, 0];
    const ordered = (dir === 'W' || dir === 'N') ? [...hs].reverse() : hs;
    for (let s = 0; s < 6; s++) denseH.push(ordered[s] - startH);

    if (block.obstacle) {
      const frac = +((k + 0.5) / loop.length).toFixed(3);
      const pos = block.obstacle.pos;
      const lane = pos === 'leftOrDown' ? -1 : pos === 'rightOrUp' ? 1 : 0;
      const kind = block.obstacle.type === 'puddle' ? 'puddle' : 'turbo';
      hazards.push({ frac, lane, kind });
    }
  }

  // Resample denseH to 32 points with start/end anchored at 0
  const profile = [];
  for (let s = 0; s < SAMPLES; s++) {
    const idx = Math.floor((s / SAMPLES) * denseH.length);
    profile.push(denseH[idx] ?? 0);
  }
  profile[0] = 0;

  entries.push({
    id,
    romTrack: t.rom_track_number,
    blockCount: t.road_block_count,
    lengthM: +t.approx_track_length_m.toFixed(1),
    profile,
    hazards,
  });
}

// Write src/data/tracks/romData.ts
const lines = [
  '// src/data/tracks/romData.ts - Ground-truth ROM track constants, 32-pt elevation profiles & obstacle lanes',
  '// Extracted from Rock n\' Roll Racing ROM (all_tracks.json + RRR_Info.cs + Obstacle.cs)',
  '',
  'export const ROM_CONSTANTS = {',
  '  /** Exact ROM center-to-center block spacing in meters (8 * 4 * 6 * sqrt(2) * 0.1). */',
  '  BLOCK_SIZE_M: 27.1529004,',
  '  /** ROM pixel-to-meter scale. */',
  '  PIXEL_SCALE_M: 0.1,',
  '  /** Opposite cathetus factor for isometric height projection. */',
  '  CATHETUS: 1.032795558988,',
  '  /** ROM isometric camera pitch in degrees (arcsin(0.25)). */',
  '  CAM_ANGLE_DEG: 14.47751218593,',
  '  /** Height of 1 ROM elevation unit in meters (0.8 * CATHETUS). */',
  '  HEIGHT_STEP_M: 0.826236447,',
  '  /** Lateral lane offset in meters for leftOrDown / rightOrUp obstacles (Obstacle.cs). */',
  '  OBSTACLE_LATERAL_M: 6.75,',
  '} as const;',
  '',
  'export interface RomHazardSpec {',
  '  readonly frac: number;',
  '  /** -1 = leftOrDown, 0 = center, +1 = rightOrUp */',
  '  readonly lane: -1 | 0 | 1;',
  "  readonly kind: 'puddle' | 'turbo';",
  '}',
  '',
  'export interface RomTrackMeta {',
  '  readonly romTrack: number;',
  '  readonly blockCount: number;',
  '  readonly lengthM: number;',
  '  /** 32 evenly-spaced elevation deltas (ROM height units, relative to start line). */',
  '  readonly elev: readonly number[];',
  '  /** Exact ROM obstacle placements along the loop. */',
  '  readonly hazards: readonly RomHazardSpec[];',
  '}',
  '',
  'export const ROM_TRACK_META: Record<string, RomTrackMeta> = {',
];

for (const e of entries) {
  const hz = e.hazards.map((h) => `{f:${h.frac},l:${h.lane},k:'${h.kind}'}`).join(',');
  // Compact tuple format keeps file well under 400 lines
  const hzTyped = e.hazards
    .map((h) => `{ frac: ${h.frac}, lane: ${h.lane}, kind: '${h.kind}' }`)
    .join(', ');
  lines.push(
    `  '${e.id}': { romTrack: ${e.romTrack}, blockCount: ${e.blockCount}, lengthM: ${e.lengthM}, elev: [${e.profile.join(',')}], hazards: [${hzTyped}] },`,
  );
  void hz;
}
lines.push('};', '');

fs.writeFileSync(path.join(REPO, 'src/data/tracks/romData.ts'), lines.join('\n'));
console.log(`Wrote src/data/tracks/romData.ts (${lines.length} lines)`);

// Write src/data/romPalettes.ts
const pal = JSON.parse(fs.readFileSync(path.join(EXTRACTED, 'palettes/palettes.json'), 'utf8'));
const toHex = ([r, g, b]) => '0x' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
const mapName = {
  'Chem VI': 'chem6',
  Drakonis: 'drakonis',
  Bogmire: 'bogmire',
  'New Mojave': 'newMojave',
  NHO: 'nho',
  Inferno: 'inferno',
};
const palLines = [
  '// src/data/romPalettes.ts - Authentic 6-planet ROM palette swatches (from palettes.json)',
  '',
  'import type { PlanetType } from \'../sim/championship\';',
  '',
  'export interface RomPlanetPalette {',
  '  readonly planetId: number;',
  '  readonly animFrames: number;',
  '  /** Primary 16-color ROM palette (frame 0) in 0xRRGGBB. */',
  '  readonly colors: readonly number[];',
  '}',
  '',
  'export const ROM_PLANET_PALETTES: Record<PlanetType, RomPlanetPalette> = {',
];
for (const [k, v] of Object.entries(pal)) {
  const key = mapName[k];
  if (!key) continue;
  const hexes = v.palette_main_frame0.slice(0, 16).map(toHex).join(', ');
  palLines.push(`  ${key}: { planetId: ${v.planet_id}, animFrames: ${v.frames}, colors: [${hexes}] },`);
}
palLines.push('};', '');

fs.writeFileSync(path.join(REPO, 'src/data/romPalettes.ts'), palLines.join('\n'));
console.log(`Wrote src/data/romPalettes.ts (${palLines.length} lines)`);
