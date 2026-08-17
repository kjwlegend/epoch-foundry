import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  projectTerrainSurface,
  sampleTerrainField
} from "../src/presentation/renderer/terrain-surface-model";

const VISIBLE = {
  minX: -16,
  maxX: 16,
  minY: -9,
  maxY: 9
} as const;

describe("terrain surface projection", () => {
  it("keeps broad strata deterministic in world space", () => {
    const first = projectTerrainSurface(VISIBLE, 0x5eed);
    const repeated = projectTerrainSurface(VISIBLE, 0x5eed);
    const differentSeed = projectTerrainSurface(VISIBLE, 0x5eee);

    expect(repeated).toEqual(first);
    expect(differentSeed.bands).not.toEqual(first.bands);
    expect(first.regions.length).toBeGreaterThan(0);
    expect(differentSeed.regions).not.toEqual(first.regions);
    expect(first.bands.length).toBeGreaterThanOrEqual(3);
    for (const band of first.bands) {
      expect(band.points[0]?.x).toBeLessThanOrEqual(
        (VISIBLE.minX - 4) * CELL_SIZE
      );
      expect(band.points.at(-1)?.x).toBeGreaterThanOrEqual(
        (VISIBLE.maxX + 4) * CELL_SIZE
      );
      expect(band.width).toBeGreaterThan(CELL_SIZE * 1.5);
      expect(band.width).toBeLessThan(CELL_SIZE * 2.1);
    }
  });

  it("derives macro materials from a continuous seeded coordinate field", () => {
    const sample = sampleTerrainField(-100_000, 100_000, 0x5eed);

    expect(sample).toEqual(
      sampleTerrainField(-100_000, 100_000, 0x5eed)
    );
    expect(sample).not.toEqual(
      sampleTerrainField(-100_000, 100_000, 0x5eee)
    );
    for (const value of Object.values(sample)) {
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThanOrEqual(1);
    }

    const surface = projectTerrainSurface(VISIBLE, 0x5eed);
    for (const region of surface.regions) {
      expect(region.length).toBeGreaterThan(CELL_SIZE * 17);
      expect(region.width).toBeGreaterThan(CELL_SIZE * 7);
      expect(region.polygon.length).toBeGreaterThanOrEqual(12);
      expect(region.textures.length).toBeGreaterThanOrEqual(3);
    }
  });

  it("uses sparse detail marks instead of a per-cell texture carpet", () => {
    const surface = projectTerrainSurface(VISIBLE, 0x5eed);
    const visibleCellCount =
      (VISIBLE.maxX - VISIBLE.minX + 1) *
      (VISIBLE.maxY - VISIBLE.minY + 1);

    expect(surface.details.length).toBeGreaterThan(0);
    expect(surface.details.length).toBeLessThan(
      visibleCellCount / 4
    );
    expect(
      surface.details.some((detail) => detail.kind === "fiber")
    ).toBe(true);
  });
});
