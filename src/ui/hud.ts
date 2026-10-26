import type { CarState } from '../sim/car';
import type { RaceState } from '../sim/race';

export interface HudHandle {
  container: HTMLElement;
  update(player: CarState, race: RaceState): void;
}

/**
 * Creates the SNES-style HUD overlay:
 * - Top-center: Weapon charges (Forward, Drop, Boost)
 * - Top-right: Laps counter and glowing armor spheres
 */
export function createHud(parent: HTMLElement, playerId = 0): HudHandle {
  const container = document.createElement('div');
  container.id = playerId === 0 ? 'snes-hud' : `snes-hud-p${playerId}`;
  container.classList.add('snes-hud', `snes-hud-p${playerId}`);
  const topPos = playerId === 1 ? 'calc(50% + 10px)' : '10px';
  container.style.cssText = `
    position: absolute;
    top: ${topPos};
    left: 0;
    right: 0;
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 0 16px;
    font-family: 'Courier New', monospace, sans-serif;
    font-weight: bold;
    user-select: none;
    pointer-events: none;
  `;

  // Left space reserved for the 128x128 minimap (only on top HUD for P0)
  const leftSpacer = document.createElement('div');
  leftSpacer.style.width = playerId === 0 ? '130px' : '20px';
  container.appendChild(leftSpacer);

  // Center charges display
  const centerCharges = document.createElement('div');
  centerCharges.id = 'hud-charges';
  centerCharges.style.cssText = `
    display: flex;
    gap: 16px;
    background: rgba(16, 20, 30, 0.85);
    border: 2px solid #4a5568;
    border-radius: 6px;
    padding: 6px 14px;
    font-size: 14px;
    box-shadow: 0 4px 10px rgba(0,0,0,0.5);
  `;

  const forwardEl = document.createElement('div');
  forwardEl.innerHTML = `<span style="color: #ffaa00;">GUN:</span> <span id="charge-forward">7</span>`;
  const dropEl = document.createElement('div');
  dropEl.innerHTML = `<span style="color: #ff4444;">MINE:</span> <span id="charge-drop">7</span>`;
  const boostEl = document.createElement('div');
  boostEl.innerHTML = `<span style="color: #00e5ff;">BOOST:</span> <span id="charge-boost">7</span>`;

  centerCharges.appendChild(forwardEl);
  centerCharges.appendChild(dropEl);
  centerCharges.appendChild(boostEl);
  container.appendChild(centerCharges);

  // Right section: Laps and Armor spheres
  const rightSection = document.createElement('div');
  rightSection.id = 'hud-status';
  rightSection.style.cssText = `
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    background: rgba(16, 20, 30, 0.85);
    border: 2px solid #4a5568;
    border-radius: 6px;
    padding: 6px 12px;
    box-shadow: 0 4px 10px rgba(0,0,0,0.5);
  `;

  const lapsEl = document.createElement('div');
  lapsEl.id = 'hud-laps';
  lapsEl.style.cssText = `font-size: 16px; color: #fff; margin-bottom: 4px; text-shadow: 0 1px 2px #000;`;
  lapsEl.textContent = 'LAPS 1 / 4';
  rightSection.appendChild(lapsEl);

  const armorRow = document.createElement('div');
  armorRow.id = 'hud-armor-row';
  armorRow.style.cssText = `display: flex; gap: 6px; align-items: center;`;

  const armorLabel = document.createElement('span');
  armorLabel.style.cssText = `font-size: 12px; color: #94a3b8; margin-right: 2px;`;
  armorLabel.textContent = 'ARMOR:';
  armorRow.appendChild(armorLabel);

  const spheres: HTMLDivElement[] = [];
  for (let i = 0; i < 3; i++) {
    const s = document.createElement('div');
    s.style.cssText = `
      width: 14px;
      height: 14px;
      border-radius: 50%;
      background: radial-gradient(circle at 35% 35%, #76ff03, #2e7d32);
      border: 1px solid #1b5e20;
      box-shadow: 0 0 6px rgba(118, 255, 3, 0.6);
    `;
    armorRow.appendChild(s);
    spheres.push(s);
  }
  rightSection.appendChild(armorRow);
  container.appendChild(rightSection);

  parent.appendChild(container);

  const forwardVal = forwardEl.querySelector('#charge-forward')!;
  const dropVal = dropEl.querySelector('#charge-drop')!;
  const boostVal = boostEl.querySelector('#charge-boost')!;

  return {
    container,
    update(player: CarState, race: RaceState) {
      forwardVal.textContent = String(player.charges ?? player.forwardCharges ?? 0);
      dropVal.textContent = String(player.dropCharges ?? 0);
      boostVal.textContent = String(player.boostCharges ?? 0);

      const currentLap = Math.min(4, Math.max(1, (player.lap?.lap ?? 0) + 1));
      lapsEl.textContent = `LAPS ${currentLap} / 4`;

      const activeHp = Math.max(0, player.armor);
      const activeSpheres = Math.ceil(activeHp / 100);

      spheres.forEach((sphere, idx) => {
        if (idx < activeSpheres) {
          // Healthy green/yellow sphere
          const isLow = activeHp <= 100;
          sphere.style.background = isLow
            ? 'radial-gradient(circle at 35% 35%, #ff5252, #c62828)'
            : 'radial-gradient(circle at 35% 35%, #76ff03, #2e7d32)';
          sphere.style.boxShadow = isLow ? '0 0 6px rgba(255, 82, 82, 0.8)' : '0 0 6px rgba(118, 255, 3, 0.6)';
        } else {
          // Empty/depleted sphere
          sphere.style.background = '#263238';
          sphere.style.boxShadow = 'none';
        }
      });
    },
  };
}
