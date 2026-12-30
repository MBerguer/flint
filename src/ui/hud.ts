import '@fontsource/press-start-2p/400.css';
import type { CarState } from '../sim/car';
import type { RaceState } from '../sim/race';
import type { CameraMode, HudStyle } from '../core/storage';
import { formatKeyCode, getKeyBindings } from '../core/keyBindings';
import { isTouchDevice } from './touchControls';

export interface HudHandle {
  container: HTMLElement;
  update(player: CarState, race: RaceState): void;
  setStyle(style: HudStyle): void;
  updateTelemetry(speedKmh: number, cameraMode: CameraMode, songTitle: string, replayLabel?: string): void;
}

/**
 * The SNES race HUD (docs/ART-TARGET.md "HUD"): no panels, pixel font with a hard black shadow, three charge icons
 * with counts across the top, "LAPS n" top right with the armor spheres under it. The minimap sits top left.
 */
const FONT = `'Press Start 2P', monospace`;
const SHADOW = '3px 3px 0 #000, -1px -1px 0 #000, 1px -1px 0 #000, -1px 1px 0 #000';

/** Crisp beveled 16-bit inline SVG icons per vehicle armament (SNES-authentic). */
const ICONS = {
  plasma: `<svg width="36" height="26" viewBox="0 0 36 26"><rect x="2" y="8" width="22" height="9" rx="1" fill="#e2e8f0" stroke="#000" stroke-width="2"/><rect x="4" y="10" width="18" height="3" fill="#94a3b8"/><rect x="24" y="10" width="8" height="5" fill="#cbd5e1" stroke="#000" stroke-width="2"/><circle cx="33" cy="12.5" r="2.5" fill="#38bdf8"/><rect x="6" y="17" width="7" height="7" fill="#64748b" stroke="#000" stroke-width="2"/></svg>`,
  missile: `<svg width="36" height="26" viewBox="0 0 36 26"><path d="M3 13 L9 8 L24 8 L33 13 L24 18 L9 18 Z" fill="#e2e8f0" stroke="#000" stroke-width="2"/><path d="M24 8 L33 13 L24 18 Z" fill="#ef4444" stroke="#000" stroke-width="1.5"/><path d="M2 10 L7 13 L2 16 Z" fill="#f97316"/></svg>`,
  beam: `<svg width="36" height="26" viewBox="0 0 36 26"><rect x="2" y="8" width="14" height="10" rx="2" fill="#facc15" stroke="#000" stroke-width="2"/><rect x="16" y="10" width="18" height="6" fill="#f43f5e" stroke="#000" stroke-width="1.5"/><rect x="17" y="12" width="16" height="2" fill="#fef08a"/></svg>`,
  oil: `<svg width="32" height="26" viewBox="0 0 32 26"><ellipse cx="16" cy="15" rx="13" ry="7" fill="#111827" stroke="#6d28d9" stroke-width="2"/><ellipse cx="13" cy="13" rx="6" ry="2.5" fill="#38bdf8" opacity="0.55"/><circle cx="24" cy="18" r="3" fill="#111827" stroke="#6d28d9" stroke-width="1.5"/></svg>`,
  mine: `<svg width="32" height="26" viewBox="0 0 32 26"><rect x="4" y="6" width="24" height="16" rx="3" fill="#cbd5e1" stroke="#000" stroke-width="2"/><rect x="9" y="10" width="14" height="8" fill="#334155" stroke="#000" stroke-width="2"/><circle cx="16" cy="14" r="2.6" fill="#ef4444"/><rect x="13" y="2" width="6" height="4" fill="#94a3b8" stroke="#000" stroke-width="2"/></svg>`,
  scatter: `<svg width="32" height="26" viewBox="0 0 32 26"><circle cx="8" cy="17" r="5" fill="#475569" stroke="#000" stroke-width="2"/><circle cx="8" cy="17" r="1.8" fill="#ef4444"/><circle cx="16" cy="9" r="5" fill="#475569" stroke="#000" stroke-width="2"/><circle cx="16" cy="9" r="1.8" fill="#facc15"/><circle cx="24" cy="17" r="5" fill="#475569" stroke="#000" stroke-width="2"/><circle cx="24" cy="17" r="1.8" fill="#ef4444"/></svg>`,
  jump: `<svg width="28" height="26" viewBox="0 0 28 26"><path d="M8 2 L20 2 L20 6 L16 6 L16 19 L20 23 L8 23 L12 19 L12 6 L8 6 Z" fill="#e2e8f0" stroke="#000" stroke-width="2"/><path d="M10 25 L14 17 L18 25" fill="#f97316"/><path d="M12 24 L14 19 L16 24" fill="#fde047"/></svg>`,
  nitro: `<svg width="28" height="26" viewBox="0 0 28 26"><rect x="8" y="4" width="12" height="14" rx="3" fill="#38bdf8" stroke="#000" stroke-width="2"/><rect x="11" y="1" width="6" height="4" fill="#e2e8f0" stroke="#000" stroke-width="1.5"/><path d="M9 18 L14 25 L19 18 Z" fill="#f97316"/><path d="M11 18 L14 23 L17 18 Z" fill="#fef08a"/></svg>`,
};

