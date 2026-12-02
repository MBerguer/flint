// src/ui/touchControls.ts - Mobile/tablet arcade controls: left GAS/combat + right draggable analog joystick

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

function makeButton(label: string, sub: string, bg: string, border: string, size: string): HTMLDivElement {
  const btn = document.createElement('div');
  btn.setAttribute('role', 'button');
  btn.style.cssText = `
    ${size};border-radius:16px;background:${bg};border:2px solid ${border};
    color:#fff;font-family:'Press Start 2P',monospace;font-size:10px;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
    user-select:none;-webkit-user-select:none;touch-action:none;pointer-events:auto;
    box-shadow:0 4px 16px rgba(0,0,0,0.45);transition:transform 0.05s,opacity 0.05s;opacity:0.86;
  `;
  btn.innerHTML = `<span>${label}</span>${sub ? `<span style="font-size:7px;opacity:0.82">${sub}</span>` : ''}`;
  return btn;
}

/**
 * Mounts mobile racing controls:
 * - Left: GAS pedal, BRAKE/DRIFT, and FIRE / MINE / NITRO combat buttons
 * - Right: real draggable analog steering joystick (continuous -1..+1 steer)
 */
export function createTouchControls(
  parent: HTMLElement,
  onInput: (state: InputState) => void,
): TouchControlsHandle {
  const enabled = isTouchDevice();
  if (!enabled) {
    return { enabled: false, setVisible: () => {}, destroy: () => {} };
  }

  const state: PadState = { steer: 0, gas: false, brake: false, fire: false, drop: false, boost: false };

  const emit = () => {
    onInput({
      throttle: (state.gas ? 1 : 0) - (state.brake ? 1 : 0),
      steer: state.steer,
      fire: state.fire,
      drop: state.drop,
      boost: state.boost,
      hardTurn: state.brake && Math.abs(state.steer) > 0.25,
    });
  };

  const root = document.createElement('div');
  root.id = 'touch-controls';
  root.style.cssText = `
    position:fixed;inset:0;display:none;pointer-events:none;z-index:45;touch-action:none;
    user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;
  `;

  // LEFT CLUSTER: Combat row (FIRE / MINE / NITRO) + GAS + BRAKE/DRIFT
  const leftCluster = document.createElement('div');
  leftCluster.style.cssText = `
    position:absolute;left:max(14px,env(safe-area-inset-left,14px));
    bottom:max(16px,env(safe-area-inset-bottom,16px));
    display:flex;flex-direction:column;gap:10px;align-items:flex-start;touch-action:none;
  `;
  const combatRow = document.createElement('div');
  combatRow.style.cssText = 'display:flex;gap:8px;touch-action:none;';
  const btnFire = makeButton('FIRE', 'PLASMA', 'rgba(14,116,144,0.8)', 'rgba(56,189,248,0.92)', 'width:66px;height:52px');
  const btnDrop = makeButton('MINE', 'DROP', 'rgba(180,83,9,0.8)', 'rgba(251,191,36,0.92)', 'width:66px;height:52px');
  const btnBoost = makeButton('NITRO', 'JUMP', 'rgba(161,98,7,0.84)', 'rgba(250,204,21,0.95)', 'width:66px;height:52px');
  combatRow.append(btnFire, btnDrop, btnBoost);

  const pedalRow = document.createElement('div');
  pedalRow.style.cssText = 'display:flex;gap:10px;align-items:center;touch-action:none;';
  const btnGas = makeButton('GAS', 'HOLD', 'rgba(21,128,61,0.86)', 'rgba(74,222,128,0.95)', 'width:128px;height:74px;font-size:14px');
  const btnBrake = makeButton('DRIFT', 'BRAKE', 'rgba(127,29,29,0.8)', 'rgba(248,113,113,0.88)', 'width:76px;height:74px;font-size:9px');
  pedalRow.append(btnGas, btnBrake);
  leftCluster.append(combatRow, pedalRow);

  // RIGHT CLUSTER: Draggable analog steering joystick
  const JOY_SIZE = 144;
  const KNOB_SIZE = 60;
  const MAX_RADIUS = (JOY_SIZE - KNOB_SIZE) / 2;

  const joyBase = document.createElement('div');
  joyBase.style.cssText = `
    position:absolute;right:max(18px,env(safe-area-inset-right,18px));
    bottom:max(16px,env(safe-area-inset-bottom,16px));
    width:${JOY_SIZE}px;height:${JOY_SIZE}px;border-radius:50%;
    background:radial-gradient(circle,rgba(15,23,42,0.55) 0%,rgba(15,23,42,0.82) 100%);
    border:2px solid rgba(56,189,248,0.82);box-shadow:0 6px 22px rgba(0,0,0,0.5),inset 0 0 18px rgba(56,189,248,0.22);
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

  // Multi-touch hold binding for action/pedal buttons (also prevents iOS double-tap zoom)
  const bindHold = (el: HTMLElement, key: Exclude<keyof PadState, 'steer'>) => {
    const activePointers = new Set<number>();
    const setDown = (down: boolean) => {
      state[key] = down;
      el.style.transform = down ? 'scale(0.93)' : 'scale(1)';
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

  bindHold(btnGas, 'gas');
  bindHold(btnBrake, 'brake');
  bindHold(btnFire, 'fire');
  bindHold(btnDrop, 'drop');
  bindHold(btnBoost, 'boost');

  // Draggable analog joystick logic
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
    const deadzone = 0.1;
    if (Math.abs(normX) < deadzone) {
      state.steer = 0;
    } else {
      const scaled = (Math.abs(normX) - deadzone) / (1 - deadzone);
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

  root.append(leftCluster, joyBase, rotateHint);
  parent.appendChild(root);

  return {
    enabled: true,
    setVisible(visible: boolean) {
      root.style.display = visible ? 'block' : 'none';
      if (!visible) {
        state.gas = state.brake = state.fire = state.drop = state.boost = false;
        resetJoystick();
      }
      updateOrientationHint();
    },
    destroy() {
      window.removeEventListener('resize', updateOrientationHint);
      root.remove();
    },
  };
}
