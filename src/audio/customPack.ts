// src/audio/customPack.ts - Optional local custom audio pack loader (music + announcer voice clips)

export interface CustomAudioManifest {
  music: Record<string, string>;
  voice: Record<string, string>;
}

const MANIFEST_URL = '/assets/custom-audio/manifest.json';

let manifest: CustomAudioManifest = { music: {}, voice: {} };
let loaded = false;
let musicEl: HTMLAudioElement | null = null;
let currentMusicUrl: string | null = null;

/** Loads `/assets/custom-audio/manifest.json` once in real browser sessions (silent no-op in tests/Node). */
export function initCustomAudioPack(): void {
  if (loaded || typeof window === 'undefined' || typeof fetch === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;
  loaded = true;
  void fetch(MANIFEST_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then((data: Partial<CustomAudioManifest> | null) => {
      if (!data) return;
      manifest = {
        music: data.music ?? {},
        voice: data.voice ?? {},
      };
    })
    .catch(() => { /* fallback silently to procedural synth */ });
}

export function getCustomMusicUrl(slot: string): string | null {
  return manifest.music[slot] ?? null;
}

export function getCustomTrackCount(): number {
  let maxTrack = 0;
  for (const key of Object.keys(manifest.music)) {
    const match = /^track-(\d+)$/.exec(key);
    if (match) {
      const n = Number(match[1]);
      if (n > maxTrack) maxTrack = n;
    }
  }
  return maxTrack;
}

export function playCustomMusic(slot: string, volume: number, muted: boolean): boolean {
  const url = getCustomMusicUrl(slot);
  if (!url || typeof Audio === 'undefined') {
    stopCustomMusic();
    return false;
  }
  if (!musicEl) {
    musicEl = new Audio();
    musicEl.loop = true;
  }
  if (currentMusicUrl !== url) {
    currentMusicUrl = url;
    musicEl.src = url;
  }
  musicEl.volume = muted ? 0 : Math.max(0, Math.min(1, volume));
  musicEl.muted = muted;
  if (musicEl.paused && !muted) {
    musicEl.play().catch(() => {});
  }
  return true;
}

export function updateCustomMusicState(volume: number, muted: boolean): void {
  if (!musicEl) return;
  musicEl.volume = muted ? 0 : Math.max(0, Math.min(1, volume));
  musicEl.muted = muted;
  if (muted && !musicEl.paused) musicEl.pause();
  else if (!muted && currentMusicUrl && musicEl.paused) musicEl.play().catch(() => {});
}

export function stopCustomMusic(): void {
  if (musicEl && !musicEl.paused) {
    musicEl.pause();
  }
}

function slugify(text: string): string {
  return text.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
}

function inferEventKey(phrase: string): string | undefined {
  const p = phrase.toLowerCase();
  if (p.includes('green flag') || p.includes('carnage')) return 'race_start';
  if (p.includes('last lap')) return 'last_lap';
  if (p.includes('first place') || p.includes('knock-out')) return 'finished';
  if (p.includes('second')) return 'second_place';
  if (p.includes('third')) return 'third_place';
  if (p.includes('hammered') || p.includes('wiped out')) return 'player_destroyed';
  if (p.includes('lights him up')) return 'rival_destroyed';
  if (p.includes('about to blow')) return 'about_to_blow';
  if (p.includes('wrong way')) return 'wrong_way';
  if (p.includes('jams into first')) return 'lap_lead';
  if (p.includes('spin out')) return 'spin_out';
  if (p.includes('launches')) return 'jump';
  if (p.includes('warp')) return 'nitro_boost';
  return undefined;
}

/** Plays a custom announcer clip by event key or phrase slug if present in the local pack. */
export function playCustomVoice(phrase: string, muted: boolean, volume = 0.9): boolean {
  if (muted || typeof Audio === 'undefined') return false;
  const inferred = inferEventKey(phrase);
  const url = manifest.voice[slugify(phrase)] ?? (inferred ? manifest.voice[inferred] : undefined);
  if (!url) return false;
  try {
    const clip = new Audio(url);
    clip.volume = Math.max(0, Math.min(1, volume));
    clip.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}