function slot(id: string, icon: string, showKeyHint: boolean): HTMLDivElement {
  const el = document.createElement('div');
  el.style.cssText = 'display:flex;flex-direction:column;align-items:center;gap:3px;';
  const hintHtml = showKeyHint
    ? `<span class="hud-key-hint" style="font-size:7px;line-height:1.1;color:#cbd5e1;background:rgba(15,23,42,0.78);border:1px solid rgba(148,163,184,0.55);border-radius:3px;padding:2px 5px;text-shadow:none;white-space:nowrap;"></span>`
    : '';
  el.innerHTML = `<div style="display:flex;align-items:center;gap:8px;"><span class="hud-icon">${icon}</span><span id="${id}" style="font-size:18px">0</span></div>${hintHtml}`;
  return el;
}

export function createHud(parent: HTMLElement, playerId = 0): HudHandle {
  const container = document.createElement('div');
  container.id = playerId === 0 ? 'snes-hud' : `snes-hud-p${playerId}`;
  container.classList.add('snes-hud', `snes-hud-p${playerId}`);
  const isMobile = isTouchDevice();
  const topPos = playerId === 1 ? 'calc(50% + 10px)' : (isMobile ? 'max(10px, env(safe-area-inset-top, 10px))' : '12px');
  container.style.cssText = `
    position: absolute; top: ${topPos}; left: 0; right: 0;
    display: flex; justify-content: space-between; align-items: flex-start;
    padding: 0 22px 0 190px;
    font-family: ${FONT}; color: #fff; text-shadow: ${SHADOW};
    user-select: none; pointer-events: none; box-sizing: border-box;
  `;

  const leftCol = document.createElement('div');
  leftCol.style.cssText = 'display:flex;flex-direction:column;align-items:flex-start;gap:5px;';

  const charges = document.createElement('div');
  charges.id = 'hud-charges';
  charges.style.cssText = 'display:flex;gap:14px;align-items:flex-start;margin-top:4px;';
  const fwdSlot = slot('charge-forward', ICONS.plasma, !isMobile);
  const dropSlot = slot('charge-drop', ICONS.oil, !isMobile);
  const boostSlot = slot('charge-boost', ICONS.jump, !isMobile);
  charges.append(fwdSlot, dropSlot, boostSlot);
  leftCol.appendChild(charges);

  // Compact drive & drift legend (visible on desktop for both 1P and 2P split-screen)
  const driveHint = document.createElement('div');
  driveHint.className = 'hud-drive-legend';
  driveHint.style.cssText = isMobile
    ? 'display:none;'
    : 'font-size:7px;color:#94a3b8;background:rgba(15,23,42,0.68);border:1px solid rgba(100,116,139,0.4);border-radius:3px;padding:3px 7px;text-shadow:none;letter-spacing:0.4px;white-space:nowrap;';
  leftCol.appendChild(driveHint);
  container.appendChild(leftCol);

  const status = document.createElement('div');
  status.id = 'hud-status';
  status.style.cssText = 'display:flex;flex-direction:column;align-items:flex-end;gap:8px;flex-shrink:0;';
  const laps = document.createElement('div');
  laps.id = 'hud-laps';
  laps.style.cssText = 'font-size:26px;letter-spacing:2px;white-space:nowrap;';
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
  let lastModel = '';
  let lastLap = -1;
  let lastLit = -1;
  let lastLow = false;
  let hudStyle: HudStyle = 'classic';
  let lastSpeed = -1;
  let lastMeta = '';
  let lastLegendKey = '';

  const fwdHintEl = fwdSlot.querySelector('.hud-key-hint');
  const dropHintEl = dropSlot.querySelector('.hud-key-hint');
  const boostHintEl = boostSlot.querySelector('.hud-key-hint');

  const syncKeyLegends = (model: string) => {
    if (isMobile) return;
    const b = getKeyBindings()[playerId] ?? getKeyBindings()[0];
    const dropLabel = (model === 'battleTrak' || model === 'havac') ? 'SCATTER' : model === 'airBlade' ? 'MINE' : 'OIL';
    const boostLabel = (model === 'dirtDevil' || model === 'marauder') ? 'JUMP' : 'NITRO';
    const sig = `${b.up}|${b.down}|${b.left}|${b.right}|${b.fire}|${b.drop}|${b.boost}|${b.hard}|${dropLabel}|${boostLabel}`;
    if (sig === lastLegendKey) return;
    lastLegendKey = sig;
    if (fwdHintEl) fwdHintEl.textContent = `[${formatKeyCode(b.fire)}] FIRE`;
    if (dropHintEl) dropHintEl.textContent = `[${formatKeyCode(b.drop)}] ${dropLabel}`;
    if (boostHintEl) boostHintEl.textContent = `[${formatKeyCode(b.boost)}] ${boostLabel}`;
    const pTag = playerId === 1 ? 'P2 ' : '';
    const driveKeys = `${formatKeyCode(b.up)}${formatKeyCode(b.left)}${formatKeyCode(b.down)}${formatKeyCode(b.right)}`;
    driveHint.textContent = `${pTag}${driveKeys} DRIVE • [${formatKeyCode(b.hard)}] DRIFT`;
  };
  syncKeyLegends('dirtDevil');

  // 2027 Tactical telemetry dock (positioned cleanly without colliding with Dynamic Island, banner or touch buttons)
  const dock = document.createElement('div');
  dock.id = playerId === 0 ? 'hud-tactical-dock' : `hud-tactical-dock-p${playerId}`;
  dock.style.cssText = `
    position: fixed; ${isMobile ? 'top: max(56px, calc(env(safe-area-inset-top, 10px) + 46px));' : 'bottom: 14px;'}
    left: 50%; transform: translateX(-50%);
    display: none; align-items: center; gap: ${isMobile ? '8px' : '16px'}; max-width: 92vw;
    background: rgba(6, 12, 26, 0.78); backdrop-filter: blur(8px);
    border: 2px solid rgba(56, 189, 248, 0.55); border-radius: 6px;
    padding: ${isMobile ? '5px 10px' : '8px 16px'}; font-family: ${FONT}; color: #e2e8f0; font-size: ${isMobile ? '7px' : '9px'};
    box-shadow: 0 0 22px rgba(14, 165, 233, 0.35); pointer-events: none; z-index: 40;
  `;

  if (isMobile && playerId === 0) {
    const syncMobileHudLayout = () => {
      const portrait = window.innerHeight > window.innerWidth;
      const mm = document.getElementById('minimap');
      if (portrait) {
        if (mm) { mm.style.width = '92px'; mm.style.height = '92px'; }
        container.style.padding = '0 max(12px, env(safe-area-inset-right, 12px)) 0 max(106px, calc(env(safe-area-inset-left, 10px) + 98px))';
        charges.style.gap = '8px';
        charges.style.flexWrap = 'wrap';
        charges.style.marginTop = '2px';
        laps.style.fontSize = '16px';
        laps.style.letterSpacing = '1px';
        dock.style.top = 'auto';
        dock.style.bottom = 'max(118px, calc(env(safe-area-inset-bottom, 14px) + 106px))';
      } else {
        if (mm) { mm.style.width = '128px'; mm.style.height = '128px'; }
        container.style.padding = '0 max(18px, env(safe-area-inset-right, 18px)) 0 max(150px, calc(env(safe-area-inset-left, 12px) + 140px))';
        charges.style.gap = '18px';
        charges.style.flexWrap = 'nowrap';
        charges.style.marginTop = '4px';
        laps.style.fontSize = '22px';
        laps.style.letterSpacing = '2px';
        dock.style.top = 'auto';
        dock.style.bottom = 'max(118px, calc(env(safe-area-inset-bottom, 14px) + 106px))';
      }
    };
    window.addEventListener('resize', syncMobileHudLayout);
    window.addEventListener('orientationchange', () => { syncMobileHudLayout(); setTimeout(syncMobileHudLayout, 200); });
    setTimeout(syncMobileHudLayout, 0);
  }
  const speedEl = document.createElement('span');
  speedEl.style.cssText = `color:#38bdf8;font-size:${isMobile ? '9px' : '12px'};min-width:${isMobile ? '66px' : '92px'};`;
  const barWrap = document.createElement('div');
  barWrap.style.cssText = `width:${isMobile ? '54px' : '110px'};height:${isMobile ? '6px' : '8px'};background:#1e293b;border-radius:4px;overflow:hidden;`;
  const barFill = document.createElement('div');
  barFill.style.cssText = 'height:100%;width:0%;background:linear-gradient(90deg,#38bdf8,#facc15,#ef4444);transition:width 0.08s;';
  barWrap.appendChild(barFill);
  const metaEl = document.createElement('span');
  metaEl.style.cssText = `color:#facc15;font-size:${isMobile ? '7px' : '8px'};max-width:${isMobile ? '170px' : '260px'};overflow:hidden;text-overflow:ellipsis;white-space:nowrap;`;
  dock.append(speedEl, barWrap, metaEl);
  if (playerId === 0) parent.appendChild(dock);

  return {
    container,
    setStyle(style: HudStyle) {
      hudStyle = style;
      dock.style.display = style === 'tactical' && container.style.display !== 'none' ? 'flex' : 'none';
    },
    updateTelemetry(speedKmh: number, cameraMode: CameraMode, songTitle: string, replayLabel?: string) {
      const showDock = (hudStyle === 'tactical' || Boolean(replayLabel)) && container.style.display !== 'none';
      dock.style.display = showDock ? 'flex' : 'none';
      if (!showDock) return;
      const rounded = Math.round(speedKmh);
      if (rounded !== lastSpeed) {
        lastSpeed = rounded;
        speedEl.textContent = `${rounded} KM/H`;
        barFill.style.width = `${Math.min(100, Math.round((rounded / 260) * 100))}%`;
      }
      const meta = replayLabel ?? `${isMobile ? '' : '[V] '}${cameraMode.toUpperCase()} • ♪ ${songTitle}`;
      if (meta !== lastMeta) {
        lastMeta = meta;
        metaEl.textContent = meta;
      }
    },
    update(player: CarState) {
      const m = player.model ?? 'dirtDevil';
      syncKeyLegends(m);
      if (m !== lastModel) {
        lastModel = m;
        const fwdIcon = m === 'havac' ? ICONS.beam : (m === 'airBlade' || m === 'battleTrak') ? ICONS.missile : ICONS.plasma;
        const dropIcon = (m === 'battleTrak' || m === 'havac') ? ICONS.scatter : m === 'airBlade' ? ICONS.mine : ICONS.oil;
        const boostIcon = (m === 'dirtDevil' || m === 'marauder') ? ICONS.jump : ICONS.nitro;
        const fi = fwdSlot.querySelector('.hud-icon');
        const di = dropSlot.querySelector('.hud-icon');
        const bi = boostSlot.querySelector('.hud-icon');
        if (fi) fi.innerHTML = fwdIcon;
        if (di) di.innerHTML = dropIcon;
        if (bi) bi.innerHTML = boostIcon;
      }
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
