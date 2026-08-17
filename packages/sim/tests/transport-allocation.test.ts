import { describe, expect, it } from "vitest";
import {
  createTransportTopology,
  runTransferStage
} from "../src/systems/transport-system";
import {
  compileSimulationContent,
  type BuildingState,
  type ItemState
} from "../src";
import {
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

describe("transport hot-loop state reuse", () => {
  it("moves the same stable item object and reuses receiver scratch", () => {
    const item: ItemState = {
      id: 7,
      itemId: TEST_RAW_ITEM_ID,
      progress: 1_000
    };
    const source: BuildingState = {
      buildingId: "building.belt",
      kind: "belt",
      position: { x: -2, y: 0 },
      direction: 1,
      item
    };
    const target: BuildingState = {
      buildingId: "building.belt",
      kind: "belt",
      position: { x: -1, y: 0 },
      direction: 1,
      item: null
    };
    const buildings = [source, target];
    const byPosition = new Map(
      buildings.map((building) => [
        `${building.position.x},${building.position.y}`,
        building
      ])
    );
    const topology = createTransportTopology(
      buildings,
      byPosition
    );
    const compiledContent = compileSimulationContent(
      TEST_SIMULATION_CONTENT
    );

    runTransferStage(
      buildings,
      compiledContent,
      () => {},
      topology
    );

    expect(source.item).toBeNull();
    expect(target.item).toBe(item);
    expect(target.item).toEqual({
      id: 7,
      itemId: TEST_RAW_ITEM_ID,
      progress: 0
    });
    expect([...topology.receiverOpen]).toEqual([0, 0]);

    runTransferStage(
      buildings,
      compiledContent,
      () => {},
      topology
    );
    expect([...topology.receiverOpen]).toEqual([1, 0]);
  });
});
