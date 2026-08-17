import { describe, expect, it } from "vitest";
import {
  Simulation,
  TUNER_PROCESSING_TICKS,
  type Direction,
  type SaveGame
} from "../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";
import { outputItemAt } from "./fixtures/building-output-fixtures";

const EAST: Direction = 1;

describe("Simulation", () => {
  it("moves extracted materials through a belt line into the hub", () => {
    const simulation = new Simulation(
      1234,
      TEST_SIMULATION_CONTENT
    );
    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: -6, y: 0 },
        EAST
      )
    ).toMatchObject({ ok: true });
    for (let x = -5; x <= -1; x += 1) {
      expect(
        simulation.placeBuilding(
          "building.belt",
          { x, y: 0 },
          EAST
        )
      ).toMatchObject({ ok: true });
    }

    simulation.tickSteps(20 * 15);

    expect(simulation.delivered).toBeGreaterThanOrEqual(6);
    expect(simulation.snapshot().deliveredByItem).toEqual({
      [TEST_PROCESSED_ITEM_ID]: 0,
      [TEST_RAW_ITEM_ID]: simulation.delivered
    });
    expect(simulation.snapshot().deliveryRatePerMinute).toBeGreaterThan(0);
  });

  it("processes raw materials received from behind and outputs them onto a belt", () => {
    const simulation = createTunedLine();

    simulation.tickSteps(71);

    expect(outputItemAt(simulation, { x: -3, y: 0 })).toMatchObject({
      itemId: TEST_PROCESSED_ITEM_ID,
      progress: 0
    });

    simulation.tickSteps(100);
    const snapshot = simulation.snapshot();
    expect(
      snapshot.deliveredByItem[TEST_PROCESSED_ITEM_ID]
    ).toBeGreaterThan(0);
    expect(snapshot.deliveredByItem[TEST_RAW_ITEM_ID]).toBe(0);
    expect(snapshot.delivered).toBe(
      (snapshot.deliveredByItem[TEST_RAW_ITEM_ID] ?? 0) +
        (snapshot.deliveredByItem[TEST_PROCESSED_ITEM_ID] ?? 0)
    );
  });

  it("finishes tuning after a fixed number of ticks and outputs directly to the hub", () => {
    const simulation = Simulation.fromSave(
      saveWithProcessingTuner(),
      TEST_SIMULATION_CONTENT
    );

    simulation.tickSteps(TUNER_PROCESSING_TICKS - 1);
    expect(simulation.delivered).toBe(0);
    expect(outputItemAt(simulation, { x: -1, y: 0 })?.itemId).toBe(
      TEST_RAW_ITEM_ID
    );

    simulation.tickSteps(1);
    expect(simulation.snapshot().deliveredByItem).toEqual({
      [TEST_PROCESSED_ITEM_ID]: 1,
      [TEST_RAW_ITEM_ID]: 0
    });
    expect(simulation.getBuilding({ x: -1, y: 0 })).toMatchObject({
      kind: "tuner",
      item: null,
      processingTicks: 0
    });
  });

  it("rejects raw material entering a processor from any side except its back", () => {
    const simulation = new Simulation(
      undefined,
      contentWithProcessorUnlocked()
    );
    simulation.placeBuilding("building.extractor", { x: -6, y: 0 }, EAST);
    simulation.placeBuilding("building.processor.test", { x: -5, y: 0 }, 0);

    simulation.tickSteps(100);

    expect(outputItemAt(simulation, { x: -5, y: 0 })).toBeNull();
    expect(outputItemAt(simulation, { x: -6, y: 0 })?.itemId).toBe(
      TEST_RAW_ITEM_ID
    );
    expect(simulation.delivered).toBe(0);
  });

  it("requires an extractor to be placed on a resource node without mutating during validation", () => {
    const simulation = new Simulation(
      undefined,
      TEST_SIMULATION_CONTENT
    );
    const before = simulation.toSave();

    expect(
      simulation.checkBuildingPlacement(
        "building.extractor",
        { x: -5, y: 0 }
      )
    ).toMatchObject({
      ok: false,
      reason: "extractor-needs-resource"
    });
    expect(simulation.toSave()).toEqual(before);
    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: -5, y: 0 },
        EAST
      )
    ).toMatchObject({
      ok: false,
      reason: "extractor-needs-resource"
    });
  });

  it("replays the same commands deterministically", () => {
    const first = createTunedLine();
    const second = createTunedLine();

    first.tickSteps(777);
    second.tickSteps(777);

    expect(first.toSave()).toEqual(second.toSave());
  });

  it("round-trips an in-progress save", () => {
    const content = contentWithProcessorUnlocked();
    const original = createTunedLine(content);
    original.tickSteps(45);

    const restored = Simulation.fromSave(
      original.toSave(),
      content
    );
    original.tickSteps(250);
    restored.tickSteps(250);

    expect(restored.toSave()).toEqual(original.toSave());
  });

  it("round-trips the fractional tick accumulator used by advance", () => {
    const content = contentWithProcessorUnlocked();
    const original = createTunedLine(content);
    original.advance(0.049);

    expect(original.tick).toBe(0);
    expect(original.fractionalTick).toBeCloseTo(0.98, 8);

    const restored = Simulation.fromSave(
      original.toSave(),
      content
    );
    expect(restored.fractionalTick).toBeCloseTo(0.98, 8);
    original.advance(0.001);
    restored.advance(0.001);

    expect(original.tick).toBe(1);
    expect(original.fractionalTick).toBeCloseTo(0, 8);
    expect(restored.toSave()).toEqual(original.toSave());
  });

  it("rejects advance and tick overflow without poisoning save state", () => {
    const simulation = new Simulation(
      123,
      TEST_SIMULATION_CONTENT
    );
    const before = simulation.toSave();

    expect(() =>
      simulation.advance(Number.MAX_VALUE)
    ).toThrow("Simulation advance exceeds the finite tick range");
    expect(() =>
      simulation.tickSteps(Number.MAX_SAFE_INTEGER)
    ).toThrow("Tick count exceeds the 1000000 step batch limit");
    expect(simulation.toSave()).toEqual(before);
    expect(() =>
      Simulation.fromSave(
        simulation.toSave(),
        TEST_SIMULATION_CONTENT
      )
    ).not.toThrow();

    const atLimit = Simulation.fromSave(
      {
        ...before,
        tick: Number.MAX_SAFE_INTEGER
      },
      TEST_SIMULATION_CONTENT
    );
    const atLimitBefore = atLimit.toSave();
    expect(() => atLimit.tickSteps(1)).toThrow(
      "Tick count exceeds the safe simulation range"
    );
    expect(atLimit.toSave()).toEqual(atLimitBefore);
  });

});

