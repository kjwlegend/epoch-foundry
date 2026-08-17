import { describe, expect, it } from "vitest";
import {
  Simulation,
  type SaveGame
} from "../src";
import {
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

const FIRST_SOURCE = { x: -6, y: 0 };
const SECOND_SOURCE = { x: 5, y: -4 };

describe("whole extraction-stage item ID preflight", () => {
  it("rejects a multi-extractor tick before any domain mutation", () => {
    const simulation = Simulation.fromSave(
      saveAtItemIdBoundary(),
      TEST_SIMULATION_CONTENT
    );
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: 20, y: 20 },
        0
      )
    ).toMatchObject({ ok: true });
    const before = simulation.serializeSave();
    const beforeTick = simulation.tick;

    expect(() => simulation.tickSteps(1)).toThrow(
      "Extractor item ID range is exhausted"
    );

    expect(simulation.tick).toBe(beforeTick);
    expect(simulation.serializeSave()).toBe(before);
    expect(
      simulation.drainEvents().map(({ event }) => event.type)
    ).toEqual(["building.placed"]);

    expect(simulation.removeBuilding(FIRST_SOURCE)).toBe(true);
    simulation.drainEvents();
    simulation.tickSteps(23);

    const continued = simulation.toSave();
    expect(continued.tick).toBe(23);
    expect(continued.nextItemId).toBe(
      Number.MAX_SAFE_INTEGER
    );
    const remaining = continued.buildings.find(
      (building) => building.kind === "extractor"
    );
    if (!remaining || remaining.kind !== "extractor") {
      throw new Error("Expected remaining extractor");
    }
    expect(remaining.outputQueue).toEqual([
      {
        id: Number.MAX_SAFE_INTEGER - 1,
        itemId: "item.raw-material",
        progress: 1_000
      }
    ]);
    expect(
      new Set(remaining.outputQueue.map((item) => item.id)).size
    ).toBe(remaining.outputQueue.length);

    const restored = Simulation.fromSave(
      continued,
      TEST_SIMULATION_CONTENT
    );
    expect(restored.serializeSave()).toBe(
      simulation.serializeSave()
    );
  });
});

function saveAtItemIdBoundary(): SaveGame {
  const simulation = new Simulation(
    9988,
    TEST_SIMULATION_CONTENT
  );
  simulation.placeBuilding(
    "building.extractor",
    FIRST_SOURCE,
    0
  );
  simulation.placeBuilding(
    "building.extractor",
    SECOND_SOURCE,
    0
  );
  const save = simulation.toSave();
  return {
    ...save,
    nextItemId: Number.MAX_SAFE_INTEGER - 1,
    buildings: save.buildings.map((building) =>
      building.kind === "extractor"
        ? {
            ...building,
            sourceStates: building.sourceStates.map(
              (source) => ({
                ...source,
                cycleTicks: 23
              })
            )
          }
        : building
    )
  };
}
