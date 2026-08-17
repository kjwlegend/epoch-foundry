import type { Page } from "@playwright/test";

export interface LongAnimationFrameSample {
  readonly duration: number;
  readonly blockingDuration: number;
  readonly scripts: ReadonlyArray<{
    readonly duration: number;
    readonly forcedStyleAndLayoutDuration: number;
    readonly sourceFunctionName: string;
    readonly invoker: string;
  }>;
}

export interface RuntimePageSamples {
  readonly frameIntervals: number[];
  readonly inputLatencies: number[];
  readonly longTasks: number[];
  readonly longAnimationFrames: LongAnimationFrameSample[];
  readonly phaseDurations: {
    readonly advance: number[];
    readonly render: number[];
    readonly emit: number[];
    readonly save: number[];
  };
  readonly phaseSpikes: Array<{
    readonly name: string;
    readonly startedAt: number;
    readonly duration: number;
  }>;
  sampleStartedAt: number;
  lastFrame: number | null;
  readonly heapUsedMiB: number | null;
}

type BenchmarkState = Omit<RuntimePageSamples, "heapUsedMiB">;

export async function installRuntimeSampling(
  page: Page
): Promise<void> {
  await page.addInitScript(`
    (() => {
      const state = {
        frameIntervals: [],
        inputLatencies: [],
        longTasks: [],
        longAnimationFrames: [],
        phaseDurations: {
          advance: [],
          render: [],
          emit: [],
          save: []
        },
        phaseSpikes: [],
        sampleStartedAt: Number.POSITIVE_INFINITY,
        lastFrame: null
      };
      Object.defineProperty(window, "__fluxloomBenchmark", {
        configurable: true,
        value: state
      });
      const sampleFrame = (time) => {
        if (time >= state.sampleStartedAt) {
          if (state.lastFrame !== null) {
            state.frameIntervals.push(time - state.lastFrame);
          }
          state.lastFrame = time;
        }
        requestAnimationFrame(sampleFrame);
      };
      requestAnimationFrame(sampleFrame);
      if ("PerformanceObserver" in window) {
        try {
          new PerformanceObserver((entries) => {
            for (const entry of entries.getEntries()) {
              if (entry.startTime >= state.sampleStartedAt) {
                state.longTasks.push(entry.duration);
              }
            }
          }).observe({ type: "longtask", buffered: true });
        } catch {}
        try {
          new PerformanceObserver((entries) => {
            for (const entry of entries.getEntries()) {
              if (entry.startTime < state.sampleStartedAt) continue;
              state.longAnimationFrames.push({
                duration: entry.duration,
                blockingDuration: entry.blockingDuration,
                scripts: [...(entry.scripts ?? [])].map((script) => ({
                  duration: script.duration,
                  forcedStyleAndLayoutDuration:
                    script.forcedStyleAndLayoutDuration,
                  sourceFunctionName: script.sourceFunctionName,
                  invoker: script.invoker
                }))
              });
            }
          }).observe({ type: "long-animation-frame", buffered: true });
        } catch {}
      }
    })();
  `);
}

export async function beginRuntimeSampling(
  page: Page
): Promise<void> {
  await page.evaluate(() => {
    const state = (
      window as unknown as Window & {
        __fluxloomBenchmark: BenchmarkState;
      }
    ).__fluxloomBenchmark;
    state.frameIntervals.length = 0;
    state.inputLatencies.length = 0;
    state.longTasks.length = 0;
    state.longAnimationFrames.length = 0;
    state.phaseDurations.advance.length = 0;
    state.phaseDurations.render.length = 0;
    state.phaseDurations.emit.length = 0;
    state.phaseDurations.save.length = 0;
    state.phaseSpikes.length = 0;
    state.lastFrame = null;
    state.sampleStartedAt = performance.now();
  });
}

export async function readRuntimeSamples(
  page: Page
): Promise<RuntimePageSamples> {
  return page.evaluate(() => {
    const state = (
      window as unknown as Window & {
        __fluxloomBenchmark: BenchmarkState;
      }
    ).__fluxloomBenchmark;
    const memory = (
      performance as Performance & {
        memory?: { usedJSHeapSize: number };
      }
    ).memory;
    return {
      ...state,
      heapUsedMiB: memory
        ? memory.usedJSHeapSize / (1024 * 1024)
        : null
    };
  });
}

export async function measurePauseInput(
  page: Page,
  visibleLabel: "暂停" | "继续"
): Promise<void> {
  await page.evaluate(async (label) => {
    const state = (
      window as unknown as Window & {
        __fluxloomBenchmark: BenchmarkState;
      }
    ).__fluxloomBenchmark;
    const button = document.querySelector<HTMLButtonElement>(
      '[data-testid="simulation-primary-control"]'
    );
    if (!button) {
      throw new Error("Missing primary simulation control");
    }
    if (!button.getAttribute("aria-label")?.includes(label)) {
      throw new Error(`Primary simulation control did not expose ${label}`);
    }
    const before = button.getAttribute("aria-pressed");
    const after = before === "true" ? "false" : "true";
    const startedAt = performance.now();
    await new Promise<void>((resolve, reject) => {
      const observer = new MutationObserver(() => {
        const current = document.querySelector<HTMLButtonElement>(
          '[data-testid="simulation-primary-control"]'
        );
        if (current?.getAttribute("aria-pressed") !== after) return;
        state.inputLatencies.push(
          performance.now() - startedAt
        );
        observer.disconnect();
        resolve();
      });
      observer.observe(document.body, {
        attributes: true,
        attributeFilter: ["aria-pressed"],
        childList: true,
        subtree: true
      });
      button.click();
      window.setTimeout(() => {
        observer.disconnect();
        reject(new Error("Input feedback did not become visible"));
      }, 1_000);
    });
  }, visibleLabel);
}