function createTunedLine(
  content = contentWithProcessorUnlocked()
): Simulation {
  const simulation = new Simulation(
    9988,
    content
  );
  simulation.placeBuilding("building.extractor", { x: -6, y: 0 }, EAST);
  simulation.placeBuilding("building.belt", { x: -5, y: 0 }, EAST);
  simulation.placeBuilding("building.processor.test", { x: -4, y: 0 }, EAST);
  for (let x = -3; x <= -1; x += 1) simulation.placeBuilding("building.belt", { x, y: 0 }, EAST);
  return simulation;
}

function contentWithProcessorUnlocked() {
  return {
    ...TEST_SIMULATION_CONTENT,
    unlocks: [],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      "building.processor.test"
    ]
  };
}

function saveWithProcessingTuner(): SaveGame {
  const base = new Simulation(
    123,
    TEST_SIMULATION_CONTENT
  ).toSave();
  return {
    ...base,
    nextItemId: 2,
    buildings: [
      {
        buildingId: "building.processor.test",
        kind: "tuner",
        position: { x: -1, y: 0 },
        direction: EAST,
        item: {
          id: 1,
          itemId: TEST_RAW_ITEM_ID,
          progress: 0
        },
        processingTicks: 0
      }
    ],
    buildingRuntime: [
      {
        position: { x: -1, y: 0 },
        blockedTicks: 0,
        operatingState: "processing",
        stateSinceTick: 0,
        lastRejection: null,
        outputTicks: []
      }
    ]
  };
}
