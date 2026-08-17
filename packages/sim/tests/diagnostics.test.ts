import { describe, expect, it } from "vitest";
import {
  Simulation,
  type BuildingState,
  type ItemId,
  type SaveGame
} from "../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";
import { outputItemAt } from "./fixtures/building-output-fixtures";

describe("authoritative building diagnostics", () => {
  it("distinguishes short backpressure from a 40-tick blockage", () => {
    const simulation = simulationWithBuildings([
      belt(4, 4, 1, 1),
      belt(5, 4, 1, 2)
    ]);

    simulation.tickSteps(39);
    expect(stateAt(simulation, 4, 4)).toBe("ready-to-output");

    simulation.tickSteps(1);
    expect(stateAt(simulation, 4, 4)).toBe("blocked-output");
    expect(
      simulation
        .drainEvents()
        .some(
          ({ event }) =>
            event.type === "building.output-blocked"
        )
    ).toBe(true);
  });

  it("reports a disconnected output immediately", () => {
    const simulation = simulationWithBuildings([
      belt(4, 4, 1, 1)
    ]);
    const diagnostic = diagnosticAt(simulation, 4, 4);

    expect(diagnostic.state).toBe("disconnected-output");
    expect(diagnostic.reason).toBe("no-receiver");
  });

  it("reports wrong-side input on the converter and recovers after rotation", () => {
    const simulation = simulationWithBuildings([
      belt(-2, 0, 1, 1),
      {
        buildingId: "building.processor.test",
        kind: "tuner",
        position: { x: -1, y: 0 },
        direction: 0,
        item: null,
        processingTicks: 0
      }
    ]);

    simulation.tickSteps(1);
    expect(diagnosticAt(simulation, -1, 0)).toMatchObject({
      state: "invalid-input",
      reason: "wrong-input-side"
    });
    expect(
      simulation.drainEvents().map(({ event }) => event)
    ).toContainEqual({
      type: "building.input-rejected",
      buildingId: "building.processor.test",
      position: { x: -1, y: 0 },
      itemId: TEST_RAW_ITEM_ID,
      reason: "wrong-input-side"
    });

    simulation.setDirection({ x: -1, y: 0 }, 1);
    simulation.tickSteps(1);
    expect(diagnosticAt(simulation, -1, 0).state).toBe(
      "processing"
    );
    expect(outputItemAt(simulation, { x: -2, y: 0 })).toBeNull();
  });

  it("clears a target rejection when a later source succeeds in the same tick", () => {
    const simulation = simulationWithBuildings([
      belt(2, 1, 2, 1),
      belt(1, 2, 1, 2),
      {
        buildingId: "building.processor.test",
        kind: "tuner",
        position: { x: 2, y: 2 },
        direction: 1,
        item: null,
        processingTicks: 0
      }
    ]);

    simulation.tickSteps(1);

    expect(diagnosticAt(simulation, 2, 2)).toMatchObject({
      state: "processing",
      reason: null
    });
    expect(
      simulation.getBuilding({ x: 2, y: 2 })
    ).toMatchObject({
      kind: "tuner",
      item: {
        id: 2,
        itemId: TEST_RAW_ITEM_ID,
        progress: 0
      }
    });
    expect(runtimeAt(simulation, 2, 2).lastRejection).toBeNull();
    expect(outputItemAt(simulation, { x: 2, y: 1 })).toMatchObject({
      id: 1
    });
  });

  it("clears a wrong-side target rejection immediately when its source leaves", () => {
    const simulation = simulationWithBuildings([
      belt(2, 1, 2, 1),
      {
        buildingId: "building.processor.test",
        kind: "tuner",
        position: { x: 2, y: 2 },
        direction: 1,
        item: null,
        processingTicks: 0
      }
    ]);
    simulation.tickSteps(1);
    expect(diagnosticAt(simulation, 2, 2).state).toBe(
      "invalid-input"
    );

    expect(simulation.removeBuilding({ x: 2, y: 1 })).toBe(true);

    expect(diagnosticAt(simulation, 2, 2)).toMatchObject({
      state: "waiting-input",
      reason: null
    });
    expect(runtimeAt(simulation, 2, 2).lastRejection).toBeNull();
  });

  it("clears a wrong-side target rejection immediately when its source turns away", () => {
    const simulation = simulationWithBuildings([
      belt(2, 1, 2, 1),
      {
        buildingId: "building.processor.test",
        kind: "tuner",
        position: { x: 2, y: 2 },
        direction: 1,
        item: null,
        processingTicks: 0
      }
    ]);
    simulation.tickSteps(1);
    expect(diagnosticAt(simulation, 2, 2).state).toBe(
      "invalid-input"
    );

    expect(simulation.setDirection({ x: 2, y: 1 }, 1)).toBe(true);

    expect(diagnosticAt(simulation, 2, 2)).toMatchObject({
      state: "waiting-input",
      reason: null
    });
    expect(runtimeAt(simulation, 2, 2).lastRejection).toBeNull();
  });

  it("rejects an unsupported processed item without consuming it", () => {
    const simulation = simulationWithBuildings([
      belt(-2, 0, 1, 1, TEST_PROCESSED_ITEM_ID),
      {
        buildingId: "building.processor.test",
        kind: "tuner",
        position: { x: -1, y: 0 },
        direction: 1,
        item: null,
        processingTicks: 0
      }
    ]);

    simulation.tickSteps(1);

    expect(diagnosticAt(simulation, -1, 0)).toMatchObject({
      state: "invalid-input",
      reason: "unsupported-item"
    });
    expect(outputItemAt(simulation, { x: -2, y: 0 })?.itemId).toBe(
      TEST_PROCESSED_ITEM_ID
    );

    expect(simulation.removeBuilding({ x: -2, y: 0 })).toBe(true);
    expect(diagnosticAt(simulation, -1, 0)).toMatchObject({
      state: "waiting-input",
      reason: null
    });
  });
});

function simulationWithBuildings(
  buildings: readonly BuildingState[]
): Simulation {
  const base = new Simulation(
    undefined,
    TEST_SIMULATION_CONTENT
  ).toSave();
  const save: SaveGame = {
    ...base,
    nextItemId: 10,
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

function belt(
  x: number,
  y: number,
  direction: 0 | 1 | 2 | 3,
  itemId: number,
  itemKind: ItemId = TEST_RAW_ITEM_ID
): BuildingState {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { x, y },
    direction,
    item: { id: itemId, itemId: itemKind, progress: 1_000 }
  };
}

function diagnosticAt(
  simulation: Simulation,
  x: number,
  y: number
) {
  const building = simulation
    .snapshot()
    .buildings.find(
      (candidate) =>
        candidate.position.x === x && candidate.position.y === y
    );
  if (!building) throw new Error(`Missing building at ${x},${y}`);
  return building.diagnostic;
}

function stateAt(
  simulation: Simulation,
  x: number,
  y: number
) {
  return diagnosticAt(simulation, x, y).state;
}

function runtimeAt(
  simulation: Simulation,
  x: number,
  y: number
) {
  const runtime = simulation
    .toSave()
    .buildingRuntime.find(
      (candidate) =>
        candidate.position.x === x && candidate.position.y === y
    );
  if (!runtime) throw new Error(`Missing runtime at ${x},${y}`);
  return runtime;
}
