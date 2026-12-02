// src/ui/touchControls.ts - Responsive mobile/tablet arcade touch overlay with multi-touch & iOS safe areas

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

function makeButton(
  label: string,
  sub: string,
  bg: string,
  border: string,
  size: string,
): HTMLDivElement {
  const btn = document.createElement('div');
  btn.setAttribute('role', 'button');
  btn.style.cssText = `
    ${size};border-radius:16px;background:${bg};border:2px solid ${border};
    color:#fff;font-family:'Press Start 2P',monospace;font-size:10px;
    display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;
    user-select:none;-webkit-user-select:none;touch-action:none;pointer-events:auto;
    box-shadow:0 4px 16px rgba(0,0,0,0.45);transition:transform 0.05s,opacity 0.05s;opacity:0.84;
  `;
  btn.innerHTML = `<span>${label}</span>${sub ? `<span style="font-size:7px;opacity:0.8">${sub}</span>` : ''}`;
  return btn;
}

/**
 * Mounts an ergonomic landscape touch controller (left: steer + drift/brake, right: gas + fire/mine/nitro)
 * plus a portrait rotate hint. Automatically disabled on desktop/headless browsers unless `?touch=1`.
 */
export function createTouchControls(
  parent: HTMLElement,
  onInput: (state: InputState) => void,
): TouchControlsHandle {
  const enabled = isTouchDevice();
  if (!enabled) {
    return { enabled: false, setVisible: () => {}, destroy: () => {} };
  }

  const state: PadState = {
    left: false,
    right: false,
    gas: false,
    brake: false,
    fire: false,
    drop: false,
    boost: false,
  };

  const emit = () => {
    onInput({
      throttle: (state.gas ? 1 : 0) - (state.brake ? 1 : 0),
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
    position:fixed;inset:0;display:none;pointer-events:none;z-index:45;
    padding:env(safe-area-inset-top,8px) max(14px,env(safe-area-inset-right,14px))
            max(14px,env(safe-area-inset-bottom,14px)) max(14px,env(safe-area-inset-left,14px));
  `;

  // Left cluster: Steer Left / Right + Brake/Drift
  const leftCluster = document.createElement('div');
  leftCluster.style.cssText = 'position:absolute;left:max(14px,env(safe-area-inset-left,14px));bottom:max(16px,env(safe-area-inset-bottom,16px));display:flex;flex-direction:column;gap:10px;align-items:flex-start;';
  const steerRow = document.createElement('div');
  steerRow.style.cssText = 'display:flex;gap:12px;';

  const btnLeft = makeButton('◀', '', 'rgba(15,23,42,0.72)', 'rgba(56,189,248,0.75)', 'width:76px;height:76px;font-size:22px');
  const btnRight = makeButton('▶', '', 'rgba(15,23,42,0.72)', 'rgba(56,189,248,0.75)', 'width:76px;height:76px;font-size:22px');
  const btnBrake = makeButton('DRIFT', 'BRAKE', 'rgba(127,29,29,0.72)', 'rgba(248,113,113,0.75)', 'width:164px;height:44px');
  steerRow.append(btnLeft, btnRight);
  leftCluster.append(btnBrake, steerRow);

  // Right cluster: Combat row (FIRE / MINE / NITRO) + large GAS pedal
  const rightCluster = document.createElement('div');
  rightCluster.style.cssText = 'position:absolute;right:max(14px,env(safe-area-inset-right,14px));bottom:max(16px,env(safe-area-inset-bottom,16px));display:flex;flex-direction:column;gap:10px;align-items:flex-end;';
  const combatRow = document.createElement('div');
  combatRow.style.cssText = 'display:flex;gap:10px;';

  const btnFire = makeButton('FIRE', 'PLASMA', 'rgba(14,116,144,0.78)', 'rgba(56,189,248,0.9)', 'width:68px;height:56px');
  const btnDrop = makeButton('MINE', 'DROP', 'rgba(180,83,9,0.78)', 'rgba(251,191,36,0.9)', 'width:68px;height:56px');
  const btnBoost = makeButton('NITRO', 'JUMP', 'rgba(161,98,7,0.82)', 'rgba(250,204,21,0.95)', 'width:68px;height:56px');
  const btnGas = makeButton('GAS', 'HOLD', 'rgba(21,128,61,0.82)', 'rgba(74,222,128,0.95)', 'width:152px;height:66px;font-size:13px');
  combatRow.append(btnFire, btnDrop, btnBoost);
  rightCluster.append(combatRow, btnGas);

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
      el.style.transform = down ? 'scale(0.93)' : 'scale(1)';
      el.style.opacity = down ? '1' : '0.84';
      emit();
    };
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
  bindHold(btnBrake, 'brake');
  bindHold(btnGas, 'gas');
  bindHold(btnFire, 'fire');
  bindHold(btnDrop, 'drop');
  bindHold(btnBoost, 'boost');

  const updateOrientationHint = () => {
    const portrait = window.innerHeight > window.innerWidth;
    rotateHint.style.display = portrait && root.style.display !== 'none' ? 'block' : 'none';
  };
  window.addEventListener('resize', updateOrientationHint);

  root.append(leftCluster, rightCluster, rotateHint);
  parent.appendChild(root);

  return {
    enabled: true,
    setVisible(visible: boolean) {
      root.style.display = visible ? 'block' : 'none';
      if (!visible) {
        state.left = state.right = state.gas = state.brake = state.fire = state.drop = state.boost = false;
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
