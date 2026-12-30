import type { AudioSystem } from '../audio/audioSystem';
import { createCustomMusicRow } from './customMusicPicker';
import { isTouchDevice } from './touchControls';
import { loadSettings, saveSettings, type CameraMode, type HudStyle, type QualityPreset } from '../core/storage';
import type { GameEdition, TeamMode } from '../sim/edition2027';
import {
  ACTION_LABELS,
  formatKeyCode,
  getKeyBindings,
  resetKeyBindings,
  setKeyBinding,
  type ControlAction,
} from '../core/keyBindings';

export interface OptionsCallbacks {
  onQualityChange?: (quality: QualityPreset) => void;
  onCameraModeChange?: (mode: CameraMode) => void;
  onHudStyleChange?: (style: HudStyle) => void;
  onEditionChange?: (edition: GameEdition) => void;
}

export interface OptionsHandle {
  toggle(): void;
  open(): void;
  close(): void;
  isOpen(): boolean;
  getQuality(): QualityPreset;
  setQuality(q: QualityPreset): void;
  setCameraMode(mode: CameraMode): void;
  setHudStyle(style: HudStyle): void;
  getEdition(): GameEdition;
  getTeamMode(): TeamMode;
  isLegendAi(): boolean;
  domElement: HTMLElement;
}

const QUALITY_ORDER: QualityPreset[] = ['low', 'medium', 'high', 'ultra', 'extreme'];
const CAMERA_ORDER: CameraMode[] = ['iso', 'cinematic', 'chase'];
const TEAM_ORDER: TeamMode[] = ['ffa', 'coop_ai', 'teams_2v2', 'teams_3v3'];
const TEAM_LABELS: Record<TeamMode, string> = { ffa: 'FFA', coop_ai: 'CO-OP AI', teams_2v2: '2V2 TEAMS', teams_3v3: '3V3 TEAMS' };
const QUALITY_COLORS: Record<QualityPreset, string> = {
  low: '#94a3b8',
  medium: '#fbbf24',
  high: '#4ade80',
  ultra: '#38bdf8',
  extreme: '#c084fc',
};
const QUALITY_LABELS: Record<QualityPreset, string> = {
  low: 'LOW',
  medium: 'MED (ROAD)',
  high: 'HIGH (+CARS)',
  ultra: 'ULTRA (RT)',
  extreme: 'EXTREME (GLOW)',
};

