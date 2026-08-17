import { describe, expect, it } from "vitest";
import {
  CONVEYOR_ARROW_MAX_ALPHA,
  CONVEYOR_ARROW_MIN_ALPHA,
  conveyorArrowOpacity
} from "../src/presentation/renderer/conveyor-flow-arrow-drawing";

describe("Fireseed conveyor flow arrows", () => {
  it("animates strictly inside the approved 20 to 50 percent opacity range", () => {
    const samples = Array.from(
      { length: 241 },
      (_, index) => conveyorArrowOpacity(index / 60, index % 3, 0.17)
    );
    expect(Math.min(...samples)).toBeGreaterThanOrEqual(
      CONVEYOR_ARROW_MIN_ALPHA
    );
    expect(Math.max(...samples)).toBeLessThanOrEqual(
      CONVEYOR_ARROW_MAX_ALPHA
    );
    expect(Math.max(...samples)).toBeGreaterThan(0.49);
  });

  it("freezes at the low contrast cue for pause and reduced motion", () => {
    expect(conveyorArrowOpacity(10, 2, 0.41, true)).toBe(
      CONVEYOR_ARROW_MIN_ALPHA
    );
  });

  it("highlights neighbouring arrows at different phases", () => {
    const opacities = [0, 1, 2].map((index) =>
      conveyorArrowOpacity(0.37, index)
    );
    expect(new Set(opacities.map((value) => value.toFixed(4))).size)
      .toBeGreaterThan(1);
  });
});
