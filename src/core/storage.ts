import type { ChampionshipState } from '../sim/championship';
import type { TeamMode } from '../sim/edition2027';

export type QualityPreset = 'low' | 'medium' | 'high' | 'ultra';
export type HudStyle = 'classic' | 'tactical';
export type CameraMode = 'iso' | 'cinematic' | 'chase';

export interface GameSettings {
  music: boolean;
  sfx: boolean;
  announcer: boolean;
  quality: QualityPreset;
  hudStyle?: HudStyle;
  cameraMode?: CameraMode;
  teamMode?: TeamMode;
  legendAi?: boolean;
}

const SETTINGS_KEY = 'flint_racer_settings';
const CHAMP_KEY = 'flint_racer_championship';

function defaultQuality(): QualityPreset {
  if (typeof navigator !== 'undefined' && /iPhone|iPad|iPod|Android/i.test(navigator.userAgent)) {
    return 'low';
  }
  return 'high';
}

const DEFAULT_SETTINGS: GameSettings = {
  music: true,
  sfx: true,
  announcer: true,
  quality: 'high',
  hudStyle: 'classic',
  cameraMode: 'iso',
  teamMode: 'ffa',
  legendAi: false,
};

const VALID_QUALITIES = new Set<string>(['low', 'medium', 'high', 'ultra']);
const VALID_TEAMS = new Set<string>(['ffa', 'coop_ai', 'teams_2v2', 'teams_3v3']);

export function loadSettings(): GameSettings {
  const fallback = { ...DEFAULT_SETTINGS, quality: defaultQuality() };
  try {
    if (typeof localStorage === 'undefined') return fallback;
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw);
    return {
      music: typeof parsed.music === 'boolean' ? parsed.music : true,
      sfx: typeof parsed.sfx === 'boolean' ? parsed.sfx : true,
      announcer: typeof parsed.announcer === 'boolean' ? parsed.announcer : true,
      quality: VALID_QUALITIES.has(parsed.quality) ? (parsed.quality as QualityPreset) : fallback.quality,
      hudStyle: parsed.hudStyle === 'tactical' ? 'tactical' : 'classic',
      cameraMode: parsed.cameraMode === 'chase' || parsed.cameraMode === 'cinematic' ? parsed.cameraMode : 'iso',
      teamMode: VALID_TEAMS.has(parsed.teamMode) ? (parsed.teamMode as TeamMode) : 'ffa',
      legendAi: typeof parsed.legendAi === 'boolean' ? parsed.legendAi : false,
    };
  } catch {
    return fallback;
  }
}

export function saveSettings(settings: GameSettings): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or access errors in restricted modes
  }
}

export function loadChampionshipProgress(): Partial<ChampionshipState> | null {
  try {
    if (typeof localStorage === 'undefined') return null;
    const raw = localStorage.getItem(CHAMP_KEY);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function saveChampionshipProgress(champ: ChampionshipState): void {
  try {
    if (typeof localStorage === 'undefined') return;
    const data = {
      driver: champ.driver,
      carModel: champ.carModel,
      planet: champ.planet,
      division: champ.division,
      score: champ.score,
      pointsNeeded: champ.pointsNeeded,
      money: champ.money,
      raceNumber: champ.raceNumber,
      difficulty: champ.difficulty,
      upgrades: champ.upgrades,
    };
    localStorage.setItem(CHAMP_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage errors
  }
}

export function clearChampionshipProgress(): void {
  try {
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(CHAMP_KEY);
  } catch {
    // Ignore storage errors
  }
}
