import { describe, expect, it } from "vitest";
import { Simulation } from "../src";
import {
  SPATIAL_ONE_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";

describe("world snapshot footprint membership", () => {
  it("includes occupied intersections, excludes output-only bounds, and invalidates on rotate", () => {
    const simulation = new Simulation(
      42,
      TEST_SPATIAL_BUILDING_CONTENT
    );
    simulation.placeBuilding(
      SPATIAL_ONE_BY_TWO_ID,
      { x: 10, y: 10 },
      0
    );
    const secondaryBounds = {
      minX: 10,
      maxX: 10,
      minY: 11,
      maxY: 11
    };
    const first = simulation.worldSnapshot(secondaryBounds);
    expect(first.buildings).toHaveLength(1);
    expect(simulation.worldSnapshot(secondaryBounds)).toBe(first);
    expect(
      simulation.worldSnapshot({
        minX: 10,
        maxX: 10,
        minY: 9,
        maxY: 9
      }).buildings
    ).toEqual([]);

    expect(simulation.setDirection({ x: 10, y: 11 }, 1)).toBe(
      true
    );
    const rotated = simulation.worldSnapshot(secondaryBounds);
    expect(rotated).not.toBe(first);
    expect(rotated.buildings).toEqual([]);
    expect(
      simulation.worldSnapshot({
        minX: 9,
        maxX: 9,
        minY: 10,
        maxY: 10
      }).buildings
    ).toHaveLength(1);
  });
});
