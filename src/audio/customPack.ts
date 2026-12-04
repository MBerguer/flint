// src/audio/customPack.ts - Royalty-free CC0 + custom playlist with anti-repeat deck shuffle & smooth fade transitions

export interface CustomAudioManifest {
  music: Record<string, string>;
  voice: Record<string, string>;
}

export interface PlaylistTrack {
  title: string;
  url: string;
  source: 'royalty-free' | 'custom';
}

/** Original SNES Rock n' Roll Racing (1993) shipped with 5 rock songs (see docs/RESEARCH.md §7.2). */
export const ORIGINAL_TRACK_COUNT = 5;

/**
 * Public-domain CC0 rock/metal tracks bundled in the repo.
 * Index 0 is always the fixed punchy signature opener when no custom tracks are loaded.
 */
export const ROYALTY_FREE_TRACKS: readonly PlaylistTrack[] = [
  { title: 'FIGHT FOR METAL (CC0)', url: '/assets/audio/music/06_fight_rock_metal.mp3', source: 'royalty-free' },
  { title: 'SILVER BULLET (CC0)', url: '/assets/audio/music/01_silver_bullet.mp3', source: 'royalty-free' },
  { title: 'METAL OVERDRIVE (CC0)', url: '/assets/audio/music/02_metal_energetic.mp3', source: 'royalty-free' },
  { title: 'ARCADE METAL CLIMAX (CC0)', url: '/assets/audio/music/03_arcade_metal.mp3', source: 'royalty-free' },
  { title: 'SYMPHONIC METAL (CC0)', url: '/assets/audio/music/04_symphonic_metal.mp3', source: 'royalty-free' },
  { title: 'HEAVY METAL RAMPAGE (CC0)', url: '/assets/audio/music/05_heavy_metal_rampage.mp3', source: 'royalty-free' },
];

const LOCAL_MANIFEST_URL = '/assets/custom-audio/manifest.local.json';
const CUSTOM_MANIFEST_URL = '/assets/custom-audio/manifest.json';
const RECENT_TRACKS_KEY = 'flint_racer_recent_tracks';
const RECENT_MAX = 15;

let manifest: CustomAudioManifest = { music: {}, voice: {} };
let localCustomTracks: PlaylistTrack[] = [];
let runtimeCustomTracks: PlaylistTrack[] = [];
let cachedPlaylist: PlaylistTrack[] | null = null;
let loaded = false;
let musicEl: HTMLAudioElement | null = null;
let voiceEl: HTMLAudioElement | null = null;
let currentMusicUrl: string | null = null;
let currentSlot: string | null = null;
let wantMusicPlaying = false;
let fadeRafId: number | null = null;
let targetVolume = 0.5;
let onTrackEndedCb: (() => void) | null = null;

function loadRecentUrls(): string[] {
  try {
    if (typeof localStorage === 'undefined') return [];
    const raw = localStorage.getItem(RECENT_TRACKS_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function recordRecentUrl(url: string): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const prev = loadRecentUrls().filter((u) => u !== url);
    prev.unshift(url);
    const limit = Math.min(RECENT_MAX, Math.max(3, Math.floor(getActivePlaylist().length / 2)));
    localStorage.setItem(RECENT_TRACKS_KEY, JSON.stringify(prev.slice(0, limit)));
  } catch { /* ignore storage restrictions */ }
}

function shuffleArray<T>(arr: T[], rng: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j]!, arr[i]!];
  }
  return arr;
}

/**
 * Builds the active playlist with a consistent signature opener (index 0) and anti-repeat shuffled deck:
 * - custom.length >= ORIGINAL_TRACK_COUNT (5): plays ONLY custom tracks (0 royalty-free), looping over all of them.
 * - 0 < custom.length < ORIGINAL_TRACK_COUNT: custom tracks + CC0 royalty-free tracks padded to ORIGINAL_TRACK_COUNT.
 * - custom.length === 0: all CC0 royalty-free tracks.
 * Tracks heard recently are placed at the back of the shuffled deck so they don't repeat across recent races/sessions.
 */
