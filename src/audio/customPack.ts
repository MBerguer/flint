// src/audio/customPack.ts - Royalty-free CC0 Rock/Metal soundtrack + optional local/runtime custom track interleaving

export interface CustomAudioManifest {
  music: Record<string, string>;
  voice: Record<string, string>;
}

export interface PlaylistTrack {
  title: string;
  url: string;
  source: 'royalty-free' | 'custom';
}

export const ROYALTY_FREE_TRACKS: readonly PlaylistTrack[] = [
  { title: 'SILVER BULLET (CC0)', url: '/assets/audio/music/01_silver_bullet.mp3', source: 'royalty-free' },
  { title: 'METAL OVERDRIVE (CC0)', url: '/assets/audio/music/02_metal_energetic.mp3', source: 'royalty-free' },
  { title: 'ARCADE METAL CLIMAX (CC0)', url: '/assets/audio/music/03_arcade_metal.mp3', source: 'royalty-free' },
  { title: 'SYMPHONIC METAL (CC0)', url: '/assets/audio/music/04_symphonic_metal.mp3', source: 'royalty-free' },
  { title: 'HEAVY METAL RAMPAGE (CC0)', url: '/assets/audio/music/05_heavy_metal_rampage.mp3', source: 'royalty-free' },
  { title: 'FIGHT FOR METAL (CC0)', url: '/assets/audio/music/06_fight_rock_metal.mp3', source: 'royalty-free' },
];

const CUSTOM_MANIFEST_URL = '/assets/custom-audio/manifest.json';

let manifest: CustomAudioManifest = { music: {}, voice: {} };
let localCustomTracks: PlaylistTrack[] = [];
let runtimeCustomTracks: PlaylistTrack[] = [];
let loaded = false;
let musicEl: HTMLAudioElement | null = null;
let currentMusicUrl: string | null = null;

/** Interleaves custom tracks 1-by-1 with royalty-free tracks; returns only royalty-free when custom is empty. */
export function interleaveTracks(
  custom: readonly PlaylistTrack[],
  royaltyFree: readonly PlaylistTrack[],
): PlaylistTrack[] {
  if (custom.length === 0) return [...royaltyFree];
  const out: PlaylistTrack[] = [];
  const maxLen = Math.max(custom.length, royaltyFree.length);
  for (let i = 0; i < maxLen; i++) {
    if (i < custom.length) out.push(custom[i]!);
    if (i < royaltyFree.length) out.push(royaltyFree[i]!);
  }
  return out;
}

function titleFromFilename(name: string): string {
  return name.replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim().toUpperCase() || 'CUSTOM TRACK';
}

/** Loads optional `/assets/custom-audio/manifest.json` once in real browser sessions (silent no-op in tests/Node). */
export function initCustomAudioPack(): void {
  if (loaded || typeof window === 'undefined' || typeof fetch === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;
  loaded = true;
  void fetch(CUSTOM_MANIFEST_URL)
    .then((r) => (r.ok ? r.json() : null))
    .then((data: Partial<CustomAudioManifest> | null) => {
      if (!data) return;
      manifest = { music: data.music ?? {}, voice: data.voice ?? {} };
      const parsed: PlaylistTrack[] = [];
      const keys = Object.keys(manifest.music)
        .filter((k) => /^track-\d+$/.test(k))
        .sort((a, b) => Number(a.slice(6)) - Number(b.slice(6)));
      for (const k of keys) {
        const url = manifest.music[k]!;
        const fname = url.split('/').pop() ?? k;
        parsed.push({ title: titleFromFilename(fname), url, source: 'custom' });
      }
      localCustomTracks = parsed;
    })
    .catch(() => {});
}

/** Adds user-selected local audio files (MP3/OGG/WAV) at runtime to interleave with the CC0 soundtrack. */
export function addRuntimeCustomTracks(files: FileList | readonly File[]): number {
  const list = Array.from(files);
  for (const file of list) {
    const url = URL.createObjectURL(file);
    runtimeCustomTracks.push({ title: titleFromFilename(file.name), url, source: 'custom' });
  }
  return runtimeCustomTracks.length;
}

export function clearRuntimeCustomTracks(): void {
  for (const t of runtimeCustomTracks) {
    if (t.url.startsWith('blob:')) URL.revokeObjectURL(t.url);
  }
  runtimeCustomTracks = [];
}

export function getActivePlaylist(): PlaylistTrack[] {
  const custom = [...runtimeCustomTracks, ...localCustomTracks];
  return interleaveTracks(custom, ROYALTY_FREE_TRACKS);
}

export function getCustomTrackCount(): number {
  return getActivePlaylist().length;
}

export function getPlaylistTrackTitle(index: number): string | null {
  const list = getActivePlaylist();
  if (list.length === 0) return null;
  return list[((index % list.length) + list.length) % list.length]!.title;
}

export function getCustomMusicUrl(slot: string): string | null {
  if (slot === 'menu') {
    return manifest.music.menu ?? ROYALTY_FREE_TRACKS[0]?.url ?? null;
  }
  const match = /^track-(\d+)$/.exec(slot);
  if (match) {
    const idx = Math.max(0, Number(match[1]) - 1);
    const list = getActivePlaylist();
    return list[idx % list.length]?.url ?? null;
  }
  return manifest.music[slot] ?? null;
}

export function playCustomMusic(slot: string, volume: number, muted: boolean): boolean {
  if (typeof navigator !== 'undefined' && navigator.webdriver) return false;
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
