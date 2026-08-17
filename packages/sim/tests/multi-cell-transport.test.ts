import { describe, expect, it } from "vitest";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  type SaveGame
} from "../src";
import {
  SPATIAL_TWO_BY_TWO_ID,
  TEST_SPATIAL_BUILDING_CONTENT
} from "./fixtures/test-spatial-building-content";
import { TEST_RAW_ITEM_ID } from "./fixtures/test-simulation-content";
import { outputItemAt } from "./fixtures/building-output-fixtures";

describe("multi-cell transport target resolution", () => {
  it("resolves a receiver through its secondary occupied cell", () => {
    const simulation = new Simulation(
      42,
      TEST_SPATIAL_BUILDING_CONTENT
    );
    simulation.placeBuilding(
      SPATIAL_TWO_BY_TWO_ID,
      { x: 5, y: 5 },
      0
    );
    simulation.placeBuilding("building.belt", { x: 4, y: 6 }, 1);
    const loaded = Simulation.fromSave(
      withLoadedSource(simulation.toSave()),
      TEST_SPATIAL_BUILDING_CONTENT
    );

    expect(loaded.inspectOutputEdge({ x: 4, y: 6 })).toMatchObject({
      status: "accepting",
      target: {
        kind: "building",
        position: { x: 5, y: 6 },
        buildingId: SPATIAL_TWO_BY_TWO_ID
      }
    });
    loaded.tickSteps(1);
    expect(outputItemAt(loaded, { x: 4, y: 6 })).toBeNull();
    expect(outputItemAt(loaded, { x: 5, y: 6 })).toMatchObject({
      itemId: TEST_RAW_ITEM_ID,
      progress: 0
    });
  });
});

function withLoadedSource(save: SaveGame): SaveGame {
  return {
    ...save,
    nextItemId: 2,
    buildings: save.buildings.map((building) =>
      building.position.x === 4 && building.position.y === 6
        ? {
            ...building,
            item: {
              id: 1,
              itemId: TEST_RAW_ITEM_ID,
              progress: ITEM_PROGRESS_MAX
            }
          }
        : building
    )
  };
}
