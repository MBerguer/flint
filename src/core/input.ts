import { NO_INPUT, type InputState } from '../sim/types';

/** Keyboard bindings per local player. Player 0 uses arrows, player 1 uses WASD (2P split screen). */
const BINDINGS = [
  { up: 'ArrowUp', down: 'ArrowDown', left: 'ArrowLeft', right: 'ArrowRight', fire: 'Slash', drop: 'Period', boost: 'ShiftRight', hard: 'KeyQ' },
  { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', fire: 'KeyF', drop: 'KeyG', boost: 'ShiftLeft', hard: 'KeyE' },
] as const;

export class KeyboardInput {
  private readonly down = new Set<string>();
  /** Inputs injected by the debug API override the keyboard for that player. */
  private readonly overrides = new Map<number, InputState>();

  constructor(target: Window = window) {
    target.addEventListener('keydown', (e) => this.down.add(e.code));
    target.addEventListener('keyup', (e) => this.down.delete(e.code));
    target.addEventListener('blur', () => this.down.clear());
  }

  setOverride(player: number, input: InputState | null): void {
    if (input) this.overrides.set(player, input);
    else this.overrides.delete(player);
  }

  read(player: number): InputState {
    const o = this.overrides.get(player);
    if (o) return o;
    const b = BINDINGS[player];
    if (!b) return { ...NO_INPUT };
    const k = (code: string) => this.down.has(code);
    return {
      throttle: (k(b.up) ? 1 : 0) - (k(b.down) ? 1 : 0),
      steer: (k(b.right) ? 1 : 0) - (k(b.left) ? 1 : 0),
      fire: k(b.fire),
      drop: k(b.drop),
      boost: k(b.boost),
      hardTurn: k(b.hard),
    };
  }
}
