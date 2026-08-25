const SPEEDS = [1, 2, 4] as const;
const MAX_CATCH_UP_SECONDS = 0.25;

export class SimulationClock {
  private pausedValue = false;
  private speedIndex = 0;
  private lastFrameTime: number;
  private pendingSimulationSeconds = 0;

  constructor(initialTime: number) {
    this.lastFrameTime = initialTime;
  }

  get paused(): boolean {
    return this.pausedValue;
  }

  get speed(): number {
    return SPEEDS[this.speedIndex] ?? 1;
  }

  advanceFrame(time: number, hidden: boolean): number {
    const elapsedSeconds = Math.max(0, (time - this.lastFrameTime) / 1_000);
    this.lastFrameTime = time;
    if (!this.pausedValue && !hidden) {
      this.pendingSimulationSeconds += elapsedSeconds * this.speed;
    }

    const catchUpSeconds = Math.min(
      this.pendingSimulationSeconds,
      MAX_CATCH_UP_SECONDS
    );
    this.pendingSimulationSeconds -= catchUpSeconds;
    return catchUpSeconds;
  }

  togglePause(time: number): boolean {
    return this.setPaused(!this.pausedValue, time);
  }

  setPaused(paused: boolean, time: number): boolean {
    this.pausedValue = paused;
    this.pendingSimulationSeconds = 0;
    this.lastFrameTime = time;
    return this.pausedValue;
  }

  cycleSpeed(): number {
    this.speedIndex = (this.speedIndex + 1) % SPEEDS.length;
    return this.speed;
  }

  resetBaseline(time: number): void {
    this.lastFrameTime = time;
    this.pendingSimulationSeconds = 0;
  }

  resetSessionState(): void {
    this.pausedValue = false;
    this.speedIndex = 0;
    this.pendingSimulationSeconds = 0;
    this.lastFrameTime = performance.now();
  }

  handleVisibilityChange(time: number): void {
    this.lastFrameTime = time;
    this.pendingSimulationSeconds = 0;
  }
}
