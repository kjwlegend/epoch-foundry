export const AUTOSAVE_INTERVAL_MS = 300_000;

export class AutosaveCoordinator {
  private lastAutosave = 0;
  private inFlight: Promise<void> | null = null;
  private inFlightLifecycle = false;
  private pending = false;
  private pendingLifecycle = false;
  private stopped = false;
  private lastObservedTime = 0;

  shouldSave(time: number): boolean {
    if (!Number.isFinite(time) || time < this.lastObservedTime) {
      return false;
    }
    this.lastObservedTime = time;
    if (this.inFlightLifecycle || this.pendingLifecycle) {
      return false;
    }
    if (time - this.lastAutosave < AUTOSAVE_INTERVAL_MS) {
      return false;
    }
    this.lastAutosave = time;
    return true;
  }

  request(save: () => Promise<void>): void {
    if (this.stopped) return;
    if (this.inFlight) {
      this.pending = true;
      return;
    }
    this.start(save, false);
  }

  requestLifecycleSave(save: () => Promise<void>): void {
    if (this.stopped) return;
    const now = performance.now();
    if (Number.isFinite(now) && now >= this.lastObservedTime) {
      this.lastObservedTime = now;
    }
    if (this.inFlight) {
      this.pending = true;
      this.pendingLifecycle = true;
      return;
    }
    this.start(save, true);
  }

  pause(): void {
    this.paused = true;
  }

  resume(): void {
    this.paused = false;
  }

  get isPaused(): boolean {
    return this.paused;
  }

  get lifecyclePending(): boolean {
    return this.inFlightLifecycle || this.pendingLifecycle;
  }

  stop(): void {
    this.stopped = true;
    this.pending = false;
    this.pendingLifecycle = false;
  }

  private start(
    save: () => Promise<void>,
    lifecycle: boolean
  ): void {
    let operation: Promise<void>;
    try {
      operation = save();
    } catch {
      operation = Promise.resolve();
    }
    this.inFlight = operation;
    this.inFlightLifecycle = lifecycle;
    const settled = () => {
      if (this.inFlight !== operation) return;
      const completedLifecycle = this.inFlightLifecycle;
      this.inFlight = null;
      this.inFlightLifecycle = false;
      if (completedLifecycle) {
        this.lastAutosave = this.lastObservedTime;
      }
      if (!this.pending || this.stopped) {
        this.pendingLifecycle = false;
        return;
      }
      this.pending = false;
      const nextLifecycle = this.pendingLifecycle;
      this.pendingLifecycle = false;
      this.start(save, nextLifecycle);
    };
    void operation.then(settled, settled);
  }

  private paused = false;
}