export function buildPlaylist(
  custom: readonly PlaylistTrack[],
  royaltyFree: readonly PlaylistTrack[],
  rng: () => number = Math.random,
  recentUrls: readonly string[] = [],
): PlaylistTrack[] {
  let pool: PlaylistTrack[];
  if (custom.length >= ORIGINAL_TRACK_COUNT) {
    pool = [...custom];
  } else if (custom.length > 0) {
    const needed = Math.max(0, ORIGINAL_TRACK_COUNT - custom.length);
    pool = [...custom, ...royaltyFree.slice(0, needed)];
  } else {
    pool = [...royaltyFree];
  }
  if (pool.length <= 2) return pool;
  const [opener, ...rest] = pool;
  const recentSet = new Set(recentUrls);
  const fresh = shuffleArray(rest.filter((t) => !recentSet.has(t.url)), rng);
  const recent = shuffleArray(rest.filter((t) => recentSet.has(t.url)), rng);
  return [opener!, ...fresh, ...recent];
}

function rebuildActivePlaylist(): PlaylistTrack[] {
  const custom = [...runtimeCustomTracks, ...localCustomTracks];
  cachedPlaylist = buildPlaylist(custom, ROYALTY_FREE_TRACKS, Math.random, loadRecentUrls());
  return cachedPlaylist;
}

function titleFromFilename(name: string): string {
  return decodeURIComponent(name).replace(/\.[^/.]+$/, '').replace(/[_-]+/g, ' ').trim().toUpperCase() || 'CUSTOM TRACK';
}

function cancelFade(): void {
  if (fadeRafId !== null && typeof cancelAnimationFrame === 'function') {
    cancelAnimationFrame(fadeRafId);
    fadeRafId = null;
  }
}

function rampVolume(from: number, to: number, durationMs: number, onDone?: () => void): void {
  cancelFade();
  if (!musicEl || durationMs <= 0 || typeof requestAnimationFrame !== 'function') {
    if (musicEl) musicEl.volume = Math.max(0, Math.min(1, to));
    onDone?.();
    return;
  }
  const start = performance.now();
  const step = (now: number) => {
    if (!musicEl) { fadeRafId = null; return; }
    const t = Math.min(1, (now - start) / durationMs);
    musicEl.volume = Math.max(0, Math.min(1, from + (to - from) * t));
    if (t < 1) {
      fadeRafId = requestAnimationFrame(step);
    } else {
      fadeRafId = null;
      onDone?.();
    }
  };
  fadeRafId = requestAnimationFrame(step);
}

function applyManifest(data: Partial<CustomAudioManifest>): void {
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
  rebuildActivePlaylist();
  if (musicEl && currentSlot) {
    const nextUrl = getCustomMusicUrl(currentSlot);
    if (nextUrl && nextUrl !== currentMusicUrl) {
      currentMusicUrl = nextUrl;
      musicEl.src = nextUrl;
      musicEl.loop = currentSlot === 'menu' || getActivePlaylist().length <= 1;
      if (wantMusicPlaying && !musicEl.muted) musicEl.play().catch(() => {});
    }
  }
}

/** Loads optional gitignored `manifest.local.json` first, falling back to `manifest.json` (no-op in tests/Node). */
export function initCustomAudioPack(): void {
  if (loaded || typeof window === 'undefined' || typeof fetch === 'undefined') return;
  if (typeof navigator !== 'undefined' && navigator.webdriver) return;
  loaded = true;
  const loadJson = (url: string) => fetch(url).then((r) => (r.ok ? (r.json() as Promise<Partial<CustomAudioManifest>>) : null));
  void loadJson(LOCAL_MANIFEST_URL)
    .then((local) => (local && Object.keys(local.music ?? {}).length > 0 ? local : loadJson(CUSTOM_MANIFEST_URL)))
    .then((data) => { if (data) applyManifest(data); })
    .catch(() => {});
}

export function setOnTrackEnded(cb: (() => void) | null): void {
  onTrackEndedCb = cb;
}

export function addRuntimeCustomTracks(files: FileList | readonly File[]): number {
  for (const file of Array.from(files)) {
    runtimeCustomTracks.push({ title: titleFromFilename(file.name), url: URL.createObjectURL(file), source: 'custom' });
  }
  rebuildActivePlaylist();
  return runtimeCustomTracks.length;
}

