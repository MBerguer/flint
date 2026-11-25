import type { ChampionshipState } from '../sim/championship';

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
}

const SETTINGS_KEY = 'flint_racer_settings';
const CHAMP_KEY = 'flint_racer_championship';

const DEFAULT_SETTINGS: GameSettings = {
  music: true,
  sfx: true,
  announcer: true,
  quality: 'high',
  hudStyle: 'classic',
  cameraMode: 'iso',
};

const VALID_QUALITIES = new Set<string>(['low', 'medium', 'high', 'ultra']);

export function loadSettings(): GameSettings {
  try {
    if (typeof localStorage === 'undefined') return { ...DEFAULT_SETTINGS };
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(raw);
    return {
      music: typeof parsed.music === 'boolean' ? parsed.music : true,
      sfx: typeof parsed.sfx === 'boolean' ? parsed.sfx : true,
      announcer: typeof parsed.announcer === 'boolean' ? parsed.announcer : true,
      quality: VALID_QUALITIES.has(parsed.quality) ? (parsed.quality as QualityPreset) : 'high',
      hudStyle: parsed.hudStyle === 'tactical' ? 'tactical' : 'classic',
      cameraMode: parsed.cameraMode === 'chase' || parsed.cameraMode === 'cinematic' ? parsed.cameraMode : 'iso',
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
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
