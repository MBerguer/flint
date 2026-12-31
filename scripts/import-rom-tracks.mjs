// scripts/import-rom-tracks.mjs - Compiles exact 36-track ROM layouts, distances, crossings (flat X vs
// one-way cliff vs void gap), block elevations, obstacles, and planet palettes from rrr-boosty/extracted.

import fs from 'node:fs';
import path from 'node:path';

const EXTRACTED = '/Users/mberguer/src/rrr-boosty/extracted';
const REPO = '/Users/mberguer/src/flint-racer-antigravity';

const OUR_TRACKS = [
  ['chem6-1', 'Chem VI 1'], ['chem6-2', 'Chem VI 2'], ['chem6-3', 'Chem VI 3'], ['chem6-4', 'Chem VI 4'],
  ['drakonis-1', 'Drakonis 1'], ['drakonis-2', 'Drakonis 2'], ['drakonis-3', 'Drakonis 3'], ['drakonis-4', 'Drakonis 4'], ['drakonis-5', 'Drakonis 5'],
  ['bogmire-1', 'Bogmire 1'], ['bogmire-2', 'Bogmire 2'], ['bogmire-3', 'Bogmire 3'], ['bogmire-4', 'Bogmire 4'], ['bogmire-5', 'Bogmire 5'], ['bogmire-6', 'Bogmire 6'],
  ['newMojave-1', 'New Mojave 1'], ['newMojave-2', 'New Mojave 2'], ['newMojave-3', 'New Mojave 3'], ['newMojave-4', 'New Mojave 4'], ['newMojave-5', 'New Mojave 5'], ['newMojave-6', 'New Mojave 6'], ['newMojave-7', 'New Mojave 7'],
  ['nho-1', 'N.H.O. 1'], ['nho-2', 'N.H.O. 2'], ['nho-3', 'N.H.O. 3'], ['nho-4', 'N.H.O. 4'], ['nho-5', 'N.H.O. 5'], ['nho-6', 'N.H.O. 6'], ['nho-7', 'N.H.O. 7'],
  ['inferno-1', 'Inferno 1'], ['inferno-2', 'Inferno 2'], ['inferno-3', 'Inferno 3'], ['inferno-4', 'Inferno 4'], ['inferno-5', 'Inferno 5'], ['inferno-6', 'Inferno 6'], ['inferno-7', 'Inferno 7'],
];

const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
const HEADING = { E: 0, N: 90, W: 180, S: 270 };
const TURN_LEFT = { E: 'N', N: 'W', W: 'S', S: 'E' };

function exits(btype, d) {
  // Enforce exact ROM one-way jump directions: hJump ALWAYS jumps E, vJump ALWAYS jumps S
  if (btype === 'hJump') return d === 'E' ? ['E'] : [];
  if (btype === 'vJump') return d === 'S' ? ['S'] : [];
  if (['h', 'hStart', 'border_right'].includes(btype)) return ['E', 'W'].includes(d) ? [d] : [];
  if (['v', 'vStart', 'border_down'].includes(btype)) return ['N', 'S'].includes(d) ? [d] : [];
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
  if (tmap[btype]) {
    const sides = tmap[btype].filter((s) => s !== OPP[d]);
    return sides.includes(d) ? [d, ...sides.filter((s) => s !== d)] : sides;
  }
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
    const pathArr = [{ block: sb, inDir: initD, outDir: initD, jumpedGap: false }];

    function dfs(c, r, d) {
      if (pathArr.length > 70) return;
      const b = grid.get(`${c},${r}`);
      if (!b) return;
      for (const nd of exits(b.type, d)) {
        const [dx, dy] = DIRS[nd];
        let nc = c + dx;
        let nr = r + dy;
        let jumpedGap = false;
        const nextB = grid.get(`${nc},${nr}`);
        if (!nextB || nextB.type.startsWith('border_')) {
          const jumpB = grid.get(`${nc + dx},${nr + dy}`);
          if (jumpB && !jumpB.type.startsWith('border_')) {
            nc += dx;
            nr += dy;
            jumpedGap = true;
          } else {
            continue;
          }
        }
        const edge = `${c},${r},${nd}`;
        if (used.has(edge)) continue;
        const cur = pathArr[pathArr.length - 1];
        cur.outDir = nd;
        cur.jumpedGap = jumpedGap;
        if (nc === sb.col && nr === sb.row && nd === initD && pathArr.length >= 8) {
          const uniq = new Set(pathArr.map((p) => `${p.block.col},${p.block.row}`)).size;
          if (!best || uniq > best.uniq) best = { uniq, initD, sb, path: pathArr.map((x) => ({ ...x })) };
          continue;
        }
        used.add(edge);
        pathArr.push({ block: grid.get(`${nc},${nr}`), inDir: nd, outDir: nd, jumpedGap: false });
        dfs(nc, nr, nd);
        pathArr.pop();
        used.delete(edge);
        if (best && best.uniq >= roadCount) return;
      }
    }
    dfs(sb.col, sb.row, initD);
    if (best && best.uniq >= roadCount) break;
  }
  return best;
}

