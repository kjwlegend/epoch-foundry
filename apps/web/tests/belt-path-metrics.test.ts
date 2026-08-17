import { describe, expect, it } from "vitest";
import type { BeltPathBranch } from "../src/presentation/renderer/belt-path-geometry";
import {
  createBeltPathMetric,
  sampleBeltPathAtDistance
} from "../src/presentation/renderer/belt-path-metrics";

describe("belt path arc-length metric", () => {
  it("samples a curved branch at approximately equal physical intervals", () => {
    const branch: BeltPathBranch = {
      start: { x: -28, y: 0 },
      control: { x: 0, y: 0 },
      end: { x: 0, y: 28 },
      role: "main"
    };
    const metric = createBeltPathMetric(branch, 64);
    const points = [0, 0.25, 0.5, 0.75, 1].map((fraction) =>
      sampleBeltPathAtDistance(metric, metric.length * fraction)
    );
    const chordLengths = points.slice(1).map((point, index) => {
      const previous = points[index]!;
      return Math.hypot(point.x - previous.x, point.y - previous.y);
    });

    expect(points[0]).toEqual(branch.start);
    expect(points.at(-1)).toEqual(branch.end);
    expect(Math.max(...chordLengths) - Math.min(...chordLengths)).toBeLessThan(0.35);
  });

  it("rejects metrics too coarse to preserve a curve", () => {
    expect(() => createBeltPathMetric({
      start: { x: 0, y: 0 },
      control: null,
      end: { x: 10, y: 0 },
      role: "main"
    }, 1)).toThrow("at least 2");
  });
});
