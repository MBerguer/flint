// src/ui/touchControls.ts - Auto-Gas mobile controls: outer LEFT/RIGHT steer + dynamic weapon bar (portrait & landscape safe)

import type { InputState } from '../sim/types';
import type { CarModelType } from '../render/carMesh';

export interface TouchControlsHandle {
  readonly enabled: boolean;
  setVisible(visible: boolean): void;
  setVehicle(model?: CarModelType): void;
  destroy(): void;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (window.location.search.includes('touch=1')) return true;
  if (navigator.webdriver) return false;
  const coarse = typeof window.matchMedia === 'function' && window.matchMedia('(pointer: coarse)').matches;
  return coarse || navigator.maxTouchPoints > 0;
}

interface PadState {
  left: boolean;
  right: boolean;
  gas: boolean;
  brake: boolean;
  fire: boolean;
  drop: boolean;
  boost: boolean;
}

interface VehicleButtonLabels {
  fire: [string, string];
  boost: [string, string];
  drop: [string, string];
}

const VEHICLE_LABELS: Record<CarModelType, VehicleButtonLabels> = {
  dirtDevil: { fire: ['PLASMA', 'FIRE'], boost: ['JUMP', 'JETS'], drop: ['OIL', 'SLIP'] },
  marauder: { fire: ['PLASMA', 'FIRE'], boost: ['JUMP', 'JETS'], drop: ['OIL', 'SLIP'] },
  airBlade: { fire: ['MISSILE', 'FIRE'], boost: ['NITRO', 'BOOST'], drop: ['MINE', 'DROP'] },
  battleTrak: { fire: ['MISSILE', 'FIRE'], boost: ['NITRO', 'BOOST'], drop: ['MINES', 'PACK'] },
  havac: { fire: ['BEAM', 'FIRE'], boost: ['NITRO', 'BOOST'], drop: ['MINES', 'PACK'] },
};

function setBtnText(btn: HTMLElement, label: string, sub: string): void {
  btn.innerHTML = `<span>${label}</span>${sub ? `<span style="font-size:6px;opacity:0.84">${sub}</span>` : ''}`;
}

function makeBtn(label: string, sub: string, bg: string, border: string, styleExtra: string): HTMLDivElement {
  const btn = document.createElement('div');
  btn.setAttribute('role', 'button');
  btn.style.cssText = `
    ${styleExtra};background:${bg};border:2px solid ${border};color:#fff;
    font-family:'Press Start 2P',monospace;display:flex;flex-direction:column;
    align-items:center;justify-content:center;gap:4px;
    user-select:none;-webkit-user-select:none;touch-action:none;pointer-events:auto;
    box-shadow:0 4px 16px rgba(0,0,0,0.5);transition:transform 0.05s,opacity 0.05s;opacity:0.86;
  `;
  setBtnText(btn, label, sub);
  return btn;
}

/**
 * Ergonomic Auto-Gas mobile controls:
 * - Landscape: outer LEFT/RIGHT arrows at bottom edges + center quick-action bar between them
 * - Portrait: LEFT/RIGHT arrows at bottom edges + action bar stacked cleanly ABOVE them (zero overlap!)
 * - Action labels dynamically match the active vehicle's real weapons (JUMP vs NITRO, OIL vs MINE, PLASMA vs MISSILE/BEAM)
 */