const ALT_BRANCHES = {
  'bogmire-2': { start: { row: 1, col: 2, heading: 270 }, steps: 'SSLSSSS' },
  'newMojave-1': { start: { row: 2, col: 1, heading: 0 }, steps: 'SLS' },
  'inferno-4': { start: { row: 3, col: 4, heading: 270 }, steps: 'SRSSS' },
};

const rom = JSON.parse(fs.readFileSync(path.join(EXTRACTED, 'tracks/all_tracks.json'), 'utf8')).tracks;
const SAMPLES = 32;
const entries = [];

for (let i = 0; i < OUR_TRACKS.length; i++) {
  const [id, name] = OUR_TRACKS[i];
  const t = rom[i];
  const walked = walkTrack(t);
  if (!walked) throw new Error(`Failed to walk ROM track ${id}`);
  const { path: loop, initD, sb } = walked;
  const startH = loop[0].block.heights?.[0] ?? 0;

  // Encode exact ROM tile sequence:
  // S = straight (1 tile), L = left 90° turn (1 tile), R = right 90° turn (1 tile),
  // G = jump over 1-tile gap (2 tiles total: jump block + gap cell),
  // C = one-way cliff launch block (1 tile, right before T_Junction crossing),
  // X = flat 4-way crossroads (1 tile)
  let steps = '';
  const denseH = [];
  const hazards = [];
  let tileCursor = 0;
  const totalTiles = loop.reduce((acc, p) => acc + (p.jumpedGap ? 2 : 1), 0);

  for (let k = 0; k < loop.length; k++) {
    const { block, inDir, outDir, jumpedGap } = loop[k];
    const nextBlock = loop[(k + 1) % loop.length].block;
    let code = 'S';
    if (inDir !== outDir) {
      code = TURN_LEFT[inDir] === outDir ? 'L' : 'R';
    } else if (jumpedGap) {
      code = 'G';
    } else if ((block.type === 'hJump' || block.type === 'vJump') && nextBlock.type.startsWith('T_Junction')) {
      code = 'C';
    } else if (block.type === 'crossroads') {
      code = 'X';
    }
    steps += code;

    const hs = block.heights ?? [0, 0, 0, 0, 0, 0, 0];
    const ordered = (inDir === 'W' || inDir === 'N') ? [...hs].reverse() : hs;
    for (let s = 0; s < 6; s++) denseH.push(ordered[s] - startH);
    if (jumpedGap) {
      for (let s = 0; s < 6; s++) denseH.push(0);
    }

    if (block.obstacle) {
      const frac = +((tileCursor + 0.5) / totalTiles).toFixed(3);
      const pos = block.obstacle.pos;
      const lane = pos === 'leftOrDown' ? -1 : pos === 'rightOrUp' ? 1 : 0;
      const kind = block.obstacle.type === 'puddle' ? 'puddle' : 'turbo';
      hazards.push({ frac, lane, kind });
    }
    tileCursor += jumpedGap ? 2 : 1;
  }

  const profile = [];
  for (let s = 0; s < SAMPLES; s++) {
    const idx = Math.floor((s / SAMPLES) * denseH.length);
    profile.push(denseH[idx] ?? 0);
  }
  profile[0] = 0;

  entries.push({
    id,
    name,
    romTrack: t.rom_track_number,
    blockCount: t.road_block_count,
    lengthM: +t.approx_track_length_m.toFixed(1),
    startRow: sb.row,
    startCol: sb.col,
    startHeading: HEADING[initD],
    steps,
    profile,
    hazards,
  });
}

