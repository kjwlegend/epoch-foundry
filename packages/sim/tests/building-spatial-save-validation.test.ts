import { describe, expect, it } from "vitest";
import {
  Simulation,
  type Direction,
  type GridPosition,
  type SaveGame
} from "../src";
import {
  SPATIAL_ONE_BY_TWO_ID,
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";

describe("multi-cell V7 derived spatial validation", () => {
  it("round trips one anchor/runtime while rebuilding every occupied cell", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: -8, y: -8 },
      3
    );
    const save = simulation.toSave();
    const encoded = simulation.serializeSave();

    expect(save.buildings).toHaveLength(1);
    expect(save.buildingRuntime).toHaveLength(1);
    const restored = Simulation.fromSave(
      save,
      TEST_SPATIAL_BUILDING_CONTENT
    );
    expect(restored.serializeSave()).toBe(encoded);
    for (const position of [
      { x: -8, y: -8 },
      { x: -8, y: -9 },
      { x: -7, y: -8 },
      { x: -7, y: -9 }
    ]) {
      expect(restored.getBuilding(position)).toMatchObject({
        position: { x: -8, y: -8 }
      });
    }
  });

  it("rejects footprints that overlap despite distinct anchors", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 4, y: 4 },
      0
    );
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 8, y: 4 },
      0
    );
    const broken = replaceSavedBuilding(
      simulation.toSave(),
      1,
      { x: 5, y: 5 },
      0
    );

    expect(() =>
      Simulation.fromSave(
        broken,
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow(
      "save.buildings[5,5].footprint overlaps 4,4 at 5,5"
    );
  });

  it("rejects a secondary hub cell and an unsafe output target", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_ONE_BY_TWO_ID,
      { x: 0, y: -2 },
      0
    );
    const hubOverlap = replaceSavedBuilding(
      simulation.toSave(),
      0,
      { x: 0, y: -1 },
      0
    );
    expect(() =>
      Simulation.fromSave(
        hubOverlap,
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow(
      "save.buildings[0,-1].footprint overlaps hub at 0,0"
    );

    const unsafeOutput = replaceSavedBuilding(
      simulation.toSave(),
      0,
      { x: Number.MAX_SAFE_INTEGER, y: 2 },
      1
    );
    expect(() =>
      Simulation.fromSave(
        unsafeOutput,
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow(
      /save\.buildings\[9007199254740991,2\]\.position\/direction resolves unsafe coordinate/
    );
  });

  it("keeps runtime cardinality anchored to one instance", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 4, y: 4 },
      0
    );
    const save = simulation.toSave();
    const runtime = save.buildingRuntime[0];
    if (!runtime) throw new Error("Missing runtime fixture");

    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          buildingRuntime: []
        },
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow("Missing building runtime state");
    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          buildingRuntime: [runtime, { ...runtime }]
        },
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow("Invalid building runtime state at 4,4");
    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          buildingRuntime: [
            runtime,
            {
              ...runtime,
              position: { x: 5, y: 5 }
            }
          ]
        },
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow("Invalid building runtime state at 5,5");
  });

  it("rejects an unsafe derived footprint independently of output", () => {
    const simulation = createSimulation();
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 4, y: 4 },
      0
    );
    const unsafeFootprint = replaceSavedBuilding(
      simulation.toSave(),
      0,
      { x: Number.MAX_SAFE_INTEGER, y: 2 },
      0
    );

    expect(() =>
      Simulation.fromSave(
        unsafeFootprint,
        TEST_SPATIAL_BUILDING_CONTENT
      )
    ).toThrow(
      /save\.buildings\[9007199254740991,2\]\.position\/direction resolves unsafe coordinate/
    );
  });
});

function createSimulation(): Simulation {
  return new Simulation(42, TEST_SPATIAL_BUILDING_CONTENT);
}

function replaceSavedBuilding(
  save: SaveGame,
  index: number,
  position: GridPosition,
  direction: Direction
): SaveGame {
  return {
    ...save,
    buildings: save.buildings.map((building, buildingIndex) =>
      buildingIndex === index
        ? { ...building, position, direction }
        : building
    )
  };
}
