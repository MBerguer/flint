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

  constructor(target?: { addEventListener: (type: string, listener: (e: { code: string }) => void) => void }) {
    const t = target || (typeof window !== 'undefined' ? window : undefined);
    if (t?.addEventListener) {
      t.addEventListener('keydown', (e) => this.down.add(e.code));
      t.addEventListener('keyup', (e) => this.down.delete(e.code));
      t.addEventListener('blur', () => this.down.clear());
    }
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

    let gpThrottle = 0;
    let gpSteer = 0;
    let gpFire = false;
    let gpDrop = false;
    let gpBoost = false;
    let gpHard = false;

    // Check standard Gamepad API
    if (typeof navigator !== 'undefined' && navigator.getGamepads) {
      const gps = navigator.getGamepads();
      const gp = gps[player];
      if (gp && gp.connected) {
        const deadzone = 0.25;
        const stickX = Math.abs(gp.axes[0] ?? 0) > deadzone ? -(gp.axes[0] ?? 0) : 0;
        const stickY = Math.abs(gp.axes[1] ?? 0) > deadzone ? -(gp.axes[1] ?? 0) : 0;
        const dpadUp = gp.buttons[12]?.pressed ? 1 : 0;
        const dpadDown = gp.buttons[13]?.pressed ? 1 : 0;
        const dpadLeft = gp.buttons[14]?.pressed ? 1 : 0;
        const dpadRight = gp.buttons[15]?.pressed ? 1 : 0;

        const dpadSteer = dpadLeft - dpadRight;
        const dpadThrottle = dpadUp - dpadDown;

        gpThrottle = gp.buttons[0]?.pressed ? 1 : (dpadThrottle !== 0 ? dpadThrottle : stickY);
        gpSteer = dpadSteer !== 0 ? dpadSteer : stickX;
        gpFire = Boolean(gp.buttons[2]?.pressed); // X / Square
        gpDrop = Boolean(gp.buttons[1]?.pressed); // B / Circle
        gpBoost = Boolean(gp.buttons[3]?.pressed); // Y / Triangle
        gpHard = Boolean(gp.buttons[4]?.pressed || gp.buttons[5]?.pressed || gp.buttons[6]?.pressed || gp.buttons[7]?.pressed);
      }
    }

    return {
      throttle: gpThrottle || ((k(b.up) ? 1 : 0) - (k(b.down) ? 1 : 0)),
      steer: gpSteer || ((k(b.left) ? 1 : 0) - (k(b.right) ? 1 : 0)),
      fire: gpFire || k(b.fire),
      drop: gpDrop || k(b.drop),
      boost: gpBoost || k(b.boost),
      hardTurn: gpHard || k(b.hard),
    };
  }
}
