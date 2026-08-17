import { describe, expect, it } from "vitest";
import {
  Simulation,
  type SaveGame,
  type SimulationContent
} from "../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";
import {
  outputItemAt,
  outputItemOf
} from "./fixtures/building-output-fixtures";

describe("fixed tick system order", () => {
  it("lets an extractor created item enter the transfer stage in the same tick", () => {
    const simulation = Simulation.fromSave(
      saveWithBuildings([
        {
          buildingId: "building.extractor",
          kind: "extractor",
          position: { x: -1, y: 0 },
          direction: 1,
          sourceStates: [
            {
              position: { x: -1, y: 0 },
              cycleTicks: 23
            }
          ],
          outputQueue: []
        }
      ], EXTRACTOR_NEXT_TO_HUB_CONTENT),
      EXTRACTOR_NEXT_TO_HUB_CONTENT
    );

    simulation.tickSteps(1);

    expect(simulation.toSave()).toMatchObject({
      tick: 1,
      delivered: 1,
      deliveredByItem: {
        [TEST_PROCESSED_ITEM_ID]: 0,
        [TEST_RAW_ITEM_ID]: 1
      },
      nextItemId: 2,
      buildings: [
        {
          kind: "extractor",
          sourceStates: [
            {
              position: { x: -1, y: 0 },
              cycleTicks: 0
            }
          ],
          outputQueue: []
        }
      ],
      deliveryRecords: [
        { tick: 1, itemId: TEST_RAW_ITEM_ID }
      ]
    });
  });

  it("moves an item at most one building per tick", () => {
    const simulation = Simulation.fromSave(
      saveWithBuildings([
        {
          buildingId: "building.belt",
          kind: "belt",
          position: { x: -2, y: 0 },
          direction: 1,
          item: {
            id: 1,
            itemId: TEST_RAW_ITEM_ID,
            progress: 1_000
          }
        },
        {
          buildingId: "building.belt",
          kind: "belt",
          position: { x: -1, y: 0 },
          direction: 1,
          item: null
        }
      ]),
      TEST_SIMULATION_CONTENT
    );

    simulation.tickSteps(1);

    expect(simulation.delivered).toBe(0);
    expect(outputItemAt(simulation, { x: -2, y: 0 })).toBeNull();
    expect(outputItemAt(simulation, { x: -1, y: 0 })).toEqual({
      id: 1,
      itemId: TEST_RAW_ITEM_ID,
      progress: 0
    });
  });

  it("rebuilds cached transport routes after rotation", () => {
    const simulation = Simulation.fromSave(
      saveWithBuildings([
        {
          buildingId: "building.belt",
          kind: "belt",
          position: { x: -2, y: 0 },
          direction: 1,
          item: {
            id: 1,
            itemId: TEST_RAW_ITEM_ID,
            progress: 1_000
          }
        },
        {
          buildingId: "building.belt",
          kind: "belt",
          position: { x: -1, y: 0 },
          direction: 1,
          item: null
        }
      ]),
      TEST_SIMULATION_CONTENT
    );

    simulation.tickSteps(1);
    simulation.setDirection({ x: -1, y: 0 }, 3);
    simulation.tickSteps(7);

    expect(simulation.delivered).toBe(0);
    expect(outputItemAt(simulation, { x: -2, y: 0 })).toMatchObject({
      id: 1,
      itemId: TEST_RAW_ITEM_ID
    });
    expect(outputItemAt(simulation, { x: -1, y: 0 })).toBeNull();
  });
});

function saveWithBuildings(
  buildings: SaveGame["buildings"],
  content: SimulationContent = TEST_SIMULATION_CONTENT
): SaveGame {
  const base = new Simulation(9988, content).toSave();
  return {
    ...base,
    nextItemId:
      Math.max(
        0,
        ...buildings.map(
          (building) => outputItemOf(building)?.id ?? 0
        )
      ) + 1,
    buildings,
    buildingRuntime: buildings.map((building) => ({
      position: { ...building.position },
      blockedTicks: 0,
      operatingState: "ready",
      stateSinceTick: 0,
      lastRejection: null,
      outputTicks: []
    }))
  };
}

const EXTRACTOR_NEXT_TO_HUB_CONTENT: SimulationContent = {
  ...TEST_SIMULATION_CONTENT,
  contentVersion: "test.tick-order.1",
  resourceDistribution: {
    ...TEST_SIMULATION_CONTENT.resourceDistribution,
    fixedPlacements: [
      ...TEST_SIMULATION_CONTENT.resourceDistribution
        .fixedPlacements,
      {
        position: { x: -1, y: 0 },
        resourceNodeId: "resource-node.material-source"
      }
    ]
  }
};
