import { describe, expect, it } from "vitest";
import {
  DIRECTION_VECTORS,
  Simulation,
  type BuildingState,
  type Direction,
  type GridPosition,
  type ItemId,
  type ItemState,
  type SaveGame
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

describe("Simulation.inspectOutputEdge", () => {
  it("returns null for invalid positions and positions without a building", () => {
    const simulation = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    );

    expect(
      simulation.inspectOutputEdge({ x: Number.NaN, y: 0 })
    ).toBeNull();
    expect(
      simulation.inspectOutputEdge({
        x: Number.MAX_SAFE_INTEGER + 1,
        y: 0
      })
    ).toBeNull();
    expect(
      simulation.inspectOutputEdge({ x: 8, y: 8 })
    ).toBeNull();
  });

  it("is conservative when the source has no current ready output item", () => {
    const emptySource = belt(4, 4, 1, null);
    const movingSource = belt(4, 6, 1, {
      id: 1,
      itemId: TEST_RAW_ITEM_ID,
      progress: 999
    });
    const simulation = simulationWithBuildings([
      emptySource,
      belt(5, 4, 1, null),
      movingSource,
      belt(5, 6, 1, null)
    ]);

    expect(simulation.inspectOutputEdge({ x: 4, y: 4 })).toEqual({
      status: "unknown",
      sourcePosition: { x: 4, y: 4 },
      itemId: null,
      target: {
        kind: "building",
        position: { x: 5, y: 4 },
        buildingId: "building.belt",
        runtimeKind: "belt"
      },
      reason: "no-current-output-item"
    });
    expect(simulation.inspectOutputEdge({ x: 4, y: 6 })).toEqual({
      status: "unknown",
      sourcePosition: { x: 4, y: 6 },
      itemId: null,
      target: {
        kind: "building",
        position: { x: 5, y: 6 },
        buildingId: "building.belt",
        runtimeKind: "belt"
      },
      reason: "no-current-output-item"
    });
  });

  it.each<Direction>([0, 1, 2, 3])(
    "accepts a supported processor input from its back in direction %s",
    (direction) => {
      const targetPosition = { x: 10, y: 10 };
      const vector = DIRECTION_VECTORS[direction];
      const sourcePosition = {
        x: targetPosition.x - vector.x,
        y: targetPosition.y - vector.y
      };
      const simulation = simulationWithBuildings([
        belt(sourcePosition.x, sourcePosition.y, direction, readyItem(1)),
        processor(targetPosition, direction)
      ]);

      expect(
        simulation.inspectOutputEdge(sourcePosition)
      ).toMatchObject({
        status: "accepting",
        sourcePosition,
        itemId: TEST_RAW_ITEM_ID,
        target: {
          kind: "building",
          position: targetPosition,
          buildingId: "building.processor.test",
          runtimeKind: "tuner"
        }
      });

      simulation.tickSteps(1);
      expect(outputItemAt(simulation, sourcePosition)).toBeNull();
      expect(
        outputItemAt(simulation, targetPosition)?.itemId
      ).toBe(TEST_RAW_ITEM_ID);
    }
  );

  it.each([
    [{ x: 0, y: 1 }, 0],
    [{ x: -1, y: 0 }, 1],
    [{ x: 0, y: -1 }, 2],
    [{ x: 1, y: 0 }, 3]
  ] as const)(
    "recognizes the hub as an accepting endpoint from %j",
    (position, direction) => {
      const simulation = simulationWithBuildings([
        belt(
          position.x,
          position.y,
          direction,
          readyItem(1)
        )
      ]);

      expect(simulation.inspectOutputEdge(position)).toEqual({
        status: "accepting",
        sourcePosition: position,
        itemId: TEST_RAW_ITEM_ID,
        target: {
          kind: "hub",
          position: { x: 0, y: 0 }
        }
      });
    }
  );

  it("distinguishes empty and non-receiving extractor targets", () => {
    const emptySimulation = simulationWithBuildings([
      belt(4, 4, 1, readyItem(1))
    ]);
    expect(
      emptySimulation.inspectOutputEdge({ x: 4, y: 4 })
    ).toEqual({
      status: "disconnected",
      sourcePosition: { x: 4, y: 4 },
      itemId: TEST_RAW_ITEM_ID,
      target: {
        kind: "empty",
        position: { x: 5, y: 4 }
      },
      reason: "no-receiver"
    });

    const extractorSimulation = simulationWithBuildings([
      belt(-7, 0, 1, readyItem(1)),
      extractor({ x: -6, y: 0 }, 1, null)
    ]);
    expect(
      extractorSimulation.inspectOutputEdge({ x: -7, y: 0 })
    ).toEqual({
      status: "disconnected",
      sourcePosition: { x: -7, y: 0 },
      itemId: TEST_RAW_ITEM_ID,
      target: {
        kind: "building",
        position: { x: -6, y: 0 },
        buildingId: "building.extractor",
        runtimeKind: "extractor"
      },
      reason: "no-receiver"
    });
  });

  it("accepts ready output from an extractor into an empty belt", () => {
    const simulation = simulationWithBuildings([
      extractor(
        { x: -6, y: 0 },
        1,
        readyItem(1)
      ),
      belt(-5, 0, 1, null)
    ]);

    expect(
      simulation.inspectOutputEdge({ x: -6, y: 0 })
    ).toMatchObject({
      status: "accepting",
      itemId: TEST_RAW_ITEM_ID,
      target: {
        kind: "building",
        buildingId: "building.belt",
        runtimeKind: "belt"
      }
    });
  });

  it("reports exact capacity, input-side, and recipe rejections", () => {
    const fullTarget = simulationWithBuildings([
      belt(4, 4, 1, readyItem(1)),
      belt(5, 4, 1, readyItem(2))
    ]);
    expect(
      fullTarget.inspectOutputEdge({ x: 4, y: 4 })
    ).toMatchObject({
      status: "rejected",
      reason: "target-full",
      itemId: TEST_RAW_ITEM_ID
    });

    const wrongSide = simulationWithBuildings([
      belt(9, 10, 1, readyItem(1)),
      processor({ x: 10, y: 10 }, 0)
    ]);
    expect(
      wrongSide.inspectOutputEdge({ x: 9, y: 10 })
    ).toMatchObject({
      status: "rejected",
      reason: "wrong-input-side",
      itemId: TEST_RAW_ITEM_ID
    });

    const unsupportedItem = simulationWithBuildings([
      belt(
        9,
        10,
        1,
        readyItem(1, TEST_PROCESSED_ITEM_ID)
      ),
      processor({ x: 10, y: 10 }, 1)
    ]);
    expect(
      unsupportedItem.inspectOutputEdge({ x: 9, y: 10 })
    ).toMatchObject({
      status: "rejected",
      reason: "unsupported-item",
      itemId: TEST_PROCESSED_ITEM_ID
    });
  });

  it("uses the same capacity decision as transfer execution", () => {
    const simulation = simulationWithBuildings([
      belt(4, 4, 1, readyItem(1)),
      belt(5, 4, 1, readyItem(2))
    ]);
    expect(
      simulation.inspectOutputEdge({ x: 4, y: 4 })
    ).toMatchObject({
      status: "rejected",
      reason: "target-full"
    });

    simulation.tickSteps(1);
    expect(
      simulation.buildingSnapshot({ x: 4, y: 4 })?.diagnostic
        .lastRejection
    ).toMatchObject({
      reason: "target-full",
      otherPosition: { x: 5, y: 4 }
    });
    expect(
      outputItemAt(simulation, { x: 4, y: 4 })?.id
    ).toBe(1);
  });

  it("does not mutate world, runtime, events, tick, snapshots, or saves", () => {
    const simulation = simulationWithBuildings([
      belt(4, 4, 1, readyItem(1)),
      belt(5, 4, 1, null)
    ]);
    const snapshot = simulation.snapshot();
    const save = simulation.toSave();
    const tick = simulation.tick;

    expect(
      simulation.inspectOutputEdge({ x: 4, y: 4 })?.status
    ).toBe("accepting");

    expect(simulation.tick).toBe(tick);
    expect(simulation.snapshot()).toBe(snapshot);
    expect(simulation.toSave()).toEqual(save);
    expect(simulation.drainEvents()).toEqual([]);
  });
});

function simulationWithBuildings(
  buildings: readonly BuildingState[]
): Simulation {
  const base = new Simulation(
    42,
    TEST_SIMULATION_CONTENT
  ).toSave();
  const save: SaveGame = {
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
  return Simulation.fromSave(save, TEST_SIMULATION_CONTENT);
}

function readyItem(
  id: number,
  itemId: ItemId = TEST_RAW_ITEM_ID
) {
  return { id, itemId, progress: 1_000 };
}

function belt(
  x: number,
  y: number,
  direction: Direction,
  item: ItemState | null
): BuildingState {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction,
    item
  };
}

function extractor(
  position: GridPosition,
  direction: Direction,
  item: ItemState | null
): BuildingState {
  return {
    buildingId: "building.extractor",
    kind: "extractor",
    position,
    direction,
    sourceStates: [
      { position: { ...position }, cycleTicks: 0 }
    ],
    outputQueue: item ? [item] : []
  };
}

function processor(
  position: GridPosition,
  direction: Direction
): BuildingState {
  return {
    buildingId: "building.processor.test",
    kind: "tuner",
    position,
    direction,
    item: null,
    processingTicks: 0
  };
}