export function createOptionsOverlay(
  container: HTMLElement,
  audio: AudioSystem,
  onQualityOrCbs?: ((quality: QualityPreset) => void) | OptionsCallbacks,
): OptionsHandle {
  const cbs: OptionsCallbacks = typeof onQualityOrCbs === 'function'
    ? { onQualityChange: onQualityOrCbs }
    : (onQualityOrCbs ?? {});
  let open = false;
  const initialSettings = loadSettings();
  let currentQuality: QualityPreset = initialSettings.quality;
  let currentCamera: CameraMode = initialSettings.cameraMode ?? 'iso';
  let currentHud: HudStyle = initialSettings.hudStyle ?? 'classic';
  let currentEdition: GameEdition = 'classic1993';
  let currentTeamMode: TeamMode = initialSettings.teamMode ?? 'ffa';
  let currentLegendAi = initialSettings.legendAi ?? false;

  // Apply loaded settings to audio
  audio.setMusic(initialSettings.music);
  audio.setSfx(initialSettings.sfx);
  audio.setAnnouncer(initialSettings.announcer);

  const persist = () => {
    saveSettings({
      music: audio.options.music,
      sfx: audio.options.sfx,
      announcer: audio.options.announcer,
      quality: currentQuality,
      cameraMode: currentCamera,
      hudStyle: currentHud,
      teamMode: currentTeamMode,
      legendAi: currentLegendAi,
    });
  };

  const overlay = document.createElement('div');
  overlay.id = 'options-overlay';
  overlay.style.cssText = `
    position: absolute;
    inset: 0;
    background: rgba(0, 0, 0, 0.75);
    display: none;
    align-items: center;
    justify-content: center;
    z-index: 1000;
    font-family: 'Press Start 2P', monospace;
    user-select: none;
    pointer-events: auto;
  `;

  const box = document.createElement('div');
  box.style.cssText = `
    background: #080e1c;
    border: 4px solid #3b5998;
    box-shadow: 0 0 25px rgba(0, 140, 255, 0.45);
    border-radius: 6px;
    padding: 16px;
    width: 440px;
    max-width: 94vw;
    max-height: 88dvh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-y;
    display: flex;
    flex-direction: column;
    gap: 9px;
    color: #fff;
    text-align: center;
    box-sizing: border-box;
  `;
  overlay.onclick = (e) => { if (e.target === overlay) handle.close(); };

  const title = document.createElement('div');
  title.innerText = 'OPTIONS / F/X';
  title.style.cssText = 'font-size: 13px; font-weight: bold; color: #facc15; letter-spacing: 1px;';
  box.appendChild(title);

  function createToggleBtn(label: string, getVal: () => boolean, setVal: (v: boolean) => void): HTMLButtonElement {
    const btn = document.createElement('button');
    btn.style.cssText = `
      background: #1e293b;
      border: 2px outset #60a5fa;
      border-radius: 4px;
      color: #fff;
      font-family: inherit;
      font-size: 9px;
      padding: 10px;
      cursor: pointer;
      display: flex;
      justify-content: space-between;
    `;
    const updateLabel = () => {
      const state = getVal();
      btn.innerHTML = `<span>${label}</span><span style="color: ${state ? '#4ade80' : '#f87171'}">${state ? 'ON' : 'OFF'}</span>`;
    };
    btn.onclick = () => {
      setVal(!getVal());
      updateLabel();
      persist();
    };
    updateLabel();
    return btn;
  }

  const musicBtn = createToggleBtn('MUSIC', () => audio.options.music, (v) => audio.setMusic(v));
  const sfxBtn = createToggleBtn('SFX', () => audio.options.sfx, (v) => audio.setSfx(v));
  const larryBtn = createToggleBtn('LARRY HUFFMAN', () => audio.options.announcer, (v) => audio.setAnnouncer(v));

  // Quality toggle (High = full bloom + shadows, Low = streamlined for low-end machines)
  const qualityBtn = document.createElement('div');
  qualityBtn.id = 'quality-toggle-btn';
  qualityBtn.setAttribute('role', 'button');
  qualityBtn.tabIndex = 0;
  qualityBtn.style.cssText = 'background:#1e293b;border:2px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:9px;padding:10px;cursor:pointer;display:flex;justify-content:space-between;box-sizing:border-box;';
  const isMobile = isTouchDevice();
  const customMusicRow = createCustomMusicRow(audio);
  if (!isMobile) box.appendChild(customMusicRow);
  const updateQualityLabel = () => {
    qualityBtn.innerHTML = `<span>QUALITY</span><span style="color: ${QUALITY_COLORS[currentQuality]}">${QUALITY_LABELS[currentQuality]}</span>`;
  };
  qualityBtn.onclick = () => {
    const idx = QUALITY_ORDER.indexOf(currentQuality);
    currentQuality = QUALITY_ORDER[(idx + 1) % QUALITY_ORDER.length]!;
    updateQualityLabel();
    cbs.onQualityChange?.(currentQuality);
    persist();
  };
  updateQualityLabel();

  const mkRowBtn = (id: string) => {
    const el = document.createElement('div');
    el.id = id;
    el.setAttribute('role', 'button');
    el.tabIndex = 0;
    el.style.cssText = 'background:#1e293b;border:2px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:8px;padding:8px 10px;cursor:pointer;display:flex;justify-content:space-between;box-sizing:border-box;';
    return el;
  };
  const camBtn = mkRowBtn('camera-mode-btn');
  const updateCamLabel = () => { camBtn.innerHTML = `<span>${isMobile ? 'CAMERA' : 'CAMERA [V]'}</span><span style="color:#38bdf8">${currentCamera.toUpperCase()}</span>`; };
  camBtn.onclick = () => {
    currentCamera = CAMERA_ORDER[(CAMERA_ORDER.indexOf(currentCamera) + 1) % CAMERA_ORDER.length]!;
    updateCamLabel();
    cbs.onCameraModeChange?.(currentCamera);
    persist();
  };
  updateCamLabel();

  const hudBtn = mkRowBtn('hud-style-btn');
  const updateHudLabel = () => { hudBtn.innerHTML = `<span>${isMobile ? 'HUD' : 'HUD [H]'}</span><span style="color:#4ade80">${currentHud.toUpperCase()}</span>`; };
  hudBtn.onclick = () => {
    currentHud = currentHud === 'classic' ? 'tactical' : 'classic';
    updateHudLabel();
    cbs.onHudStyleChange?.(currentHud);
    persist();
  };
  updateHudLabel();

  const editionBtn = mkRowBtn('edition-mode-btn');
  const updateEditionLabel = () => { editionBtn.innerHTML = `<span>EDITION</span><span style="color:#c084fc">${currentEdition === 'edition2027' ? '2027 (6 CARS)' : 'CLASSIC 1993'}</span>`; };
  editionBtn.onclick = () => {
    currentEdition = currentEdition === 'classic1993' ? 'edition2027' : 'classic1993';
    updateEditionLabel();
    cbs.onEditionChange?.(currentEdition);
  };
  updateEditionLabel();

  const teamBtn = mkRowBtn('team-mode-btn');
  const updateTeamLabel = () => { teamBtn.innerHTML = `<span>TEAMS</span><span style="color:#38bdf8">${TEAM_LABELS[currentTeamMode]}</span>`; };
  teamBtn.onclick = () => {
    currentTeamMode = TEAM_ORDER[(TEAM_ORDER.indexOf(currentTeamMode) + 1) % TEAM_ORDER.length]!;
    updateTeamLabel();
    persist();
  };
  updateTeamLabel();

  const aiBtn = mkRowBtn('legend-ai-btn');
  const updateAiLabel = () => { aiBtn.innerHTML = `<span>LEGEND AI</span><span style="color:${currentLegendAi ? '#f87171' : '#94a3b8'}">${currentLegendAi ? 'ON' : 'OFF'}</span>`; };
  aiBtn.onclick = () => {
    currentLegendAi = !currentLegendAi;
    updateAiLabel();
    persist();
  };
  updateAiLabel();

  // Race MIDI track selector (role="button" div like qualityBtn so options.spec.ts button indices stay intact)
  const trackBtn = document.createElement('div');
  trackBtn.setAttribute('role', 'button');
  trackBtn.tabIndex = 0;
  trackBtn.style.cssText = 'background:#1e293b;border:2px outset #60a5fa;border-radius:4px;color:#fff;font-family:inherit;font-size:8px;padding:9px;cursor:pointer;display:flex;justify-content:space-between;box-sizing:border-box;';
  const updateTrackLabel = () => {
    trackBtn.innerHTML = `<span>ROCK TRACK</span><span style="color:#facc15">${audio.getRaceSongTitle()} ▸</span>`;
  };
  trackBtn.onclick = () => { audio.nextRaceSong(); updateTrackLabel(); };
  updateTrackLabel();

  // Interactive P1 Key Rebinding Grid
  const ctrlHeader = document.createElement('div');
  ctrlHeader.style.cssText = 'display:flex;justify-content:space-between;align-items:center;font-size:8px;color:#38bdf8;margin-top:4px;border-top:1px solid #1e293b;padding-top:8px;';
  ctrlHeader.innerHTML = '<span>CONTROLS (CLICK TO REBIND)</span>';
  const resetKeysBtn = document.createElement('div');
  resetKeysBtn.setAttribute('role', 'button');
  resetKeysBtn.tabIndex = 0;
  resetKeysBtn.innerText = 'RESET';
  resetKeysBtn.style.cssText = 'background:#334155;border:1px solid #64748b;color:#e2e8f0;font-family:inherit;font-size:7px;padding:4px 7px;cursor:pointer;';
  ctrlHeader.appendChild(resetKeysBtn);

  const ctrlGrid = document.createElement('div');
  ctrlGrid.style.cssText = 'display:grid;grid-template-columns:1fr 1fr;gap:6px;';
  const actions: ControlAction[] = ['up', 'down', 'left', 'right', 'fire', 'drop', 'boost', 'hard'];
  let listeningAction: ControlAction | null = null;
  const keyBtns = new Map<ControlAction, HTMLDivElement>();

  const refreshKeyLabels = () => {
    const p1 = getKeyBindings()[0];
    for (const act of actions) {
      const b = keyBtns.get(act);
      if (!b) continue;
      const isWait = listeningAction === act;
      b.innerHTML = `<span style="color:#94a3b8">${ACTION_LABELS[act]}</span><span style="color:${isWait ? '#facc15' : '#4ade80'}">${isWait ? 'PRESS KEY...' : formatKeyCode(p1[act])}</span>`;
    }
  };

  for (const act of actions) {
    const kb = document.createElement('div');
    kb.setAttribute('role', 'button');
    kb.tabIndex = 0;
    kb.style.cssText = 'background:#0f172a;border:1px solid #334155;border-radius:3px;color:#fff;font-family:inherit;font-size:7px;padding:6px 8px;cursor:pointer;display:flex;justify-content:space-between;box-sizing:border-box;';
    kb.onclick = () => {
      listeningAction = act;
      refreshKeyLabels();
    };
    keyBtns.set(act, kb);
    ctrlGrid.appendChild(kb);
  }
  resetKeysBtn.onclick = () => {
    listeningAction = null;
    resetKeyBindings();
    refreshKeyLabels();
  };
  window.addEventListener('keydown', (e) => {
    if (!open || !listeningAction) return;
    e.preventDefault();
    e.stopPropagation();
    if (e.code !== 'Escape') setKeyBinding(0, listeningAction, e.code);
    listeningAction = null;
    refreshKeyLabels();
  }, true);
  refreshKeyLabels();

  if (isMobile) {
    box.append(musicBtn, sfxBtn, larryBtn, trackBtn, qualityBtn, camBtn, hudBtn);
  } else {
    box.append(musicBtn, sfxBtn, larryBtn, trackBtn, qualityBtn, camBtn, hudBtn, editionBtn, teamBtn, aiBtn, ctrlHeader, ctrlGrid);
  }

  const closeBtn = document.createElement('button');
  closeBtn.innerText = 'RESUME';
  closeBtn.style.cssText = `
    position: sticky; bottom: 0; margin-top: 6px; min-height: 42px;
    background: #f59e0b; border: 2px outset #fef08a; border-radius: 4px;
    color: #0f172a; font-family: inherit; font-size: 11px; padding: 10px;
    cursor: pointer; font-weight: bold; touch-action: manipulation;
  `;
  closeBtn.onclick = () => handle.close();
  box.appendChild(closeBtn);

  overlay.appendChild(box);
  container.appendChild(overlay);

  // Small corner button (hidden on mobile where the large top-center ⏸ MENU button replaces it)
  const openBtn = document.createElement('button');
  openBtn.id = 'options-toggle-btn';
  openBtn.innerText = '⚙ F/X';
  openBtn.style.cssText = `
    position: absolute; bottom: 12px; right: 12px; z-index: 50;
    display: ${isMobile ? 'none' : 'block'};
    background: rgba(15, 23, 42, 0.85); border: 2px solid #38bdf8; border-radius: 4px;
    color: #facc15; font-family: inherit; font-size: 8px; padding: 6px 10px;
    cursor: pointer; pointer-events: auto;
  `;
  openBtn.onclick = () => handle.toggle();
  container.appendChild(openBtn);

  window.addEventListener('keydown', (e) => {
    if (e.key === 'o' || e.key === 'O' || (e.key === 'Escape' && open)) {
      handle.toggle();
    }
  });

  const handle: OptionsHandle = {
    toggle() {
      if (open) handle.close();
      else handle.open();
    },
    open() {
      open = true;
      overlay.style.display = 'flex';
    },
    close() {
      open = false;
      overlay.style.display = 'none';
    },
    isOpen() {
      return open;
    },
    getQuality() {
      return currentQuality;
    },
    setQuality(q: QualityPreset) {
      currentQuality = q;
      updateQualityLabel();
      cbs.onQualityChange?.(q);
      persist();
    },
    setCameraMode(mode: CameraMode) {
      currentCamera = mode;
      updateCamLabel();
      persist();
    },
    setHudStyle(style: HudStyle) {
      currentHud = style;
      updateHudLabel();
      persist();
    },
    getEdition() {
      return currentEdition;
    },
    getTeamMode() {
      return currentTeamMode;
    },
    isLegendAi() {
      return currentLegendAi;
    },
    domElement: overlay,
  };

  return handle;
}
