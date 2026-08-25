import { SimulationClock } from "./clock/simulation-clock";
import { notice, type RuntimeNotice } from "./runtime-notice";

interface RuntimeSystemSurface {
  readonly canvas: HTMLCanvasElement;
  resetCamera(): void;
  zoomAt(
    clientX: number,
    clientY: number,
    factor: number
  ): void;
}

export class RuntimeSystemController {
  private readonly clock = new SimulationClock(performance.now());
  private panelOpen = false;
  private resumeAfterPanel = false;

  constructor(private readonly surface: RuntimeSystemSurface) {}

  get paused(): boolean {
    return this.clock.paused;
  }

  get speed(): number {
    return this.clock.speed;
  }

  advanceFrame(time: number): number {
    return this.clock.advanceFrame(time, document.hidden);
  }

  togglePause(): RuntimeNotice {
    const paused = this.clock.togglePause(performance.now());
    return notice(
      paused ? "notice.sim.paused" : "notice.sim.resumed"
    );
  }

  cycleSpeed(): RuntimeNotice {
    return notice("notice.sim.speed", {
      speed: this.clock.cycleSpeed()
    });
  }

  resetCamera(): RuntimeNotice {
    this.surface.resetCamera();
    return notice("notice.camera.reset");
  }

  zoomBy(factor: number): RuntimeNotice {
    const rect = this.surface.canvas.getBoundingClientRect();
    this.surface.zoomAt(
      rect.left + rect.width / 2,
      rect.top + rect.height / 2,
      factor
    );
    return notice(
      factor > 1
        ? "notice.camera.zoom-in"
        : "notice.camera.zoom-out"
    );
  }

  setPanelOpen(open: boolean): void {
    if (open === this.panelOpen) return;
    const now = performance.now();
    if (open) {
      this.resumeAfterPanel = !this.clock.paused;
      this.clock.setPaused(true, now);
    } else if (this.resumeAfterPanel) {
      this.clock.setPaused(false, now);
      this.resumeAfterPanel = false;
    }
    this.panelOpen = open;
  }

  resetSessionState(): void {
    this.surface.resetCamera();
    this.clock.resetSessionState();
    if (this.panelOpen) {
      this.clock.setPaused(true, performance.now());
    }
  }

  handleVisibilityChange(): void {
    this.clock.handleVisibilityChange(performance.now());
  }

  resetClockBaseline(): void {
    this.clock.resetBaseline(performance.now());
  }
}
