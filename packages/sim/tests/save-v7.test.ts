import { describe, expect, it } from "vitest";
import {
  Simulation,
  CURRENT_SAVE_SCHEMA_VERSION,
  UnsupportedOlderSaveError,
  UnsupportedNewerSaveError,
  decodeSave,
  encodeSave,
  type SaveGame
} from "../src";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

describe("SaveGame V7", () => {
  it("exports one current schema authority and emits only V7", () => {
    expect(CURRENT_SAVE_SCHEMA_VERSION).toBe(7);
    expect(
      new Simulation(42, TEST_SIMULATION_CONTENT).toSave()
        .schemaVersion
    ).toBe(CURRENT_SAVE_SCHEMA_VERSION);
  });

  it("uses a fixed 20-second denominator for early per-item rates", () => {
    const base = new Simulation(
      123,
      TEST_SIMULATION_CONTENT
    ).toSave();
    const save: SaveGame = {
      ...base,
      tick: 100,
      delivered: 5,
      deliveredByItem: {
        [TEST_PROCESSED_ITEM_ID]: 0,
        [TEST_RAW_ITEM_ID]: 5
      },
      deliveryRecords: [20, 40, 60, 80, 100].map((tick) => ({
        tick,
        itemId: TEST_RAW_ITEM_ID
      }))
    };

    const snapshot = Simulation.fromSave(
      save,
      TEST_SIMULATION_CONTENT
    ).snapshot();
    expect(snapshot.deliveryRatePerMinuteByItem).toEqual({
      [TEST_RAW_ITEM_ID]: 15,
      [TEST_PROCESSED_ITEM_ID]: 0
    });
    expect(snapshot.deliveryRatePerMinute).toBe(15);
  });

  it.each([1, 2, 3, 4, 5, 6])(
    "rejects older schema %s without migration",
    (schemaVersion) => {
      expect(() =>
        decodeSave(
          JSON.stringify({ schemaVersion }),
          TEST_SIMULATION_CONTENT
        )
      ).toThrow(UnsupportedOlderSaveError);
    }
  );

  it("preserves structured tutorial facts in deterministic order", () => {
    const simulation = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    );
    simulation.recordTutorialAction({
      type: "recipe.inspected",
      recipeId: "recipe.material-processing"
    });
    simulation.recordTutorialAction({
      type: "building.inspected",
      buildingId: "building.processor.test"
    });
    simulation.recordTutorialAction({
      type: "building.selected",
      buildingId: "building.extractor"
    });

    expect(simulation.toSave().progression.tutorialFacts).toEqual([
      {
        type: "building.inspected",
        buildingId: "building.processor.test"
      },
      {
        type: "building.selected",
        buildingId: "building.extractor"
      },
      {
        type: "recipe.inspected",
        recipeId: "recipe.material-processing"
      }
    ]);
  });

  it("rejects unknown tutorial fact IDs without poisoning the current save", () => {
    const simulation = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    );
    const before = simulation.toSave();

    expect(
      simulation.recordTutorialAction({
        type: "building.selected",
        buildingId: "building.missing"
      })
    ).toBe(false);
    expect(
      simulation.recordTutorialAction({
        type: "recipe.inspected",
        recipeId: "recipe.missing"
      })
    ).toBe(false);
    expect(
      simulation.recordTutorialAction({
        type: "unknown",
        buildingId: "building.belt"
      } as unknown as Parameters<
        Simulation["recordTutorialAction"]
      >[0])
    ).toBe(false);
    expect(simulation.toSave()).toEqual(before);
    expect(simulation.drainEvents()).toEqual([]);
    expect(() =>
      Simulation.fromSave(
        simulation.toSave(),
        TEST_SIMULATION_CONTENT
      )
    ).not.toThrow();
  });

  it("round-trips diagnostics, records, and progression", () => {
    const simulation = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding("building.extractor", { x: -6, y: 0 }, 1);
    simulation.placeBuilding("building.belt", { x: -5, y: 0 }, 1);
    simulation.tickSteps(80);

    const serialized = encodeSave(simulation.toSave());
    const restored = Simulation.fromSave(
      decodeSave(serialized, TEST_SIMULATION_CONTENT),
      TEST_SIMULATION_CONTENT
    );
    expect(restored.toSave()).toEqual(simulation.toSave());
  });

  it("rejects unlocked content that is early, missing, unknown, or duplicated", () => {
    const base = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    ).toSave();
    const restoreWithUnlocked = (
      unlockedContentIds: readonly string[]
    ) =>
      Simulation.fromSave(
        {
          ...base,
          progression: {
            ...base.progression,
            unlockedContentIds
          }
        },
        TEST_SIMULATION_CONTENT
      );

    expect(() =>
      restoreWithUnlocked([
        ...base.progression.unlockedContentIds,
        "building.processor.test"
      ])
    ).toThrow(
      "Unexpected unlocked content building.processor.test"
    );
    expect(() =>
      restoreWithUnlocked(
        base.progression.unlockedContentIds.filter(
          (contentId) => contentId !== "building.belt"
        )
      )
    ).toThrow("Missing unlocked content building.belt");
    expect(() =>
      restoreWithUnlocked([
        ...base.progression.unlockedContentIds,
        "building.unknown"
      ])
    ).toThrow("Unexpected unlocked content building.unknown");
    expect(() =>
      restoreWithUnlocked([
        ...base.progression.unlockedContentIds,
        "building.belt"
      ])
    ).toThrow(
      "unlocked content duplicates building.belt"
    );
  });

  it("round-trips the exact unlock set after a real objective completion", () => {
    const simulation = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      1
    );
    for (let x = -5; x <= -1; x += 1) {
      simulation.placeBuilding(
        "building.belt",
        { x, y: 0 },
        1
      );
    }
    simulation.tickSteps(300);

    const before = simulation.toSave();
    expect(before.progression.completedObjectiveIds).toContain(
      "objective.chapter-01.raw-delivery"
    );
    expect(before.progression.unlockedContentIds).toContain(
      "building.processor.test"
    );

    const decoded = decodeSave(
      encodeSave(before),
      TEST_SIMULATION_CONTENT
    );
    const restored = Simulation.fromSave(
      decoded,
      TEST_SIMULATION_CONTENT
    );
    expect(restored.toSave()).toEqual(before);
  });

  it("directly encodes the same canonical bytes as an isolated save", () => {
    const simulation = new Simulation(
      4411,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding("building.belt", { x: -2, y: 0 }, 1);
    simulation.placeBuilding("building.belt", { x: -1, y: 0 }, 1);
    simulation.tickSteps(7);

    expect(simulation.serializeSave()).toBe(
      encodeSave(simulation.toSave())
    );

    const restored = Simulation.fromSave(
      decodeSave(
        simulation.serializeSave(),
        TEST_SIMULATION_CONTENT
      ),
      TEST_SIMULATION_CONTENT
    );
    expect(restored.serializeSave()).toBe(
      encodeSave(restored.toSave())
    );
  });

  it("rejects an unknown future schema with a dedicated error", () => {
    expect(() =>
      decodeSave(
        '{"schemaVersion":8}',
        TEST_SIMULATION_CONTENT
      )
    ).toThrow(UnsupportedNewerSaveError);
  });
});
