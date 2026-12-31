// src/ui/bay2View.ts - SNES-faithful Bay 2 / Captain Braddock launch & password view

import {
  advanceChampionship,
  canAdvance,
  type ChampionshipState,
} from '../sim/championship';
import { encodePassword } from '../sim/password';
import { createNpcPortraitEl } from './artAssets';
import type { ScreenName } from './screenTypes';

const FLOYD_HINTS = [
  "Keep your missiles primed for the corners—opponents can't dodge while sliding!",
  'Upgrade your armor before buying fancy engines. Dead racers win zero points!',
  'Drop mines right on the jump ramps. Sends them flying into the stratosphere!',
  'Watch the minimap for rival positions before taking tight turns.',
];

export function renderBay2View(
  body: HTMLElement,
  champ: ChampionshipState,
  createBtn: (label: string, onClick: () => void, color?: string) => HTMLButtonElement,
  onUpdated: () => void,
  setScreen: (screen: ScreenName) => void,
  rerender: () => void,
): void {
  const canAdv = canAdvance(champ);

  const row = document.createElement('div');
  row.style.cssText = 'display:flex;gap:12px;align-items:center;background:linear-gradient(180deg,#525866,#363b45);border:3px outset #9ca3af;padding:10px;border-radius:4px;box-shadow:inset 0 0 10px rgba(0,0,0,0.45);';
  row.appendChild(createNpcPortraitEl('braddock', 76));

  const speech = document.createElement('div');
  speech.style.cssText = 'font-size:8px;color:#fde047;text-align:left;line-height:1.5;text-shadow:1px 1px 0 #000;';
  speech.innerText = canAdv
    ? (champ.division === 'B'
      ? `"Outstanding driving! You're cleared to advance to DIVISION A!"`
      : `"Division A conquered! Strap in — we're launching to the next planet!"`)
    : `"You ain't earned the right yet! Need ${Math.max(0, champ.pointsNeeded - champ.score)} more points in DIV ${champ.division}."`;
  row.appendChild(speech);
  body.appendChild(row);

  const pwdBox = document.createElement('div');
  pwdBox.style.cssText = 'background:#141720;padding:8px;font-size:9px;color:#7dd3fc;border:2px inset #64748b;';
  pwdBox.innerText = `PASSWORD: ${encodePassword(champ)}`;
  body.appendChild(pwdBox);

  const hintBox = document.createElement('div');
  hintBox.id = 'floyd-hint';
  hintBox.style.cssText = 'background:#141720;border-left:3px solid #facc15;padding:8px 10px;font-size:8px;text-align:left;color:#cbd5e1;line-height:1.4;';
  hintBox.innerHTML = `<span style="color:#facc15;font-weight:bold;">HINTS BY FLOYD:</span> "${FLOYD_HINTS[champ.raceNumber % FLOYD_HINTS.length]}"`;
  body.appendChild(hintBox);

  if (canAdv) {
    const advBtn = createBtn(
      champ.division === 'B' ? '★ ADVANCE TO DIVISION A ★' : '🚀 LAUNCH SPACE TRAVEL',
      () => {
        const res = advanceChampionship(champ);
        onUpdated();
        if (res.status === 'promoted_division') setScreen('promotion');
        else if (res.status === 'promoted_planet') setScreen('travel');
        else if (res.status === 'won_game') setScreen('ending');
        else if (res.status === 'replayed_division') setScreen('seasonEnd');
        else rerender();
      },
      '#16a34a',
    );
    advBtn.classList.add('rnr-btn-pulse');
    body.appendChild(advBtn);
  }
  body.appendChild(createBtn('RETURN TO HUB', () => setScreen('hub')));
}
