import { describe, expect, it } from "vitest";
import type { WorldExplorationSnapshot } from "@fluxloom/sim";
import { fogOpacityAt } from "../src/presentation/renderer/fog-of-war-layer";

const EXPLORATION: WorldExplorationSnapshot = {
  worldBounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
  revealAreas: [{
    sourceBuildingId: "building.fireseed.scouting-outpost",
    anchor: { x: 0, y: 0 },
    bounds: { minX: -2, maxX: 2, minY: -2, maxY: 2 }
  }],
  revision: "test-reveal-area",
  grid: null
};

describe("fog-of-war presentation feather", () => {
  it("keeps revealed cells clear and increases cover away from the edge", () => {
    expect(fogOpacityAt(0, 0, EXPLORATION)).toBe(0);
    expect(fogOpacityAt(3, 0, EXPLORATION)).toBeCloseTo(0.067, 2);
    expect(fogOpacityAt(4, 0, EXPLORATION)).toBeCloseTo(0.45, 2);
    expect(fogOpacityAt(5, 0, EXPLORATION)).toBeCloseTo(0.833, 2);
    expect(fogOpacityAt(6, 0, EXPLORATION)).toBe(0.9);
  });

  it("rounds presentation corners without changing rectangular authority", () => {
    expect(fogOpacityAt(2, 2, EXPLORATION)).toBe(0);
    expect(fogOpacityAt(3, 3, EXPLORATION)).toBeCloseTo(0.126, 2);
    expect(fogOpacityAt(4, 4, EXPLORATION)).toBeCloseTo(0.714, 2);
  });

  it("uses the bounded reveal bit-grid for a smooth monotonic edge", () => {
    const revealedCells = new Uint8Array(100 * 100);
    for (let y = -2; y <= 2; y += 1) {
      for (let x = -2; x <= 2; x += 1) {
        revealedCells[(y + 50) * 100 + x + 50] = 1;
      }
    }
    const gridExploration: WorldExplorationSnapshot = {
      ...EXPLORATION,
      revision: "test-bit-grid",
      grid: {
        bounds: EXPLORATION.worldBounds!,
        width: 100,
        height: 100,
        revealedCells
      }
    };

    const samples = [2, 3, 4, 5, 6].map((x) =>
      fogOpacityAt(x, 0, gridExploration)
    );
    expect(samples[0]).toBe(0);
    expect(samples[1]).toBeGreaterThan(samples[0]!);
    expect(samples[2]).toBeGreaterThan(samples[1]!);
    expect(samples[3]).toBeGreaterThan(samples[2]!);
    expect(samples[4]).toBe(0.9);
  });
});