// Write src/data/tracks/romData.ts
const lines = [
  '// src/data/tracks/romData.ts - Ground-truth ROM layouts, constants, 32-pt elevations & obstacle lanes',
  '// Generated by scripts/import-rom-tracks.mjs from Rock n\' Roll Racing ROM (all_tracks.json + RRR_Info.cs + Obstacle.cs)',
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
  'export interface RomAltBranchSpec {',
  '  readonly start: { readonly row: number; readonly col: number; readonly heading: number };',
  '  readonly steps: string;',
  '}',
  '',
  'export interface RomTrackMeta {',
  '  readonly name: string;',
  '  readonly romTrack: number;',
  '  readonly blockCount: number;',
  '  readonly lengthM: number;',
  '  readonly start: { readonly row: number; readonly col: number; readonly heading: number };',
  '  /** Exact ROM tile sequence: S=straight, L/R=90deg turn, G=2-tile jump gap, C=cliff launch, X=flat crossroads. */',
  '  readonly steps: string;',
  '  /** Optional ROM T-Junction shortcut branch (bogmire-2, newMojave-1, inferno-4). */',
  '  readonly altBranch?: RomAltBranchSpec;',
  '  /** 32 evenly-spaced elevation deltas (ROM height units, relative to start line). */',
  '  readonly elev: readonly number[];',
  '  /** Exact ROM obstacle placements along the loop. */',
  '  readonly hazards: readonly RomHazardSpec[];',
  '}',
  '',
  'export const ROM_TRACK_META: Record<string, RomTrackMeta> = {',
];

for (const e of entries) {
  const hzTyped = e.hazards
    .map((h) => `{ frac: ${h.frac}, lane: ${h.lane}, kind: '${h.kind}' }`)
    .join(', ');
  const alt = ALT_BRANCHES[e.id];
  const altStr = alt
    ? `, altBranch: { start: { row: ${alt.start.row}, col: ${alt.start.col}, heading: ${alt.start.heading} }, steps: '${alt.steps}' }`
    : '';
  lines.push(
    `  '${e.id}': { name: '${e.name}', romTrack: ${e.romTrack}, blockCount: ${e.blockCount}, lengthM: ${e.lengthM}, start: { row: ${e.startRow}, col: ${e.startCol}, heading: ${e.startHeading} }, steps: '${e.steps}'${altStr}, elev: [${e.profile.join(',')}], hazards: [${hzTyped}] },`,
  );
}
lines.push('};', '');

fs.writeFileSync(path.join(REPO, 'src/data/tracks/romData.ts'), lines.join('\n'));
console.log(`Wrote src/data/tracks/romData.ts (${lines.length} lines)`);

// Keep src/data/romPalettes.ts up to date
const pal = JSON.parse(fs.readFileSync(path.join(EXTRACTED, 'palettes/palettes.json'), 'utf8'));
const toHex = ([r, g, b]) => '0x' + [r, g, b].map((c) => c.toString(16).padStart(2, '0')).join('');
const mapName = {
  'Chem VI': 'chem6', Drakonis: 'drakonis', Bogmire: 'bogmire',
  'New Mojave': 'newMojave', NHO: 'nho', Inferno: 'inferno',
};
const palLines = [
  '// src/data/romPalettes.ts - Authentic 6-planet ROM palette swatches (from palettes.json)',
  '',
  "import type { PlanetType } from '../sim/championship';",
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
