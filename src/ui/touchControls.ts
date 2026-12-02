// src/ui/touchControls.ts - Option A mobile controls: Auto-Gas + left ergonomic combat arc + right analog joystick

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
  steer: number; // +1 left .. -1 right
  gas: boolean;
  brake: boolean;
  fire: boolean;
  drop: boolean;
  boost: boolean;
}

function makeCircleBtn(label: string, sub: string, bg: string, border: string, diameter: number, fontSize = 10): HTMLDivElement {
  const btn = document.createElement('div');
  btn.setAttribute('role', 'button');
  btn.style.cssText = `
    position:absolute;width:${diameter}px;height:${diameter}px;border-radius:50%;
    background:${bg};border:2px solid ${border};color:#fff;font-family:'Press Start 2P',monospace;font-size:${fontSize}px;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3px;
    user-select:none;-webkit-user-select:none;touch-action:none;pointer-events:auto;
    box-shadow:0 4px 16px rgba(0,0,0,0.5);transition:transform 0.05s,opacity 0.05s;opacity:0.88;
  `;
  btn.innerHTML = `<span>${label}</span>${sub ? `<span style="font-size:6px;opacity:0.85">${sub}</span>` : ''}`;
  return btn;
}

/**
 * Option A ergonomic mobile racing controls:
 * - Auto-Gas ON by default (toggleable pill top-left) so the left thumb is 100% free for the weapon arc!
 * - Left thumb arc: big FIRE button + NITRO/JUMP + MINE + DRIFT/BRAKE
 * - Right thumb: responsive draggable analog joystick (continuous -1..+1 steer, swipe up = quick NITRO)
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
  const state: PadState = { steer: 0, gas: false, brake: false, fire: false, drop: false, boost: false };

  const emit = () => {
    const gasActive = autoGas ? visibleNow && !state.brake : state.gas;
    onInput({
      throttle: (gasActive ? 1 : 0) - (state.brake ? 1 : 0),
      steer: state.steer,
      fire: state.fire,
      drop: state.drop,
      boost: state.boost,
      hardTurn: state.brake && Math.abs(state.steer) > 0.2,
    });
  };

  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.style.cssText = `
    position:fixed;inset:0;display:none;pointer-events:none;z-index:45;touch-action:none;
    user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  `;

  // Auto-Gas toggle pill (bottom-center subtle pill so it never blocks HUD/minimap)
  const autoGasPill = document.createElement('div');
  autoGasPill.setAttribute('role', 'button');
  autoGasPill.style.cssText = `
    position:absolute;bottom:max(10px,env(safe-area-inset-bottom,10px));left:50%;transform:translateX(-50%);
    padding:6px 12px;border-radius:999px;background:rgba(15,23,42,0.78);border:1.5px solid #4ade80;
    color:#4ade80;font-family:'Press Start 2P',monospace;font-size:7px;
    pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;opacity:0.85;
  `;

  // LEFT THUMB ARC: FIRE (large main), NITRO (top), MINE (right-top), DRIFT/BRAKE (bottom-right), manual GAS (only if Auto-Gas OFF)
  const leftZone = document.createElement('div');
  leftZone.style.cssText = `
    position:absolute;left:max(14px,env(safe-area-inset-left,14px));
    bottom:max(14px,env(safe-area-inset-bottom,14px));
    width:205px;height:185px;pointer-events:none;touch-action:none;
  `;

  const btnFire = makeCircleBtn('FIRE', 'PLASMA', 'rgba(14,116,144,0.88)', '#38bdf8', 84, 11);
  btnFire.style.left = '8px';
  btnFire.style.bottom = '10px';

  const btnBoost = makeCircleBtn('NITRO', 'JUMP', 'rgba(161,98,7,0.88)', '#facc15', 66, 9);
  btnBoost.style.left = '20px';
  btnBoost.style.bottom = '104px';

  const btnDrop = makeCircleBtn('MINE', 'DROP', 'rgba(180,83,9,0.88)', '#fbbf24', 64, 9);
  btnDrop.style.left = '98px';
  btnDrop.style.bottom = '86px';

  const btnBrake = makeCircleBtn('DRIFT', 'BRAKE', 'rgba(127,29,29,0.84)', '#f87171', 64, 8);
  btnBrake.style.left = '106px';
  btnBrake.style.bottom = '12px';

  const btnGas = makeCircleBtn('GAS', 'HOLD', 'rgba(21,128,61,0.9)', '#4ade80', 74, 11);
  btnGas.style.left = '106px';
  btnGas.style.bottom = '12px';
  btnGas.style.display = 'none';

  leftZone.append(btnFire, btnBoost, btnDrop, btnBrake, btnGas);

  const syncAutoGasUi = () => {
    autoGasPill.textContent = autoGas ? 'AUTO-GAS: ON' : 'AUTO-GAS: OFF';
    autoGasPill.style.borderColor = autoGas ? '#4ade80' : '#94a3b8';
    autoGasPill.style.color = autoGas ? '#4ade80' : '#cbd5e1';
    btnGas.style.display = autoGas ? 'none' : 'flex';
    btnBrake.style.display = autoGas ? 'flex' : 'none';
    emit();
  };
  autoGasPill.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  autoGasPill.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    autoGas = !autoGas;
    syncAutoGasUi();
  });

  // RIGHT THUMB: Responsive draggable analog steering joystick
  const JOY_SIZE = 152;
  const KNOB_SIZE = 62;
  const MAX_RADIUS = (JOY_SIZE - KNOB_SIZE) / 2;

  const joyBase = document.createElement('div');
  joyBase.style.cssText = `
    position:absolute;right:max(18px,env(safe-area-inset-right,18px));
    bottom:max(16px,env(safe-area-inset-bottom,16px));
    width:${JOY_SIZE}px;height:${JOY_SIZE}px;border-radius:50%;
    background:radial-gradient(circle,rgba(15,23,42,0.55) 0%,rgba(15,23,42,0.85) 100%);
    border:2px solid rgba(56,189,248,0.88);box-shadow:0 6px 22px rgba(0,0,0,0.55),inset 0 0 18px rgba(56,189,248,0.24);
    display:flex;align-items:center;justify-content:center;
    pointer-events:auto;touch-action:none;user-select:none;-webkit-user-select:none;
  `;

  const joyArrows = document.createElement('div');
  joyArrows.style.cssText = `
    position:absolute;inset:0;display:flex;align-items:center;justify-content:space-between;
    padding:0 12px;color:rgba(148,163,184,0.55);font-family:'Press Start 2P',monospace;font-size:12px;
    pointer-events:none;
  `;
  joyArrows.innerHTML = '<span>◀</span><span>▶</span>';

  const joyKnob = document.createElement('div');
  joyKnob.style.cssText = `
    width:${KNOB_SIZE}px;height:${KNOB_SIZE}px;border-radius:50%;
    background:radial-gradient(circle at 35% 30%,#7dd3fc 0%,#0284c7 65%,#0c4a6e 100%);
    border:2px solid #e0f2fe;box-shadow:0 4px 14px rgba(0,0,0,0.6);
    pointer-events:none;transform:translate3d(0,0,0);transition:transform 0.06s ease-out;
  `;
  joyBase.append(joyArrows, joyKnob);

  // Subtle portrait orientation hint
  const rotateHint = document.createElement('div');
  rotateHint.style.cssText = `
    position:fixed;top:max(10px,env(safe-area-inset-top,10px));left:50%;transform:translateX(-50%);
    background:rgba(5,8,20,0.86);border:1px solid #38bdf8;border-radius:8px;padding:6px 12px;
    color:#facc15;font-family:'Press Start 2P',monospace;font-size:8px;display:none;z-index:60;
    pointer-events:none;white-space:nowrap;
  `;
  rotateHint.textContent = '↻ ROTATE TO LANDSCAPE FOR BEST PLAY';

  const bindHold = (el: HTMLElement, key: Exclude<keyof PadState, 'steer'>) => {
    const activePointers = new Set<number>();
    const setDown = (down: boolean) => {
      state[key] = down;
      el.style.transform = down ? 'scale(0.92)' : 'scale(1)';
      el.style.opacity = down ? '1' : '0.88';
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

  bindHold(btnFire, 'fire');
  bindHold(btnBoost, 'boost');
  bindHold(btnDrop, 'drop');
  bindHold(btnBrake, 'brake');
  bindHold(btnGas, 'gas');

  let joyPointerId: number | null = null;
  const resetJoystick = () => {
    joyPointerId = null;
    joyKnob.style.transition = 'transform 0.08s ease-out';
    joyKnob.style.transform = 'translate3d(0,0,0)';
    state.steer = 0;
    emit();
  };
  const updateJoystick = (clientX: number, clientY: number) => {
    const rect = joyBase.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    if (dist > MAX_RADIUS) {
      dx = (dx / dist) * MAX_RADIUS;
      dy = (dy / dist) * MAX_RADIUS;
    }
    joyKnob.style.transition = 'none';
    joyKnob.style.transform = `translate3d(${dx.toFixed(1)}px,${(dy * 0.45).toFixed(1)}px,0)`;
    const normX = dx / MAX_RADIUS; // -1 left .. +1 right
    const deadzone = 0.06;
    if (Math.abs(normX) < deadzone) {
      state.steer = 0;
    } else {
      // Aggressive concave response curve for instant arcade bite on small thumb movements
      const scaled = Math.pow((Math.abs(normX) - deadzone) / (1 - deadzone), 0.75);
      // Sim steer: +1 = left (CCW), -1 = right (CW)
      state.steer = normX > 0 ? -scaled : scaled;
    }
    emit();
  };

  joyBase.addEventListener('touchstart', (e) => e.preventDefault(), { passive: false });
  joyBase.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    if (joyPointerId !== null) return;
    joyPointerId = e.pointerId;
    joyBase.setPointerCapture?.(e.pointerId);
    updateJoystick(e.clientX, e.clientY);
  });
  joyBase.addEventListener('pointermove', (e) => {
    if (e.pointerId !== joyPointerId) return;
    e.preventDefault();
    updateJoystick(e.clientX, e.clientY);
  });
  const endJoy = (e: PointerEvent) => {
    if (e.pointerId !== joyPointerId) return;
    resetJoystick();
  };
  joyBase.addEventListener('pointerup', endJoy);
  joyBase.addEventListener('pointercancel', endJoy);

  const updateOrientationHint = () => {
    const portrait = window.innerHeight > window.innerWidth;
    rotateHint.style.display = portrait && root.style.display !== 'none' ? 'block' : 'none';
  };
  window.addEventListener('resize', updateOrientationHint);

  syncAutoGasUi();
  root.append(leftZone, autoGasPill, joyBase, rotateHint);
  parent.appendChild(root);

  return {
    enabled: true,
    setVisible(visible: boolean) {
      visibleNow = visible;
      root.style.display = visible ? 'block' : 'none';
      if (!visible) {
        state.gas = state.brake = state.fire = state.drop = state.boost = false;
        resetJoystick();
      } else {
        emit();
      }
      updateOrientationHint();
    },
    destroy() {
      window.removeEventListener('resize', updateOrientationHint);
      root.remove();
    },
  };
}
