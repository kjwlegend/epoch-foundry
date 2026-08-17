import { describe, expect, it } from "vitest";
import {
  Simulation,
  type SaveGame,
  type SimulationContent
} from "../src";
import {
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";
import { outputItemAt } from "./fixtures/building-output-fixtures";

const TEST_ITEM_ID = "item.test-ore";

describe("stable item ID content boundary", () => {
  it("extracts, transports, delivers, and counts an injected item", () => {
    const content = contentWithTestItem();
    const simulation = new Simulation(9988, content);

    simulation.placeBuilding("building.extractor", { x: -6, y: 0 }, 1);
    for (let x = -5; x <= -1; x += 1) {
      simulation.placeBuilding("building.belt", { x, y: 0 }, 1);
    }
    simulation.tickSteps(300);

    const snapshot = simulation.snapshot();
    expect(snapshot.deliveredByItem[TEST_ITEM_ID]).toBeGreaterThan(0);
    expect(
      snapshot.deliveredByItem[TEST_RAW_ITEM_ID]
    ).toBe(0);
    expect(
      simulation
        .drainEvents()
        .some(
          ({ event }) =>
            event.type === "item.delivered" &&
            event.itemId === TEST_ITEM_ID
        )
    ).toBe(true);
  });

  it("rejects an unregistered content reference with its field path", () => {
    const content = contentWithTestItem();
    expect(
      () =>
        new Simulation(9988, {
          ...content,
          resourceNodes: content.resourceNodes.map(
            (resourceNode) => ({
              ...resourceNode,
              outputItemId: "item.unregistered"
            })
          )
        })
    ).toThrow(
      "resource-node.material-source.outputItemId references unknown item item.unregistered"
    );
  });

  it("round-trips mixed registered items and rejects unknown saved items", () => {
    const content = contentWithTestItem();
    const base = new Simulation(9988, content).toSave();
    const save: SaveGame = {
      ...base,
      delivered: 2,
      deliveredByItem: {
        ...base.deliveredByItem,
        [TEST_RAW_ITEM_ID]: 1,
        [TEST_ITEM_ID]: 1
      },
      nextItemId: 3,
      buildings: [
        belt(2, 2, 1, TEST_ITEM_ID),
        belt(3, 2, 2, TEST_RAW_ITEM_ID)
      ],
      buildingRuntime: [
        runtime(2, 2),
        runtime(3, 2)
      ]
    };

    const restored = Simulation.fromSave(save, content);
    expect(restored.toSave()).toEqual(save);
    expect(
      outputItemAt(restored, { x: 2, y: 2 })?.itemId
    ).toBe(TEST_ITEM_ID);
    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          buildings: [
            belt(2, 2, 1, "item.unregistered"),
            belt(3, 2, 2, TEST_RAW_ITEM_ID)
          ]
        },
        content
      )
    ).toThrow(
      "save.buildings.item references unknown item item.unregistered"
    );
  });
});

function contentWithTestItem(): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.item-id.1",
    itemIds: [
      ...TEST_SIMULATION_CONTENT.itemIds,
      TEST_ITEM_ID
    ],
    resourceNodes: TEST_SIMULATION_CONTENT.resourceNodes.map(
      (resourceNode) => ({
        ...resourceNode,
        outputItemId: TEST_ITEM_ID
      })
    )
  };
}

function belt(
  x: number,
  y: number,
  id: number,
  itemId: `item.${string}`
): SaveGame["buildings"][number] {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction: 1,
    item: { id, itemId, progress: 400 }
  };
}

function runtime(x: number, y: number) {
  return {
    position: { x, y },
    blockedTicks: 0,
    operatingState: "moving" as const,
    stateSinceTick: 0,
    lastRejection: null,
    outputTicks: []
  };
}
