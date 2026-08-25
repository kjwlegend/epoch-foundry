import { describe, expect, it, vi } from "vitest";
import {
  MAX_RUNTIME_BENCHMARK_PHASE_SAMPLES,
  MAX_RUNTIME_BENCHMARK_SPIKES,
  RuntimeLoop,
  recordBoundedBenchmarkSample
} from "../src/application/runtime-loop";

describe("RuntimeLoop benchmark sampling", () => {
  it("does not save when a prepared loop is destroyed before start", () => {
    const save = vi.fn(async () => undefined);
    const loop = new RuntimeLoop({
      advance: vi.fn(),
      render: vi.fn(),
      emit: vi.fn(),
      save
    });
    loop.stop();
    expect(save).not.toHaveBeenCalled();
  });

  it("keeps long-running phase measurements bounded while retaining recent samples", () => {
    const samples: number[] = [];
    const total = MAX_RUNTIME_BENCHMARK_PHASE_SAMPLES * 3;

    for (let index = 0; index < total; index += 1) {
      recordBoundedBenchmarkSample(
        samples,
        index,
        MAX_RUNTIME_BENCHMARK_PHASE_SAMPLES
      );
    }

    expect(samples.length).toBeLessThanOrEqual(
      MAX_RUNTIME_BENCHMARK_PHASE_SAMPLES
    );
    expect(samples.at(-1)).toBe(total - 1);
    expect(samples[0]).toBeGreaterThan(0);
  });

  it("uses a tighter cap for expensive phase-spike evidence", () => {
    const spikes: number[] = [];
    const total = MAX_RUNTIME_BENCHMARK_SPIKES * 4;

    for (let index = 0; index < total; index += 1) {
      recordBoundedBenchmarkSample(
        spikes,
        index,
        MAX_RUNTIME_BENCHMARK_SPIKES
      );
    }

    expect(spikes.length).toBeLessThanOrEqual(
      MAX_RUNTIME_BENCHMARK_SPIKES
    );
    expect(spikes.at(-1)).toBe(total - 1);
  });

  it("rejects malformed caps instead of silently growing without a bound", () => {
    expect(() => recordBoundedBenchmarkSample([], 1, 1)).toThrow(
      "maximumSamples must be a safe integer greater than one"
    );
  });
});