export function clearRuntimeCustomTracks(): void {
  for (const t of runtimeCustomTracks) {
    if (t.url.startsWith('blob:')) URL.revokeObjectURL(t.url);
  }
  runtimeCustomTracks = [];
  rebuildActivePlaylist();
}

export function getActivePlaylist(): PlaylistTrack[] {
  return cachedPlaylist ?? rebuildActivePlaylist();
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
  const list = getActivePlaylist();
  if (slot === 'menu') return manifest.music.menu ?? list[0]?.url ?? null;
  const match = /^track-(\d+)$/.exec(slot);
  if (match) {
    const idx = Math.max(0, Number(match[1]) - 1);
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
  currentSlot = slot;
  wantMusicPlaying = !muted;
  targetVolume = Math.max(0, Math.min(1, volume));
  if (!musicEl) {
    musicEl = new Audio();
    musicEl.preload = 'auto';
    musicEl.onended = () => { onTrackEndedCb?.(); };
  }
  const loop = slot === 'menu' || getActivePlaylist().length <= 1;
  musicEl.muted = muted;

  const startUrl = (fadeInMs: number) => {
    if (!musicEl) return;
    currentMusicUrl = url;
    musicEl.loop = loop;
    musicEl.src = url;
    if (slot !== 'menu') recordRecentUrl(url);
    if (!muted) {
      musicEl.volume = fadeInMs > 0 ? 0 : targetVolume;
      musicEl.play().catch(() => {});
      if (fadeInMs > 0) rampVolume(0, targetVolume, fadeInMs);
    } else {
      musicEl.volume = 0;
    }
  };

  if (currentMusicUrl !== url) {
    if (currentMusicUrl && !musicEl.paused && !muted) {
      rampVolume(musicEl.volume, 0, 360, () => startUrl(320));
    } else {
      startUrl(280);
    }
  } else {
    musicEl.loop = loop;
    if (!muted) {
      if (musicEl.paused) {
        musicEl.volume = 0;
        musicEl.play().catch(() => {});
        rampVolume(0, targetVolume, 320);
      } else {
        rampVolume(musicEl.volume, targetVolume, 220);
      }
    } else {
      musicEl.volume = 0;
    }
  }
  return true;
}

/** Smoothly fades out the active soundtrack (e.g. when entering the Podium ceremony for Larry). */
export function fadeOutCustomMusic(durationMs = 700): void {
  wantMusicPlaying = false;
  if (!musicEl || musicEl.paused) return;
  rampVolume(musicEl.volume, 0, durationMs, () => {
    musicEl?.pause();
  });
}

export function unlockCustomAudio(): void {
  if (!musicEl || !wantMusicPlaying || musicEl.muted || !currentMusicUrl) return;
  if (musicEl.paused) {
    musicEl.volume = targetVolume;
    musicEl.play().catch(() => {});
  }
}

export function updateCustomMusicState(volume: number, muted: boolean): void {
  targetVolume = Math.max(0, Math.min(1, volume));
  wantMusicPlaying = !muted;
  if (!musicEl) return;
  cancelFade();
  musicEl.volume = muted ? 0 : targetVolume;
  musicEl.muted = muted;
  if (muted && !musicEl.paused) musicEl.pause();
  else if (!muted && currentMusicUrl && musicEl.paused) musicEl.play().catch(() => {});
}

export function stopCustomMusic(): void {
  wantMusicPlaying = false;
  cancelFade();
  if (musicEl && !musicEl.paused) musicEl.pause();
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

export function playCustomVoice(phrase: string, muted: boolean, volume = 0.9): boolean {
  if (muted || typeof Audio === 'undefined') return false;
  const inferred = inferEventKey(phrase);
  const url = manifest.voice[slugify(phrase)] ?? (inferred ? manifest.voice[inferred] : undefined);
  if (!url) return false;
  try {
    if (!voiceEl) voiceEl = new Audio();
    voiceEl.src = url;
    voiceEl.volume = Math.max(0, Math.min(1, volume));
    voiceEl.currentTime = 0;
    voiceEl.play().catch(() => {});
    return true;
  } catch {
    return false;
  }
}
