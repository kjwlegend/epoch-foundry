import { describe, expect, it } from "vitest";
import {
  INFINITE_WORLD_ORACLE_CELL_SIZE,
  INFINITE_WORLD_ORACLE_MIN_OVERLAP_CELLS,
  INFINITE_WORLD_ORACLE_PAN_CELLS,
  INFINITE_WORLD_ORACLE_VIEWPORT,
  INFINITE_WORLD_ORACLE_ZOOMS,
  commonWorldRasterClip,
  createInfiniteWorldSeamPlans,
  expectedCameraTransform
} from "../infinite-world-seam-plan";

describe("infinite-world production raster seam plan", () => {
  it("covers origin, negative far field, positive far field, and all accepted zooms", () => {
    const plans = createInfiniteWorldSeamPlans();
    expect(plans).toHaveLength(9);
    expect(new Set(plans.map(({ anchorId }) => anchorId))).toEqual(
      new Set([
        "origin-crossing",
        "negative-far",
        "positive-far"
      ])
    );
    expect(new Set(plans.map(({ zoom }) => zoom))).toEqual(
      new Set(INFINITE_WORLD_ORACLE_ZOOMS)
    );
    const allCameraValues = plans.flatMap(({ cameraA, cameraB }) => [
      cameraA.x,
      cameraA.y,
      cameraB.x,
      cameraB.y
    ]);
    expect(Math.min(...allCameraValues)).toBeLessThanOrEqual(
      -100_000
    );
    expect(Math.max(...allCameraValues)).toBeGreaterThanOrEqual(
      100_000
    );
  });

  it("keeps every adjacent window above the eight-cell overlap floor", () => {
    for (const plan of createInfiniteWorldSeamPlans()) {
      expect(plan.cameraB.x - plan.cameraA.x).toBe(
        INFINITE_WORLD_ORACLE_PAN_CELLS
      );
      expect(plan.cameraB.y).toBe(plan.cameraA.y);
      expect(
        plan.horizontalViewportOverlapCells
      ).toBeGreaterThanOrEqual(
        INFINITE_WORLD_ORACLE_MIN_OVERLAP_CELLS
      );
    }
  });

  it("maps the identical five-cell world core to integer DPR=1 crops from A and B", () => {
    const canvas = {
      x: 0,
      y: 0,
      ...INFINITE_WORLD_ORACLE_VIEWPORT
    };
    for (const plan of createInfiniteWorldSeamPlans()) {
      const a = commonWorldRasterClip(
        plan,
        plan.cameraA,
        canvas
      );
      const b = commonWorldRasterClip(
        plan,
        plan.cameraB,
        canvas
      );
      const expectedSide =
        INFINITE_WORLD_ORACLE_PAN_CELLS *
          INFINITE_WORLD_ORACLE_CELL_SIZE *
          plan.zoom -
        4;
      expect(a.width).toBe(expectedSide);
      expect(a.height).toBe(expectedSide);
      expect(b.width).toBe(expectedSide);
      expect(b.height).toBe(expectedSide);
      expect(Object.values(a).every(Number.isInteger)).toBe(true);
      expect(Object.values(b).every(Number.isInteger)).toBe(true);
      expect(a.x - b.x).toBe(
        INFINITE_WORLD_ORACLE_PAN_CELLS *
          INFINITE_WORLD_ORACLE_CELL_SIZE *
          plan.zoom
      );
    }
  });

  it("retains finite exact camera transforms at the plus/minus 100000-cell envelope", () => {
    for (const plan of createInfiniteWorldSeamPlans()) {
      for (const camera of [plan.cameraA, plan.cameraB]) {
        const transform = expectedCameraTransform(
          camera,
          plan.zoom,
          INFINITE_WORLD_ORACLE_VIEWPORT
        );
        expect(Number.isFinite(transform.worldX)).toBe(true);
        expect(Number.isFinite(transform.worldY)).toBe(true);
        expect(transform.worldX).toBe(
          INFINITE_WORLD_ORACLE_VIEWPORT.width / 2 -
            camera.x *
              INFINITE_WORLD_ORACLE_CELL_SIZE *
              plan.zoom
        );
        expect(transform.worldY).toBe(
          INFINITE_WORLD_ORACLE_VIEWPORT.height / 2 -
            camera.y *
              INFINITE_WORLD_ORACLE_CELL_SIZE *
              plan.zoom
        );
      }
    }
  });

  it("fails instead of silently rounding a fractional raster alignment", () => {
    const plan = createInfiniteWorldSeamPlans()[0];
    expect(plan).toBeDefined();
    if (!plan) return;
    expect(() =>
      commonWorldRasterClip(plan, plan.cameraA, {
        x: 0.25,
        y: 0,
        ...INFINITE_WORLD_ORACLE_VIEWPORT
      })
    ).toThrow(/not an integer CSS pixel/);
  });
});
