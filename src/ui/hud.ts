import '@fontsource/press-start-2p/400.css';
import type { CarState } from '../sim/car';
import type { RaceState } from '../sim/race';

export interface HudHandle {
  container: HTMLElement;
  update(player: CarState, race: RaceState): void;
}

/**
 * The SNES race HUD (docs/ART-TARGET.md "HUD"): no panels, pixel font with a hard black shadow, three charge icons
 * with counts across the top, "LAPS n" top right with the armor spheres under it. The minimap sits top left.
 */
const FONT = `'Press Start 2P', monospace`;
const SHADOW = '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000';

/** Small inline SVG icons for the three charge slots: forward gun, drop mine, boost. */
const ICONS = {
  forward: `<svg width="34" height="26" viewBox="0 0 34 26"><rect x="2" y="9" width="22" height="8" fill="#d8d8d8" stroke="#000" stroke-width="2"/><rect x="24" y="11" width="8" height="4" fill="#9a9a9a" stroke="#000" stroke-width="2"/><rect x="6" y="17" width="6" height="7" fill="#9a9a9a" stroke="#000" stroke-width="2"/></svg>`,
  drop: `<svg width="30" height="26" viewBox="0 0 30 26"><rect x="4" y="6" width="22" height="16" rx="2" fill="#d8d8d8" stroke="#000" stroke-width="2"/><rect x="9" y="10" width="12" height="8" fill="#555" stroke="#000" stroke-width="2"/><rect x="12" y="2" width="6" height="4" fill="#9a9a9a" stroke="#000" stroke-width="2"/></svg>`,
  boost: `<svg width="26" height="26" viewBox="0 0 26 26"><path d="M8 2 L18 2 L18 6 L14 6 L14 20 L18 24 L8 24 L12 20 L12 6 L8 6 Z" fill="#d8d8d8" stroke="#000" stroke-width="2"/><path d="M10 24 L13 18 L16 24" fill="#ff6a00"/></svg>`,
};

function slot(id: string, icon: string): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText = 'display:flex;align-items:center;gap:8px;';
  el.innerHTML = `${icon}<span id="${id}" style="font-size:18px">0</span>`;
  return el;
}

export function createHud(parent: HTMLElement, playerId = 0): HudHandle {
  const container = document.createElement('div');
  container.id = playerId === 0 ? 'snes-hud' : `snes-hud-p${playerId}`;
  container.classList.add('snes-hud', `snes-hud-p${playerId}`);
  const topPos = playerId === 1 ? 'calc(50% + 10px)' : '12px';
  container.style.cssText = `
    position: absolute; top: ${topPos}; left: 0; right: 0;
    display: flex; justify-content: space-between; align-items: flex-start;
    padding: 0 22px 0 ${playerId === 0 ? 190 : 22}px;
    font-family: ${FONT}; color: #fff; text-shadow: ${SHADOW};
    user-select: none; pointer-events: none;
  `;

  const charges = document.createElement('div');
  charges.id = 'hud-charges';
  charges.style.cssText = 'display:flex;gap:26px;align-items:center;margin-top:6px;';
  charges.append(slot('charge-forward', ICONS.forward), slot('charge-drop', ICONS.drop), slot('charge-boost', ICONS.boost));
  container.appendChild(charges);

  const status = document.createElement('div');
  status.id = 'hud-status';
  status.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:10px;';
  const laps = document.createElement('div');
  laps.id = 'hud-laps';
  laps.style.cssText = 'font-size:26px;letter-spacing:2px;';
  laps.textContent = 'LAPS 1';
  status.appendChild(laps);

  const armorRow = document.createElement('div');
  armorRow.id = 'hud-armor-row';
  armorRow.style.cssText = 'display:flex;gap:6px;';
  const spheres: HTMLDivElement[] = [];
  for (let i = 0; i < 6; i++) {
    const s = document.createElement('div');
    s.style.cssText = 'width:16px;height:16px;border-radius:50%;border:2px solid #000;';
    armorRow.appendChild(s);
    spheres.push(s);
  }
  status.appendChild(armorRow);
  container.appendChild(status);
  parent.appendChild(container);

  const forwardVal = container.querySelector('#charge-forward')!;
  const dropVal = container.querySelector('#charge-drop')!;
  const boostVal = container.querySelector('#charge-boost')!;

  return {
    container,
    update(player: CarState) {
      forwardVal.textContent = String(player.charges ?? player.forwardCharges ?? 0);
      dropVal.textContent = String(player.dropCharges ?? 0);
      boostVal.textContent = String(player.boostCharges ?? 0);
      laps.textContent = `LAPS ${Math.min(4, Math.max(1, (player.lap?.lap ?? 0) + 1))}`;

      const hp = Math.max(0, player.armor);
      const lit = Math.ceil(hp / 100);
      // a new car has 3 spheres; upgraded armor shows up as more lit spheres
      const max = Math.max(3, lit);
      const low = hp <= 100;
      spheres.forEach((s, i) => {
        s.style.display = i < max ? 'block' : 'none';
        s.style.background = i >= lit
          ? '#1c2228'
          : low
            ? 'radial-gradient(circle at 35% 35%, #ffb3b3, #e01010 55%, #600)'
            : 'radial-gradient(circle at 35% 35%, #d8ffb0, #2fd12f 55%, #0b5a0b)';
      });
    },
  };
}
