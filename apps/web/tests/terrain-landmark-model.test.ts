import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  projectTerrainLandmarks,
  type TerrainLandmarkModel
} from "../src/presentation/renderer/terrain-landmark-model";

describe("terrain landmark projection", () => {
  it("is deterministic and world-anchored across overlapping views", () => {
    const firstView = visible(-12, 12, -7, 7);
    const secondView = visible(-8, 16, -5, 9);
    const first = projectTerrainLandmarks(firstView, 0x5eed);
    const repeated = projectTerrainLandmarks(firstView, 0x5eed);
    const shifted = projectTerrainLandmarks(secondView, 0x5eed);
    const shared = first.find((landmark) =>
      shifted.some(({ id }) => id === landmark.id)
    );

    expect(repeated).toEqual(first);
    expect(shared).toBeDefined();
    expect(shifted.find(({ id }) => id === shared?.id)).toEqual(shared);
  });

  it("keeps at least one medium-scale anchor inside sampled 1.8x views", () => {
    for (let y = -24; y <= 24; y += 3) {
      for (let x = -24; x <= 24; x += 3) {
        const viewport = visible(x, x + 14, y, y + 8);
        const landmarks = projectTerrainLandmarks(viewport, 0x5656897);
        expect(
          landmarks.some((landmark) =>
            landmarkIntersectsVisible(landmark, viewport)
          )
        ).toBe(true);
      }
    }
  });

  it("uses multi-cell marks rather than per-cell decoration", () => {
    const landmarks = projectTerrainLandmarks(
      visible(-16, 16, -9, 9),
      0x5656897
    );
    for (const landmark of landmarks) {
      const length = Math.hypot(
        landmark.end.x - landmark.start.x,
        landmark.end.y - landmark.start.y
      );
      expect(length / CELL_SIZE).toBeGreaterThanOrEqual(4.299);
      expect(length / CELL_SIZE).toBeLessThanOrEqual(7.821);
    }
  });
});

function landmarkIntersectsVisible(
  landmark: TerrainLandmarkModel,
  viewport: ReturnType<typeof visible>
): boolean {
  const points = [landmark.start, landmark.control, landmark.end];
  const minX = Math.min(...points.map(({ x }) => x));
  const maxX = Math.max(...points.map(({ x }) => x));
  const minY = Math.min(...points.map(({ y }) => y));
  const maxY = Math.max(...points.map(({ y }) => y));
  return (
    maxX >= (viewport.minX - 0.5) * CELL_SIZE &&
    minX <= (viewport.maxX + 0.5) * CELL_SIZE &&
    maxY >= (viewport.minY - 0.5) * CELL_SIZE &&
    minY <= (viewport.maxY + 0.5) * CELL_SIZE
  );
}

function visible(
  minX: number,
  maxX: number,
  minY: number,
  maxY: number
) {
  return { minX, maxX, minY, maxY };
}
