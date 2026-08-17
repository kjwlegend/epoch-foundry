import { describe, expect, it } from "vitest";
import {
  resolveBuildingSpatialLayout,
  resolveGridOffset,
  Simulation,
  type BuildingDefinitionId,
  type Direction,
  type GridOffset,
  type GridPosition
} from "../src";
import {
  SPATIAL_ONE_BY_TWO_ID,
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";

const ANCHOR = { x: 40, y: 40 };
const DIRECTIONS = [0, 1, 2, 3] as const;
const SHAPES = [
  SPATIAL_ONE_BY_TWO_ID,
  SPATIAL_TWO_BY_TWO_ID
] as const;

describe("multi-cell occupancy direction matrix", () => {
  it.each(conflictCases())(
    "rejects $buildingId direction $direction conflict at cell $cellIndex",
    ({ buildingId, direction, cell }) => {
      const simulation = createSimulation();
      expect(
        simulation.placeBuilding("building.belt", cell, 0)
      ).toMatchObject({ ok: true });

      expect(
        simulation.checkBuildingPlacement(
          buildingId,
          ANCHOR,
          direction
        )
      ).toEqual({
        ok: false,
        reason: "occupied",
        details: { position: cell }
      });
    }
  );

  it.each(hubCases())(
    "prioritizes hub for direction $direction footprint cell $cellIndex",
    ({ direction, anchor, blocker }) => {
      const simulation = createSimulation();
      expect(
        simulation.placeBuilding("building.belt", blocker, 0)
      ).toMatchObject({ ok: true });

      expect(
        simulation.checkBuildingPlacement(
          SPATIAL_TWO_BY_TWO_ID,
          anchor,
          direction
        )
      ).toEqual({
        ok: false,
        reason: "hub",
        details: { position: { x: 0, y: 0 } }
      });
    }
  );

  it.each(occupiedCellCases())(
    "resolves direction $direction occupied cell $cellIndex to one command target",
    ({ direction, cell, footprint }) => {
      const simulation = createSimulation();
      expect(
        simulation.placeBuilding(
          SPATIAL_TWO_BY_TWO_ID,
          ANCHOR,
          direction
        )
      ).toMatchObject({ ok: true });
      simulation.drainEvents();

      expect(simulation.getBuilding(cell)).toMatchObject({
        buildingId: SPATIAL_TWO_BY_TWO_ID,
        position: ANCHOR,
        direction
      });
      expect(simulation.buildingSnapshot(cell)).toMatchObject({
        buildingId: SPATIAL_TWO_BY_TWO_ID,
        position: ANCHOR,
        direction
      });
      expect(
        simulation.checkBuildingRotation(cell, direction)
      ).toEqual({
        ok: true,
        buildingId: SPATIAL_TWO_BY_TWO_ID,
        position: ANCHOR,
        from: direction,
        to: direction
      });

      expect(simulation.removeBuilding(cell)).toBe(true);
      for (const occupied of footprint) {
        expect(simulation.getBuilding(occupied)).toBeNull();
      }
      expect(simulation.snapshot().buildingCounts).toMatchObject({
        [SPATIAL_TWO_BY_TWO_ID]: 0
      });
      expect(
        simulation.drainEvents().map(({ event }) => event)
      ).toEqual([
        {
          type: "building.removed",
          buildingId: SPATIAL_TWO_BY_TWO_ID,
          position: ANCHOR
        }
      ]);
      expect(simulation.removeBuilding(cell)).toBe(false);
      expect(simulation.drainEvents()).toEqual([]);
    }
  );
});

function conflictCases() {
  return SHAPES.flatMap((buildingId) =>
    DIRECTIONS.flatMap((direction) =>
      resolvedFootprint(buildingId, ANCHOR, direction).map(
        (cell, cellIndex) => ({
          buildingId,
          direction,
          cell,
          cellIndex
        })
      )
    )
  );
}

function hubCases() {
  const footprint = definition(SPATIAL_TWO_BY_TWO_ID).footprint;
  return DIRECTIONS.flatMap((direction) =>
    footprint.map((offset, cellIndex) => {
      const delta = resolveGridOffset(
        { x: 0, y: 0 },
        direction,
        offset
      );
      const anchor = { x: -delta.x, y: -delta.y };
      const cells = resolvedFootprint(
        SPATIAL_TWO_BY_TWO_ID,
        anchor,
        direction
      );
      const blocker = cells.find(
        (cell) => cell.x !== 0 || cell.y !== 0
      );
      if (!blocker) throw new Error("Hub case has no blocker cell");
      return { direction, anchor, blocker, cellIndex };
    })
  );
}

function occupiedCellCases() {
  return DIRECTIONS.flatMap((direction) => {
    const footprint = resolvedFootprint(
      SPATIAL_TWO_BY_TWO_ID,
      ANCHOR,
      direction
    );
    return footprint.map((cell, cellIndex) => ({
      direction,
      cell,
      cellIndex,
      footprint
    }));
  });
}

function resolvedFootprint(
  buildingId: BuildingDefinitionId,
  anchor: GridPosition,
  direction: Direction
): readonly GridPosition[] {
  const result = resolveBuildingSpatialLayout(
    definition(buildingId),
    anchor,
    direction
  );
  if (!result.ok) throw new Error("Test layout is unsafe");
  return result.layout.footprint;
}

function definition(buildingId: BuildingDefinitionId) {
  const result = TEST_SPATIAL_BUILDING_CONTENT.buildings.find(
    (building) => building.id === buildingId
  );
  if (!result) throw new Error(`Missing ${buildingId}`);
  return result as typeof result & {
    readonly footprint: readonly GridOffset[];
  };
}

function createSimulation(): Simulation {
  return new Simulation(42, TEST_SPATIAL_BUILDING_CONTENT);
}
