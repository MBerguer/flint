#!/usr/bin/env node
// Scans public/assets/custom-audio/{music,voice} and updates manifest.json for local custom audio packs.
import { readdirSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { join, extname, basename } from 'node:path';

const ROOT = join(process.cwd(), 'public/assets/custom-audio');
const AUDIO_EXTS = new Set(['.mp3', '.ogg', '.wav', '.m4a']);

function scanDir(sub) {
  const dir = join(ROOT, sub);
  if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
  const map = {};
  for (const file of readdirSync(dir)) {
    const ext = extname(file).toLowerCase();
    if (!AUDIO_EXTS.has(ext)) continue;
    const key = basename(file, ext).toLowerCase();
    map[key] = `/assets/custom-audio/${sub}/${file}`;
  }
  return map;
}

const manifest = {
  music: scanDir('music'),
  voice: scanDir('voice'),
};

writeFileSync(join(ROOT, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n', 'utf8');
console.log(
  `Indexed custom audio: ${Object.keys(manifest.music).length} music tracks, ${Object.keys(manifest.voice).length} voice clips.`,
);
