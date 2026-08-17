import { describe, expect, it } from "vitest";
import { SimulationClock } from "../src/application/clock/simulation-clock";

describe("SimulationClock", () => {
  it("converts frame time to bounded simulation time at the selected speed", () => {
    const clock = new SimulationClock(1_000);

    expect(clock.advanceFrame(1_100, false)).toBeCloseTo(0.1);
    expect(clock.cycleSpeed()).toBe(2);
    expect(clock.advanceFrame(1_200, false)).toBeCloseTo(0.2);

    expect(clock.advanceFrame(2_200, false)).toBe(0.25);
    expect(clock.advanceFrame(2_200, false)).toBe(0.25);
  });

  it("drops pending time when paused or visibility changes", () => {
    const clock = new SimulationClock(1_000);

    expect(clock.togglePause(1_100)).toBe(true);
    expect(clock.advanceFrame(1_500, false)).toBe(0);
    expect(clock.togglePause(1_500)).toBe(false);
    expect(clock.advanceFrame(1_600, true)).toBe(0);

    clock.handleVisibilityChange(2_000);
    expect(clock.advanceFrame(2_050, false)).toBeCloseTo(0.05);
  });

  it("supports idempotent menu pause and resume", () => {
    const clock = new SimulationClock(1_000);

    expect(clock.setPaused(true, 1_100)).toBe(true);
    expect(clock.setPaused(true, 1_200)).toBe(true);
    expect(clock.advanceFrame(1_400, false)).toBe(0);
    expect(clock.setPaused(false, 1_400)).toBe(false);
    expect(clock.advanceFrame(1_500, false)).toBeCloseTo(0.1);
  });
});