export function createTouchControls(
  parent: HTMLElement,
  onInput: (state: InputState) => void,
): TouchControlsHandle {
  const enabled = isTouchDevice();
  if (!enabled) {
    return { enabled: false, setVisible: () => {}, setVehicle: () => {}, destroy: () => {} };
  }

  let autoGas = true;
  let visibleNow = false;
  let lastModel: CarModelType | undefined;
  const state: PadState = { left: false, right: false, gas: false, brake: false, fire: false, drop: false, boost: false };

  const emit = () => {
    const gasActive = autoGas ? visibleNow && !state.brake : state.gas;
    onInput({
      throttle: (gasActive ? 1 : 0) - (state.brake ? 1 : 0),
      steer: (state.left ? 1 : 0) - (state.right ? 1 : 0),
      fire: state.fire,
      drop: state.drop,
      boost: state.boost,
      hardTurn: state.brake && (state.left || state.right),
    });
  };

  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.style.cssText = `
    position:fixed;inset:0;display:none;pointer-events:none;z-index:45;touch-action:none;
    user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  `;

  // Full-half-screen invisible touch zones so tapping ANYWHERE on the left/right half steers smoothly!
  // Action buttons (z-index: 48) and ⏸ MENU (z-index: 420) sit above and call stopPropagation().
  const leftHalfZone = document.createElement('div');
  leftHalfZone.id = 'touch-steer-left-zone';
  leftHalfZone.style.cssText = `
    position:absolute;left:0;top:max(112px,calc(env(safe-area-inset-top,10px) + 104px));bottom:0;width:50%;
    pointer-events:auto;touch-action:none;z-index:44;
  `;
  const rightHalfZone = document.createElement('div');
  rightHalfZone.id = 'touch-steer-right-zone';
  rightHalfZone.style.cssText = `
    position:absolute;right:0;top:max(112px,calc(env(safe-area-inset-top,10px) + 104px));bottom:0;width:50%;
    pointer-events:auto;touch-action:none;z-index:44;
  `;

  // Outer-left & outer-right big steering visual indicators (pointers handled by full-half zones!)
  const btnLeft = makeBtn(
    '◀',
    '',
    'rgba(15,23,42,0.72)',
    'rgba(56,189,248,0.88)',
    `position:absolute;left:max(14px,env(safe-area-inset-left,14px));bottom:max(14px,env(safe-area-inset-bottom,14px));width:104px;height:104px;border-radius:22px;font-size:28px;pointer-events:none;z-index:45`,
  );
  const btnRight = makeBtn(
    '▶',
    '',
    'rgba(15,23,42,0.72)',
    'rgba(56,189,248,0.88)',
    `position:absolute;right:max(14px,env(safe-area-inset-right,14px));bottom:max(14px,env(safe-area-inset-bottom,14px));width:104px;height:104px;border-radius:22px;font-size:28px;pointer-events:none;z-index:45`,
  );

  // Action bar container (z-index: 48 so action buttons ALWAYS take priority over the half-screen steer zones)
  const centerWrap = document.createElement('div');
  centerWrap.style.cssText = `
    position:absolute;left:50%;transform:translateX(-50%);
    bottom:max(14px,env(safe-area-inset-bottom,14px));
    display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;touch-action:none;z-index:48;
  `;

  const autoGasPill = document.createElement('div');
  autoGasPill.setAttribute('role', 'button');
  autoGasPill.style.cssText = `
    padding:4px 10px;border-radius:999px;background:rgba(15,23,42,0.78);border:1.5px solid #4ade80;
    color:#4ade80;font-family:'Press Start 2P',monospace;font-size:6px;
    pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0.85;
  `;

  const actionRow = document.createElement('div');
  actionRow.style.cssText = 'display:flex;gap:10px;align-items:center;pointer-events:none;touch-action:none;';

  const btnFire = makeBtn('PLASMA', 'FIRE', 'rgba(14,116,144,0.88)', '#38bdf8', 'width:68px;height:68px;border-radius:50%;font-size:8px');
  const btnBoost = makeBtn('JUMP', 'JETS', 'rgba(161,98,7,0.88)', '#facc15', 'width:68px;height:68px;border-radius:50%;font-size:9px');
  const btnDrop = makeBtn('OIL', 'SLIP', 'rgba(180,83,9,0.88)', '#fbbf24', 'width:68px;height:68px;border-radius:50%;font-size:9px');
  const btnBrake = makeBtn('DRIFT', 'BRAKE', 'rgba(127,29,29,0.84)', '#f87171', 'width:64px;height:64px;border-radius:50%;font-size:8px');
  const btnGas = makeBtn('GAS', 'HOLD', 'rgba(21,128,61,0.9)', '#4ade80', 'width:68px;height:68px;border-radius:50%;font-size:10px;display:none');

  actionRow.append(btnFire, btnBoost, btnDrop, btnBrake, btnGas);
  centerWrap.append(autoGasPill, actionRow);

  const syncAutoGasUi = () => {
    autoGasPill.textContent = autoGas ? 'AUTO-GAS: ON' : 'AUTO-GAS: OFF';
    autoGasPill.style.borderColor = autoGas ? '#4ade80' : '#94a3b8';
    autoGasPill.style.color = autoGas ? '#4ade80' : '#cbd5e1';
    btnGas.style.display = autoGas ? 'none' : 'flex';
    emit();
  };
  autoGasPill.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
  autoGasPill.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    e.stopPropagation();
    autoGas = !autoGas;
    syncAutoGasUi();
  });

  const resetHandlers: Array<() => void> = [];
  const allPointerSets: Array<{ pointers: Set<number>; clear: () => void }> = [];

  const bindHold = (hitEl: HTMLElement, key: keyof PadState, visualEl: HTMLElement = hitEl) => {
    const activePointers = new Set<number>();
    const setDown = (down: boolean) => {
      state[key] = down;
      visualEl.style.transform = down ? 'scale(0.92)' : 'scale(1)';
      visualEl.style.opacity = down ? '1' : '0.86';
      emit();
    };
    const forceClear = () => {
      activePointers.clear();
      if (state[key] || visualEl.style.transform !== 'scale(1)') setDown(false);
    };
    resetHandlers.push(forceClear);
    allPointerSets.push({ pointers: activePointers, clear: forceClear });

    hitEl.addEventListener('touchstart', (e) => { e.preventDefault(); e.stopPropagation(); }, { passive: false });
    hitEl.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      e.stopPropagation();
      try { hitEl.setPointerCapture?.(e.pointerId); } catch { /* ignore capture error */ }
      activePointers.add(e.pointerId);
      setDown(true);
    });
    const release = (e: PointerEvent) => {
      if (!activePointers.delete(e.pointerId)) return;
      if (activePointers.size === 0) setDown(false);
    };
    hitEl.addEventListener('pointerup', release);
    hitEl.addEventListener('pointercancel', release);
    hitEl.addEventListener('lostpointercapture', release);
  };

  const resetAllInputs = () => {
    for (const fn of resetHandlers) fn();
    state.left = state.right = state.gas = state.brake = state.fire = state.drop = state.boost = false;
    emit();
  };

  // Global iOS safety nets: if a pointer ends anywhere or 0 fingers remain on screen, never leave a button stuck
  const onGlobalPointerEnd = (e: PointerEvent) => {
    for (const entry of allPointerSets) {
      if (entry.pointers.delete(e.pointerId) && entry.pointers.size === 0) entry.clear();
    }
  };
  const onGlobalTouchEnd = (e: TouchEvent) => {
    if (e.touches.length === 0) resetAllInputs();
  };
  window.addEventListener('pointerup', onGlobalPointerEnd, { passive: true });
  window.addEventListener('pointercancel', onGlobalPointerEnd, { passive: true });
  window.addEventListener('touchend', onGlobalTouchEnd, { passive: true });
  window.addEventListener('touchcancel', onGlobalTouchEnd, { passive: true });
  window.addEventListener('blur', resetAllInputs);

  bindHold(leftHalfZone, 'left', btnLeft);
  bindHold(rightHalfZone, 'right', btnRight);
  bindHold(btnFire, 'fire');
  bindHold(btnBoost, 'boost');
  bindHold(btnDrop, 'drop');
  bindHold(btnBrake, 'brake');
  bindHold(btnGas, 'gas');

  const updateLayout = () => {
    const portrait = window.innerHeight > window.innerWidth;
    if (portrait) {
      // Portrait: steer arrows at the very bottom, action row cleanly stacked ABOVE them with zero overlap
      btnLeft.style.width = '120px';
      btnLeft.style.height = '92px';
      btnRight.style.width = '120px';
      btnRight.style.height = '92px';
      centerWrap.style.bottom = 'max(120px, calc(env(safe-area-inset-bottom, 14px) + 108px))';
      actionRow.style.gap = '8px';
    } else {
      // Landscape: arrows on outer edges, action row centered between them
      btnLeft.style.width = '104px';
      btnLeft.style.height = '104px';
      btnRight.style.width = '104px';
      btnRight.style.height = '104px';
      centerWrap.style.bottom = 'max(14px, env(safe-area-inset-bottom, 14px))';
      actionRow.style.gap = '10px';
    }
  };
  window.addEventListener('resize', updateLayout);
  window.addEventListener('orientationchange', () => {
    updateLayout();
    setTimeout(updateLayout, 200);
  });

  syncAutoGasUi();
  updateLayout();
  root.append(leftHalfZone, rightHalfZone, btnLeft, centerWrap, btnRight);
  parent.appendChild(root);

  return {
    enabled: true,
    setVisible(visible: boolean) {
      visibleNow = visible;
      root.style.display = visible ? 'block' : 'none';
      if (!visible) {
        resetAllInputs();
      } else {
        emit();
      }
      updateLayout();
    },
    setVehicle(model?: CarModelType) {
      const m = model ?? 'dirtDevil';
      if (m === lastModel) return;
      lastModel = m;
      const spec = VEHICLE_LABELS[m] ?? VEHICLE_LABELS.dirtDevil;
      setBtnText(btnFire, spec.fire[0], spec.fire[1]);
      setBtnText(btnBoost, spec.boost[0], spec.boost[1]);
      setBtnText(btnDrop, spec.drop[0], spec.drop[1]);
    },
    destroy() {
      window.removeEventListener('resize', updateLayout);
      window.removeEventListener('pointerup', onGlobalPointerEnd);
      window.removeEventListener('pointercancel', onGlobalPointerEnd);
      window.removeEventListener('touchend', onGlobalTouchEnd);
      window.removeEventListener('touchcancel', onGlobalTouchEnd);
      window.removeEventListener('blur', resetAllInputs);
      root.remove();
    },
  };
}
