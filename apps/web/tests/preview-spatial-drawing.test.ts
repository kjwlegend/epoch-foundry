import { Graphics } from "pixi.js";
import { describe, expect, it } from "vitest";
import { CELL_SIZE } from "../src/presentation/camera/world-camera";
import {
  drawDemolishSpatial,
  drawPlacementSpatial
} from "../src/presentation/renderer/preview-spatial-drawing";
import {
  drawDemolishAreaSelection
} from "../src/presentation/renderer/placement-preview-drawing";

const SPATIAL = {
  anchor: { x: 0, y: 0 },
  footprint: [
    { x: 0, y: 0 },
    { x: 1, y: 0 },
    { x: 0, y: 1 },
    { x: 1, y: 1 }
  ],
  sourcePositions: [{ x: 1, y: 1 }],
  portTargets: [],
  outputTarget: { x: 0, y: -1 },
  conflictPosition: { x: 1, y: 0 }
} as const;

describe("spatial placement drawing", () => {
  it("draws the complete footprint plus the external output cell", () => {
    const graphics = new Graphics();

    drawPlacementSpatial(graphics, SPATIAL, 0, true);

    const bounds = graphics.getLocalBounds();
    expect(bounds.minX).toBeLessThan(-20);
    expect(bounds.maxX).toBeGreaterThan(CELL_SIZE + 20);
    expect(bounds.minY).toBeLessThan(-CELL_SIZE - 8);
    expect(bounds.maxY).toBeGreaterThan(CELL_SIZE + 20);
  });

  it("keeps rejected conflict and demolition geometry multi-cell", () => {
    const rejected = new Graphics();
    const demolition = new Graphics();

    drawPlacementSpatial(rejected, SPATIAL, 0, false);
    drawDemolishSpatial(demolition, SPATIAL, true);

    expect(rejected.getLocalBounds().width).toBeGreaterThan(
      CELL_SIZE * 1.5
    );
    expect(rejected.getLocalBounds().height).toBeGreaterThan(
      CELL_SIZE * 2
    );
    expect(demolition.getLocalBounds().width).toBeGreaterThan(
      CELL_SIZE * 1.5
    );
    expect(demolition.getLocalBounds().height).toBeGreaterThan(
      CELL_SIZE * 1.5
    );
  });

  it("draws a cell-aligned demolition box and the full target footprint", () => {
    const graphics = new Graphics();

    drawDemolishAreaSelection(graphics, {
      start: { x: -1, y: -1 },
      end: { x: 1, y: 0 },
      targets: [SPATIAL]
    });

    const bounds = graphics.getLocalBounds();
    expect(bounds.width).toBeGreaterThan(CELL_SIZE * 2.8);
    expect(bounds.height).toBeGreaterThan(CELL_SIZE * 1.8);
  });
});
