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

/** Crisp beveled 16-bit inline SVG icons for forward weapon, drop mine, and boost. */
const ICONS = {
  forward: `<svg width="36" height="26" viewBox="0 0 36 26"><rect x="2" y="8" width="22" height="9" rx="1" fill="#e2e8f0" stroke="#000" stroke-width="2"/><rect x="4" y="10" width="18" height="3" fill="#94a3b8"/><rect x="24" y="10" width="8" height="5" fill="#cbd5e1" stroke="#000" stroke-width="2"/><circle cx="33" cy="12.5" r="2.5" fill="#38bdf8"/><rect x="6" y="17" width="7" height="7" fill="#64748b" stroke="#000" stroke-width="2"/></svg>`,
  drop: `<svg width="32" height="26" viewBox="0 0 32 26"><rect x="4" y="6" width="24" height="16" rx="3" fill="#cbd5e1" stroke="#000" stroke-width="2"/><rect x="9" y="10" width="14" height="8" fill="#334155" stroke="#000" stroke-width="2"/><circle cx="16" cy="14" r="2.6" fill="#ef4444"/><rect x="13" y="2" width="6" height="4" fill="#94a3b8" stroke="#000" stroke-width="2"/></svg>`,
  boost: `<svg width="28" height="26" viewBox="0 0 28 26"><path d="M8 2 L20 2 L20 6 L16 6 L16 19 L20 23 L8 23 L12 19 L12 6 L8 6 Z" fill="#e2e8f0" stroke="#000" stroke-width="2"/><path d="M10 25 L14 17 L18 25" fill="#f97316"/><path d="M12 24 L14 19 L16 24" fill="#fde047"/></svg>`,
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
    padding: 0 22px 0 190px;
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

  let lastFwd = -1;
  let lastDrop = -1;
  let lastBoost = -1;
  let lastLap = -1;
  let lastLit = -1;
  let lastLow = false;

  return {
    container,
    update(player: CarState) {
      const fwd = player.charges ?? player.forwardCharges ?? 0;
      const drop = player.dropCharges ?? 0;
      const boost = player.boostCharges ?? 0;
      const lapNum = Math.min(4, Math.max(1, (player.lap?.lap ?? 0) + 1));

      if (fwd !== lastFwd) { forwardVal.textContent = String(fwd); lastFwd = fwd; }
      if (drop !== lastDrop) { dropVal.textContent = String(drop); lastDrop = drop; }
      if (boost !== lastBoost) { boostVal.textContent = String(boost); lastBoost = boost; }
      if (lapNum !== lastLap) {
        laps.textContent = `LAPS ${lapNum}`;
        laps.style.color = lapNum === 4 ? '#facc15' : '#ffffff';
        lastLap = lapNum;
      }

      const hp = Math.max(0, player.armor);
      const lit = Math.ceil(hp / 100);
      const low = hp <= 100;
      if (lit !== lastLit || low !== lastLow) {
        lastLit = lit;
        lastLow = low;
        const max = Math.max(3, Math.ceil((player.maxArmor ?? 300) / 100), lit);
        spheres.forEach((s, i) => {
          s.style.display = i < max ? 'block' : 'none';
          s.style.background = i >= lit
            ? '#1c2228'
            : low
              ? 'radial-gradient(circle at 35% 35%, #ffb3b3, #e01010 55%, #600)'
              : 'radial-gradient(circle at 35% 35%, #d8ffb0, #2fd12f 55%, #0b5a0b)';
          s.style.boxShadow = i >= lit
            ? 'none'
            : low
              ? '0 0 10px rgba(239, 68, 68, 0.95)'
              : '0 0 6px rgba(74, 222, 128, 0.55)';
        });
      }
    },
  };
}
