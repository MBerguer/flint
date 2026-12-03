// src/ui/touchControls.ts - Auto-Gas mobile controls: outer-edge LEFT/RIGHT steer buttons + center quick-action bar

import type { InputState } from '../sim/types';

export interface TouchControlsHandle {
  readonly enabled: boolean;
  setVisible(visible: boolean): void;
  destroy(): void;
}

export function isTouchDevice(): boolean {
  if (typeof window === 'undefined' || typeof navigator === 'undefined') return false;
  if (navigator.webdriver) return false;
  if (window.location.search.includes('touch=1')) return true;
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
  btn.innerHTML = `<span>${label}</span>${sub ? `<span style="font-size:6px;opacity:0.82">${sub}</span>` : ''}`;
  return btn;
}

/**
 * Ergonomic Auto-Gas mobile controls:
 * - Outer left edge: large LEFT (◀) steer button
 * - Outer right edge: large RIGHT (▶) steer button
 * - Bottom center: quick-tap action bar (FIRE, NITRO, MINE, DRIFT/BRAKE) reachable by either thumb
 */
export function createTouchControls(
  parent: HTMLElement,
  onInput: (state: InputState) => void,
): TouchControlsHandle {
  const enabled = isTouchDevice();
  if (!enabled) {
    return { enabled: false, setVisible: () => {}, destroy: () => {} };
  }

  let autoGas = true;
  let visibleNow = false;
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

  // Outer-left & outer-right big steering buttons
  const btnLeft = makeBtn(
    '◀',
    '',
    'rgba(15,23,42,0.78)',
    'rgba(56,189,248,0.9)',
    `position:absolute;left:max(14px,env(safe-area-inset-left,14px));bottom:max(16px,env(safe-area-inset-bottom,16px));width:104px;height:104px;border-radius:22px;font-size:28px`,
  );
  const btnRight = makeBtn(
    '▶',
    '',
    'rgba(15,23,42,0.78)',
    'rgba(56,189,248,0.9)',
    `position:absolute;right:max(14px,env(safe-area-inset-right,14px));bottom:max(16px,env(safe-area-inset-bottom,16px));width:104px;height:104px;border-radius:22px;font-size:28px`,
  );

  // Center quick-action bar reachable by both thumbs
  const centerWrap = document.createElement('div');
  centerWrap.style.cssText = `
    position:absolute;left:50%;transform:translateX(-50%);
    bottom:max(14px,env(safe-area-inset-bottom,14px));
    display:flex;flex-direction:column;align-items:center;gap:8px;pointer-events:none;touch-action:none;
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

  const btnFire = makeBtn('FIRE', 'PLASMA', 'rgba(14,116,144,0.88)', '#38bdf8', 'width:68px;height:68px;border-radius:50%;font-size:9px');
  const btnBoost = makeBtn('NITRO', 'JUMP', 'rgba(161,98,7,0.88)', '#facc15', 'width:68px;height:68px;border-radius:50%;font-size:9px');
  const btnDrop = makeBtn('MINE', 'DROP', 'rgba(180,83,9,0.88)', '#fbbf24', 'width:68px;height:68px;border-radius:50%;font-size:9px');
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
  autoGasPill.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  autoGasPill.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    autoGas = !autoGas;
    syncAutoGasUi();
  });

  // Subtle portrait orientation hint
  const rotateHint = document.createElement('div');
  rotateHint.style.cssText = `
    position:fixed;top:max(10px,env(safe-area-inset-top,10px));left:50%;transform:translateX(-50%);
    background:rgba(5,8,20,0.86);border:1px solid #38bdf8;border-radius:8px;padding:6px 12px;
    color:#facc15;font-family:'Press Start 2P',monospace;font-size:8px;display:none;z-index:60;
    pointer-events:none;white-space:nowrap;
  `;
  rotateHint.textContent = '↻ ROTATE TO LANDSCAPE FOR BEST PLAY';

  const bindHold = (el: HTMLElement, key: keyof PadState) => {
    const activePointers = new Set<number>();
    const setDown = (down: boolean) => {
      state[key] = down;
      el.style.transform = down ? 'scale(0.92)' : 'scale(1)';
      el.style.opacity = down ? '1' : '0.86';
      emit();
    };
    el.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
    el.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      el.setPointerCapture?.(e.pointerId);
      activePointers.add(e.pointerId);
      setDown(true);
    });
    const release = (e: PointerEvent) => {
      if (!activePointers.delete(e.pointerId)) return;
      if (activePointers.size === 0) setDown(false);
    };
    el.addEventListener('pointerup', release);
    el.addEventListener('pointercancel', release);
  };

  bindHold(btnLeft, 'left');
  bindHold(btnRight, 'right');
  bindHold(btnFire, 'fire');
  bindHold(btnBoost, 'boost');
  bindHold(btnDrop, 'drop');
  bindHold(btnBrake, 'brake');
  bindHold(btnGas, 'gas');

  const updateOrientationHint = () => {
    const portrait = window.innerHeight > window.innerWidth;
    rotateHint.style.display = portrait && root.style.display !== 'none' ? 'block' : 'none';
  };
  window.addEventListener('resize', updateOrientationHint);

  syncAutoGasUi();
  root.append(btnLeft, centerWrap, btnRight, rotateHint);
  parent.appendChild(root);

  return {
    enabled: true,
    setVisible(visible: boolean) {
      visibleNow = visible;
      root.style.display = visible ? 'block' : 'none';
      if (!visible) {
        state.left = state.right = state.gas = state.brake = state.fire = state.drop = state.boost = false;
      }
      emit();
      updateOrientationHint();
    },
    destroy() {
      window.removeEventListener('resize', updateOrientationHint);
      root.remove();
    },
  };
}
