// src/ui/raceBanner.ts - In-race countdown/lap/wrong-way banner and ESC pause menu

import type { CarState } from '../sim/car';
import type { RaceState } from '../sim/race';
import { ensureArcadeStyles } from './transitions';
import { getControlsSummaryText } from '../core/keyBindings';
import { isTouchDevice } from './touchControls';

export interface RaceBannerHandle {
  isPaused(): boolean;
  setPaused(paused: boolean): void;
  update(race: RaceState, player: CarState, isRacing: boolean): void;
}

export interface RaceBannerCallbacks {
  onOptions: () => void;
  onReturnToHub: () => void;
  onQuitToTitle: () => void;
}

export function createRaceBanner(parent: HTMLElement, cb: RaceBannerCallbacks): RaceBannerHandle {
  ensureArcadeStyles();

  // Top-center arcade status banner (3-2-1-GO, FINAL LAP, WRONG WAY)
  const banner = document.createElement('div');
  banner.id = 'race-banner';
  banner.style.cssText = `
    display: none;
    position: fixed;
    top: 52px;
    left: 50%;
    transform: translateX(-50%);
    padding: 7px 16px;
    background: rgba(6, 11, 24, 0.86);
    border: 3px outset #facc15;
    border-radius: 4px;
    color: #facc15;
    font-family: 'Press Start 2P', monospace;
    font-size: 14px;
    text-shadow: 0 2px 0 #7f1d1d, 0 0 12px rgba(250, 204, 21, 0.8);
    letter-spacing: 2px;
    pointer-events: none;
    z-index: 400;
    text-align: center;
  `;
  parent.appendChild(banner);

  // ESC Pause menu overlay
  const pauseEl = document.createElement('div');
  pauseEl.id = 'pause-overlay';
  pauseEl.style.cssText = `
    display: none;
    position: fixed;
    inset: 0;
    background: rgba(3, 7, 18, 0.8);
    backdrop-filter: blur(3px);
    z-index: 550;
    align-items: center;
    justify-content: center;
    font-family: 'Press Start 2P', monospace;
    pointer-events: auto;
  `;

  const card = document.createElement('div');
  card.className = 'rnr-screen-enter';
  card.style.cssText = `
    background: rgba(8, 15, 30, 0.94);
    border: 4px outset #3b82f6;
    border-radius: 6px;
    padding: 18px;
    width: 380px;
    max-width: 92vw;
    max-height: 88dvh;
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
    touch-action: pan-y;
    display: flex;
    flex-direction: column;
    gap: 10px;
    text-align: center;
    box-sizing: border-box;
  `;

  // Large top-right PAUSE button (under LAPS/armor HUD) for touch/mobile devices during race
  const mobilePauseBtn = document.createElement('button');
  mobilePauseBtn.id = 'mobile-pause-btn';
  mobilePauseBtn.innerText = '⏸ MENU';
  mobilePauseBtn.style.cssText = `
    display: none;
    position: fixed;
    top: max(68px, calc(env(safe-area-inset-top, 10px) + 58px));
    right: max(14px, env(safe-area-inset-right, 14px));
    min-height: 40px;
    padding: 8px 14px;
    background: rgba(15, 23, 42, 0.88);
    border: 2px solid #38bdf8;
    border-radius: 10px;
    color: #facc15;
    font-family: 'Press Start 2P', monospace;
    font-size: 9px;
    letter-spacing: 1px;
    cursor: pointer;
    pointer-events: auto;
    touch-action: manipulation;
    z-index: 420;
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.55);
  `;
  parent.appendChild(mobilePauseBtn);

  const title = document.createElement('div');
  title.innerText = 'PAUSED';
  title.style.cssText = 'font-size: 16px; color: #facc15; margin-bottom: 6px;';
  card.appendChild(title);

  let paused = false;
  let currentlyRacing = false;
  let goFlashTicks = 0;
  let bonusFlashTicks = 0;
  let lastPhase = '';

  const controlsNote = document.createElement('div');
  controlsNote.style.cssText = 'font-size:7px;color:#94a3b8;background:#090e1a;border:1px solid #1e293b;border-radius:3px;padding:8px;line-height:1.6;margin-top:4px;';

  const isMobile = isTouchDevice();
  const syncBannerLayout = () => {
    if (!isMobile) return;
    const portrait = window.innerHeight > window.innerWidth;
    if (portrait) {
      // Clear Dynamic Island + minimap + LAPS/armor + ⏸ MENU completely in portrait
      banner.style.top = 'max(118px, calc(env(safe-area-inset-top, 12px) + 108px))';
      banner.style.fontSize = '11px';
      banner.style.padding = '6px 12px';
      banner.style.maxWidth = '88vw';
      mobilePauseBtn.style.top = 'max(60px, calc(env(safe-area-inset-top, 10px) + 50px))';
      mobilePauseBtn.style.right = 'max(10px, env(safe-area-inset-right, 10px))';
    } else {
      // Clear the top weapon charges row in mobile landscape
      banner.style.top = 'max(54px, calc(env(safe-area-inset-top, 10px) + 46px))';
      banner.style.fontSize = '12px';
      banner.style.padding = '5px 14px';
      banner.style.maxWidth = '58vw';
      mobilePauseBtn.style.top = 'max(66px, calc(env(safe-area-inset-top, 10px) + 56px))';
      mobilePauseBtn.style.right = 'max(14px, env(safe-area-inset-right, 14px))';
    }
  };
  if (isMobile) {
    syncBannerLayout();
    window.addEventListener('resize', syncBannerLayout);
    window.addEventListener('orientationchange', () => { syncBannerLayout(); setTimeout(syncBannerLayout, 200); });
  }
  const setPaused = (v: boolean) => {
    paused = v;
    if (paused) {
      controlsNote.innerText = getControlsSummaryText();
      controlsNote.style.display = isMobile ? 'none' : 'block';
    }
    pauseEl.style.display = paused ? 'flex' : 'none';
  };
  mobilePauseBtn.onclick = () => setPaused(!paused);

  const makeBtn = (label: string, onClick: () => void, bg = '#1e3a8a') => {
    const b = document.createElement('button');
    b.innerText = label;
    b.style.cssText = `background:${bg}; border:3px outset #60a5fa; border-radius:4px; color:#fff; font-family:inherit; font-size:10px; min-height:42px; padding:10px 12px; cursor:pointer; touch-action:manipulation;`;
    b.onclick = onClick;
    return b;
  };

  card.append(
    makeBtn('RESUME RACE', () => setPaused(false), '#16a34a'),
    makeBtn('OPTIONS / F/X', () => cb.onOptions(), '#4f46e5'),
    makeBtn('RETURN TO HUB', () => { setPaused(false); cb.onReturnToHub(); }, '#ea580c'),
    makeBtn('QUIT TO TITLE', () => { setPaused(false); cb.onQuitToTitle(); }, '#dc2626'),
    controlsNote,
  );
  pauseEl.appendChild(card);
  parent.appendChild(pauseEl);

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && currentlyRacing) {
      setPaused(!paused);
    }
  });

  return {
    isPaused: () => paused,
    setPaused,
    update(race: RaceState, player: CarState, isRacing: boolean): void {
      currentlyRacing = isRacing;
      mobilePauseBtn.style.display = isRacing && isMobile && !paused ? 'block' : 'none';
      if (!isRacing) {
        banner.style.display = 'none';
        if (paused) setPaused(false);
        return;
      }

      if (lastPhase === 'countdown' && race.phase === 'race') {
        goFlashTicks = 75;
      }
      if (race.events.some((e) => e.type === 'lapped_bonus')) {
        bonusFlashTicks = 110;
      }
      lastPhase = race.phase;

      if (race.phase === 'countdown') {
        const secs = Math.max(1, Math.ceil(race.countdown));
        banner.textContent = secs === 3 ? 'READY... 3' : secs === 2 ? 'SET... 2' : '1...';
        banner.style.color = secs === 1 ? '#4ade80' : '#facc15';
        banner.style.borderColor = secs === 1 ? '#4ade80' : '#facc15';
        banner.style.display = 'block';
      } else if (goFlashTicks > 0) {
        goFlashTicks -= 1;
        banner.textContent = 'GO! LET THE CARNAGE BEGIN!';
        banner.style.color = '#4ade80';
        banner.style.borderColor = '#4ade80';
        banner.style.display = 'block';
      } else if (bonusFlashTicks > 0) {
        bonusFlashTicks -= 1;
        banner.textContent = '★ LAPPING BONUS +$5,000! ★';
        banner.style.color = '#facc15';
        banner.style.borderColor = '#4ade80';
        banner.style.display = 'block';
      } else if (race.phase === 'race' && player.lap.wrongWay) {
        banner.textContent = '◄ WRONG WAY! ►';
        banner.style.color = '#ef4444';
        banner.style.borderColor = '#ef4444';
        banner.style.display = 'block';
      } else if (race.phase === 'race' && player.lap.lap === race.laps - 1 && player.lap.progress < 45) {
        banner.textContent = '★ FINAL LAP! ★';
        banner.style.color = '#facc15';
        banner.style.borderColor = '#facc15';
        banner.style.display = 'block';
      } else {
        banner.style.display = 'none';
      }
    },
  };
}
