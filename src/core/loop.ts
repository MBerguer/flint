/** Simulation runs at a fixed 60 Hz. Rendering runs at display rate and never changes simulation results. */
export const SIM_HZ = 60;
export const SIM_DT = 1 / SIM_HZ;

export interface LoopCallbacks {
  step(dt: number): void;
  render(alpha: number): void;
}

export class FixedLoop {
  private acc = 0;
  private last = 0;
  private running = false;
  /** When true the loop does not advance the simulation; tests call stepN instead. */
  manual = false;

  constructor(private readonly cb: LoopCallbacks) {}

  start(): void {
    this.running = true;
    this.last = performance.now();
    const frame = (now: number) => {
      if (!this.running) return;
      const elapsed = Math.min((now - this.last) / 1000, 0.05);
      this.last = now;
      if (!this.manual) {
        this.acc += elapsed;
        let steps = 0;
        while (this.acc >= SIM_DT && steps < 3) {
          this.cb.step(SIM_DT);
          this.acc -= SIM_DT;
          steps += 1;
        }
        if (this.acc >= SIM_DT) this.acc = SIM_DT * 0.99;
      }
      // in manual mode the render callback decides whether anything changed and needs a draw
      this.cb.render(this.manual ? 1 : this.acc / SIM_DT);
      requestAnimationFrame(frame);
    };
    requestAnimationFrame(frame);
  }

  stop(): void {
    this.running = false;
  }

  stepN(n: number): void {
    for (let i = 0; i < n; i++) this.cb.step(SIM_DT);
  }
}
