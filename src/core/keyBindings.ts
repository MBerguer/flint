// src/core/keyBindings.ts - Customizable keyboard bindings persisted in localStorage

export type ControlAction = 'up' | 'down' | 'left' | 'right' | 'fire' | 'drop' | 'boost' | 'hard';

export type PlayerKeyBindings = Record<ControlAction, string>;

const STORAGE_KEY = 'flint_racer_key_bindings_v2';

export const DEFAULT_KEY_BINDINGS: [PlayerKeyBindings, PlayerKeyBindings] = [
  {
    up: 'ArrowUp',
    down: 'ArrowDown',
    left: 'ArrowLeft',
    right: 'ArrowRight',
    fire: 'KeyM',
    drop: 'Comma',
    boost: 'Period',
    hard: 'KeyQ',
  },
  {
    up: 'KeyW',
    down: 'KeyS',
    left: 'KeyA',
    right: 'KeyD',
    fire: 'KeyF',
    drop: 'KeyG',
    boost: 'ShiftLeft',
    hard: 'KeyE',
  },
];

export const ACTION_LABELS: Record<ControlAction, string> = {
  up: 'GAS',
  down: 'BRAKE',
  left: 'LEFT',
  right: 'RIGHT',
  fire: 'FIRE',
  drop: 'MINE',
  boost: 'BOOST',
  hard: 'DRIFT',
};

let activeBindings: [PlayerKeyBindings, PlayerKeyBindings] = loadKeyBindings();

function cloneDefaults(): [PlayerKeyBindings, PlayerKeyBindings] {
  return [{ ...DEFAULT_KEY_BINDINGS[0] }, { ...DEFAULT_KEY_BINDINGS[1] }];
}

export function loadKeyBindings(): [PlayerKeyBindings, PlayerKeyBindings] {
  const fallback = cloneDefaults();
  if (typeof localStorage === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PlayerKeyBindings>[];
    if (!Array.isArray(parsed) || parsed.length < 2) return fallback;
    return [
      { ...fallback[0], ...parsed[0] },
      { ...fallback[1], ...parsed[1] },
    ];
  } catch {
    return fallback;
  }
}

export function getKeyBindings(): [PlayerKeyBindings, PlayerKeyBindings] {
  return activeBindings;
}

export function setKeyBinding(player: 0 | 1, action: ControlAction, code: string): void {
  activeBindings[player][action] = code;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(activeBindings));
    } catch { /* ignore storage quota errors */ }
  }
}

export function resetKeyBindings(): [PlayerKeyBindings, PlayerKeyBindings] {
  activeBindings = cloneDefaults();
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch { /* ignore */ }
  }
  return activeBindings;
}

export function formatKeyCode(code: string): string {
  const map: Record<string, string> = {
    ArrowUp: '↑',
    ArrowDown: '↓',
    ArrowLeft: '←',
    ArrowRight: '→',
    Space: 'SPACE',
    Comma: ',',
    Period: '.',
    Slash: '/',
    ShiftRight: 'R-SHIFT',
    ShiftLeft: 'L-SHIFT',
    ControlRight: 'R-CTRL',
    ControlLeft: 'L-CTRL',
  };
  if (map[code]) return map[code]!;
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  return code.toUpperCase();
}

export function getControlsSummaryText(): string {
  const p1 = activeBindings[0];
  return `${formatKeyCode(p1.up)}${formatKeyCode(p1.down)}${formatKeyCode(p1.left)}${formatKeyCode(p1.right)} DRIVE • ${formatKeyCode(p1.fire)} FIRE • ${formatKeyCode(p1.drop)} MINE • ${formatKeyCode(p1.boost)} BOOST • ${formatKeyCode(p1.hard)} DRIFT • ESC PAUSE`;
}
