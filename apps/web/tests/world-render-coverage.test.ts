import { describe, expect, it } from "vitest";
import {
  clipWorldRenderCoverage,
  expandedWorldRenderCoverage,
  WORLD_STRUCTURE_OVERSCAN_CELLS,
  worldCacheTextureResolution,
  worldRenderCoverageContains
} from "../src/presentation/renderer/world-render-coverage";

describe("world render coverage", () => {
  it("keeps nearby camera movement inside a stable world-space cache", () => {
    const visible = { minX: -12, maxX: 12, minY: -7, maxY: 7 };
    const coverage = expandedWorldRenderCoverage(visible);

    expect(coverage).toEqual({
      minX: -15,
      maxX: 15,
      minY: -10,
      maxY: 10
    });
    expect(worldRenderCoverageContains(coverage, visible)).toBe(true);
    expect(worldRenderCoverageContains(coverage, {
      minX: -9,
      maxX: 15,
      minY: -4,
      maxY: 10
    })).toBe(true);
    expect(worldRenderCoverageContains(coverage, {
      minX: -8,
      maxX: 16,
      minY: -4,
      maxY: 10
    })).toBe(false);
  });

  it("rejects invalid overscan instead of creating unstable bounds", () => {
    const visible = { minX: 0, maxX: 1, minY: 0, maxY: 1 };
    expect(() => expandedWorldRenderCoverage(visible, -1)).toThrow();
    expect(() => expandedWorldRenderCoverage(visible, 1.5)).toThrow();
  });

  it("matches cache pixels to low zoom without oversampling default views", () => {
    expect(worldCacheTextureResolution(0.5)).toBe(0.5);
    expect(worldCacheTextureResolution(0.75)).toBe(0.75);
    expect(worldCacheTextureResolution(1)).toBe(1);
    expect(worldCacheTextureResolution(1.8)).toBe(1);
    expect(() => worldCacheTextureResolution(0)).toThrow();
  });

  it("stages structure cache boundaries away from ground boundaries", () => {
    const visible = { minX: -12, maxX: 12, minY: -7, maxY: 7 };
    expect(expandedWorldRenderCoverage(
      visible,
      WORLD_STRUCTURE_OVERSCAN_CELLS
    )).toEqual({ minX: -16, maxX: 16, minY: -11, maxY: 11 });
  });

  it("clips camera coverage to the authoritative finite world", () => {
    const worldBounds = {
      minX: -50,
      maxX: 49,
      minY: -50,
      maxY: 49
    };
    expect(clipWorldRenderCoverage(
      { minX: -55, maxX: -42, minY: 45, maxY: 55 },
      worldBounds
    )).toEqual({ minX: -50, maxX: -42, minY: 45, maxY: 49 });
    expect(clipWorldRenderCoverage(
      { minX: 60, maxX: 70, minY: -5, maxY: 5 },
      worldBounds
    )).toBeNull();
    expect(clipWorldRenderCoverage(
      { minX: -5, maxX: 5, minY: -5, maxY: 5 },
      null
    )).toBeNull();
  });
});
