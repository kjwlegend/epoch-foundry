import { describe, expect, it } from "vitest";
import {
  Simulation,
  type BuildingDefinitionId,
  type Direction,
  type GridPosition,
  type PlacementResult
} from "../src";
import {
  FORESTRY_ID,
  createExtractionCoverageTestContent
} from "./fixtures/test-extraction-coverage-content";
import {
  SPATIAL_ONE_BY_TWO_ID,
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";
import {
  TEST_RAW_ITEM_ID
} from "./fixtures/test-simulation-content";

const BOUNDS = {
  minX: -5,
  maxX: 15,
  minY: -5,
  maxY: 25
};

describe("building command failure atomicity", () => {
  it.each(failureCases())(
    "keeps check and failed place identical for $name",
    ({ simulation, buildingId, anchor, direction, reason }) => {
      simulation.drainEvents();
      const beforeSave = simulation.serializeSave();
      const beforeSnapshot = simulation.snapshot();
      const beforeSummary = simulation.summarySnapshot();
      const beforeWorld = simulation.worldSnapshot(BOUNDS);

      const checked = simulation.checkBuildingPlacement(
        buildingId,
        anchor,
        direction
      );
      expect(checked).toMatchObject({ ok: false, reason });
      expect(
        simulation.placeBuilding(buildingId, anchor, direction)
      ).toEqual(checked);

      expect(simulation.serializeSave()).toBe(beforeSave);
      expect(simulation.snapshot()).toBe(beforeSnapshot);
      expect(simulation.summarySnapshot()).toBe(beforeSummary);
      expect(simulation.worldSnapshot(BOUNDS)).toBe(beforeWorld);
      expect(simulation.drainEvents()).toEqual([]);
    }
  );

  it("preserves nontrivial state and caches after a failed secondary rotation", () => {
    const fixture = spatialSimulation();
    fixture.placeBuilding(
      SPATIAL_ONE_BY_TWO_ID,
      { x: 10, y: 10 },
      0
    );
    fixture.placeBuilding("building.belt", { x: 9, y: 10 }, 0);
    const base = fixture.toSave();
    const simulation = Simulation.fromSave(
      {
        ...base,
        tick: 10,
        nextItemId: 2,
        buildings: base.buildings.map((building) =>
          building.buildingId === SPATIAL_ONE_BY_TWO_ID
            ? {
                ...building,
                item: {
                  id: 1,
                  itemId: TEST_RAW_ITEM_ID,
                  progress: 400
                }
              }
            : building
        ),
        buildingRuntime: base.buildingRuntime.map((runtime) =>
          runtime.position.x === 10 && runtime.position.y === 10
            ? {
                ...runtime,
                blockedTicks: 2,
                operatingState: "moving",
                stateSinceTick: 4,
                outputTicks: [3, 7]
              }
            : runtime
        )
      },
      TEST_SPATIAL_BUILDING_CONTENT
    );
    const beforeSave = simulation.serializeSave();
    const beforeSnapshot = simulation.snapshot();
    const beforeSummary = simulation.summarySnapshot();
    const beforeWorld = simulation.worldSnapshot(BOUNDS);

    expect(
      simulation.checkBuildingRotation({ x: 10, y: 11 }, 1)
    ).toEqual({
      ok: false,
      reason: "occupied",
      details: { position: { x: 9, y: 10 } }
    });
    expect(simulation.setDirection({ x: 10, y: 11 }, 1)).toBe(
      false
    );

    expect(simulation.serializeSave()).toBe(beforeSave);
    expect(simulation.snapshot()).toBe(beforeSnapshot);
    expect(simulation.summarySnapshot()).toBe(beforeSummary);
    expect(simulation.worldSnapshot(BOUNDS)).toBe(beforeWorld);
    expect(simulation.drainEvents()).toEqual([]);
  });
});

interface FailureCase {
  readonly name: string;
  readonly simulation: Simulation;
  readonly buildingId: BuildingDefinitionId;
  readonly anchor: GridPosition;
  readonly direction: Direction;
  readonly reason: Extract<
    PlacementResult,
    { readonly ok: false }
  >["reason"];
}

function failureCases(): readonly FailureCase[] {
  const occupied = spatialSimulation();
  occupied.placeBuilding(
    SPATIAL_TWO_BY_TWO_ID,
    { x: 10, y: 20 },
    0
  );

  const hub = spatialSimulation();
  hub.placeBuilding("building.belt", { x: 0, y: -1 }, 0);

  return [
    {
      name: "occupied",
      simulation: occupied,
      buildingId: SPATIAL_ONE_BY_TWO_ID,
      anchor: { x: 11, y: 19 },
      direction: 0,
      reason: "occupied"
    },
    {
      name: "hub priority",
      simulation: hub,
      buildingId: SPATIAL_ONE_BY_TWO_ID,
      anchor: { x: 0, y: -1 },
      direction: 0,
      reason: "hub"
    },
    {
      name: "resource coverage",
      simulation: new Simulation(
        42,
        createExtractionCoverageTestContent([])
      ),
      buildingId: FORESTRY_ID,
      anchor: { x: 10, y: 20 },
      direction: 0,
      reason: "extractor-needs-resource"
    }
  ];
}

function spatialSimulation(): Simulation {
  return new Simulation(42, TEST_SPATIAL_BUILDING_CONTENT);
}
