// src/ui/driverBossPicker.ts - Edition 2027 Playable Planet Bosses picker strip for Driver Select

import { PLAYABLE_BOSSES, bossToDriverDef, type PlayableBoss } from '../sim/edition2027';
import type { ChampionshipState } from '../sim/championship';

/** Renders a selectable strip of all 6 Edition 2027 Playable Planet Bosses. */
export function buildBossPickerStrip(
  champ: ChampionshipState,
  onSelectBoss: (boss: PlayableBoss) => void,
): HTMLElement {
  const wrap = document.createElement('div');
  wrap.id = 'boss-picker-strip';
  wrap.style.cssText = 'border-top:1px solid #334155;padding-top:8px;display:flex;flex-direction:column;gap:6px;';

  const hdr = document.createElement('div');
  hdr.textContent = 'EDITION 2027 — PLAY AS PLANET BOSS:';
  hdr.style.cssText = 'font-size:7px;color:#c084fc;letter-spacing:1px;';
  wrap.appendChild(hdr);

  const grid = document.createElement('div');
  grid.style.cssText = 'display:grid;grid-template-columns:repeat(3,1fr);gap:5px;';
  for (const boss of PLAYABLE_BOSSES) {
    const hex = `#${boss.color.toString(16).padStart(6, '0')}`;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.style.cssText = `background:#0f172a;border:2px solid ${hex};border-radius:3px;color:#fff;font-family:inherit;font-size:6.5px;padding:6px 4px;cursor:pointer;text-transform:uppercase;`;
    btn.innerHTML = `<div style="color:${hex};margin-bottom:2px;">${boss.name}</div><div style="color:#94a3b8;">${boss.carModel.toUpperCase()}</div>`;
    btn.onclick = () => {
      champ.driver = bossToDriverDef(boss);
      champ.carModel = boss.carModel;
      champ.carColor = boss.color;
      onSelectBoss(boss);
    };
    grid.appendChild(btn);
  }
  wrap.appendChild(grid);
  return wrap;
}
