import { AutosaveCoordinator } from "./session/autosave-coordinator";

interface RuntimeLoopActions {
  readonly advance: (time: number) => void;
  readonly render: () => void;
  readonly emit: () => void;
  readonly save: () => Promise<void>;
}

export const MAX_RUNTIME_BENCHMARK_PHASE_SAMPLES = 4_096;
export const MAX_RUNTIME_BENCHMARK_SPIKES = 512;

export class RuntimeLoop {
  private readonly autosave = new AutosaveCoordinator();
  private frameId = 0;
  private lastUiUpdate = 0;
  private stopped = true;
  private hidden = false;
  private hiddenLifecycleRequested = false;
  private finalLifecycleRequested = false;

  constructor(private readonly actions: RuntimeLoopActions) {}

  start(): void {
    if (!this.stopped) return;
    this.stopped = false;
    this.hidden =
      typeof document !== "undefined" && document.hidden;
    this.hiddenLifecycleRequested = false;
    this.finalLifecycleRequested = false;
    if (typeof document !== "undefined") {
      document.addEventListener(
        "visibilitychange",
        this.onVisibilityChange
      );
    }
    if (typeof window !== "undefined") {
      window.addEventListener("pagehide", this.onPageHide);
    }
    if (this.hidden) {
      this.autosave.pause();
      this.requestHiddenLifecycleSave();
    } else {
      this.autosave.resume();
    }
    this.frameId = requestAnimationFrame(this.frame);
  }

  stop(): void {
    // A prepared runtime has not installed listeners, started autosave, or
    // entered the frame loop. Destroying that preparation must be a pure
    // cleanup and must not manufacture a "final" save before the player has
    // explicitly entered the world.
    if (this.stopped) return;
    this.requestFinalLifecycleSave();
    this.stopped = true;
    this.autosave.stop();
    cancelAnimationFrame(this.frameId);
    if (typeof document !== "undefined") {
      document.removeEventListener(
        "visibilitychange",
        this.onVisibilityChange
      );
    }
    if (typeof window !== "undefined") {
      window.removeEventListener("pagehide", this.onPageHide);
    }
  }

  requestLifecycleSave(): void {
    this.autosave.requestLifecycleSave(this.actions.save);
  }

  private readonly frame = (time: number): void => {
    if (this.stopped) return;
    measureBenchmarkPhase("advance", () =>
      this.actions.advance(time)
    );
    measureBenchmarkPhase("render", () =>
      this.actions.render()
    );
    if (time - this.lastUiUpdate > 150) {
      measureBenchmarkPhase("emit", () =>
        this.actions.emit()
      );
      this.lastUiUpdate = time;
    }
    if (
      !this.hidden &&
      !this.autosave.isPaused &&
      this.autosave.shouldSave(time)
    ) {
      measureBenchmarkPhase("save", () =>
        this.autosave.request(this.actions.save)
      );
    }
    this.frameId = requestAnimationFrame(this.frame);
  };

  private readonly onVisibilityChange = (): void => {
    const hidden =
      typeof document !== "undefined" && document.hidden;
    this.hidden = hidden;
    if (hidden) {
      this.autosave.pause();
      this.requestHiddenLifecycleSave();
    } else {
      this.hiddenLifecycleRequested = false;
      this.autosave.resume();
    }
  };

  private readonly onPageHide = (): void => {
    this.requestFinalLifecycleSave();
  };

  private requestHiddenLifecycleSave(): void {
    if (this.hiddenLifecycleRequested) return;
    this.hiddenLifecycleRequested = true;
    this.autosave.requestLifecycleSave(this.actions.save);
  }

  private requestFinalLifecycleSave(): void {
    if (this.finalLifecycleRequested) return;
    this.finalLifecycleRequested = true;
    this.autosave.requestLifecycleSave(this.actions.save);
  }
}

function measureBenchmarkPhase(
  name: "advance" | "render" | "emit" | "save",
  action: () => void
): void {
  const benchmark = (
    globalThis as typeof globalThis & {
      __fluxloomBenchmark?: {
        phaseDurations?: Record<
          "advance" | "render" | "emit" | "save",
          number[]
        >;
        phaseSpikes?: Array<{
          readonly name: string;
          readonly startedAt: number;
          readonly duration: number;
        }>;
      };
    }
  ).__fluxloomBenchmark;
  const samples = benchmark?.phaseDurations?.[name];
  if (!samples) {
    action();
    return;
  }
  const started = performance.now();
  try {
    action();
  } finally {
    const duration = performance.now() - started;
    recordBoundedBenchmarkSample(
      samples,
      duration,
      MAX_RUNTIME_BENCHMARK_PHASE_SAMPLES
    );
    if (duration > 25) {
      const spikes = benchmark?.phaseSpikes;
      if (spikes) {
        recordBoundedBenchmarkSample(
          spikes,
          { name, startedAt: started, duration },
          MAX_RUNTIME_BENCHMARK_SPIKES
        );
      }
    }
  }
}

/**
 * Benchmark instrumentation must not become the leak it is trying to find.
 * Trim in chunks so sustained 60 fps sampling stays bounded without paying
 * for an Array shift on every frame after the cap is reached.
 */
export function recordBoundedBenchmarkSample<T>(
  samples: T[],
  sample: T,
  maximumSamples: number
): void {
  if (!Number.isSafeInteger(maximumSamples) || maximumSamples < 2) {
    throw new Error("maximumSamples must be a safe integer greater than one");
  }
  if (samples.length >= maximumSamples) {
    samples.splice(0, Math.ceil(maximumSamples / 2));
  }
  samples.push(sample);
}
