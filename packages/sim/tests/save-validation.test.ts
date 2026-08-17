import { describe, expect, it } from "vitest";
import {
  decodeSave,
  Simulation,
  type SaveGame
} from "../src";
import {
  TEST_RAW_ITEM_ID,
  TEST_PROCESSED_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

describe("save validation compatibility", () => {
  it("rejects delivery totals which disagree with per-item counts", () => {
    const save = emptySave();

    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          delivered: 1
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Delivered count does not match deliveredByItem");
  });

  it("rejects duplicate and hub building positions", () => {
    const belt = {
      buildingId: "building.belt" as const,
      kind: "belt" as const,
      position: { x: -1, y: 0 },
      direction: 1 as const,
      item: null
    };

    expect(() =>
      Simulation.fromSave(
        {
          ...emptySave(),
          buildings: [belt, { ...belt }]
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Invalid duplicate or hub building at -1,0");

    expect(() =>
      Simulation.fromSave(
        {
          ...emptySave(),
          buildings: [
            { ...belt, position: { x: 0, y: 0 } }
          ]
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Invalid duplicate or hub building at 0,0");
  });

  it("rejects invalid item progress after cloning save state", () => {
    expect(() =>
      Simulation.fromSave(
        {
          ...emptySave(),
          nextItemId: 2,
          buildings: [
            {
              buildingId: "building.belt",
              kind: "belt",
              position: { x: -1, y: 0 },
              direction: 1,
              item: {
                id: 1,
                itemId: TEST_RAW_ITEM_ID,
                progress: 1_001
              }
            }
          ]
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Invalid item progress");
  });

  it.each([-1, 0x1_0000_0000, 1.5, Number.NaN])(
    "rejects invalid uint32 seed %s",
    (seed) => {
      expect(() =>
        Simulation.fromSave(
          { ...emptySave(), seed },
          TEST_SIMULATION_CONTENT
        )
      ).toThrow("Invalid seed");
    }
  );

  it.each([
    ["buildings", null, "Invalid buildings"],
    ["buildingRuntime", {}, "Invalid buildingRuntime"],
    ["deliveryRecords", "invalid", "Invalid deliveryRecords"],
    ["progression", [], "Invalid progression"]
  ] as const)(
    "rejects malformed external %s",
    (field, value, message) => {
      const malformed = {
        ...emptySave(),
        [field]: value
      };
      expect(() =>
        decodeSave(
          JSON.stringify(malformed),
          TEST_SIMULATION_CONTENT
        )
      ).toThrow(message);
    }
  );

  it("rejects malformed building and tutorial fact records", () => {
    expect(() =>
      decodeSave(
        JSON.stringify({
          ...emptySave(),
          buildings: [null]
        }),
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Invalid saved building");

    expect(() =>
      decodeSave(
        JSON.stringify({
          ...emptySave(),
          progression: {
            ...emptySave().progression,
            tutorialFacts: ["building.inspected"]
          }
        }),
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Invalid tutorial action");
  });

  it("rejects duplicate in-transit IDs and a non-advancing nextItemId", () => {
    const save = emptySave();
    const belt = (
      x: number,
      id: number
    ): SaveGame["buildings"][number] => ({
      buildingId: "building.belt",
      kind: "belt",
      position: { x, y: 1 },
      direction: 1,
      item: {
        id,
        itemId: TEST_RAW_ITEM_ID,
        progress: 400
      }
    });
    const runtime = (x: number) => ({
      position: { x, y: 1 },
      blockedTicks: 0,
      operatingState: "moving" as const,
      stateSinceTick: 0,
      lastRejection: null,
      outputTicks: []
    });

    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          nextItemId: 2,
          buildings: [belt(1, 1), belt(2, 1)],
          buildingRuntime: [runtime(1), runtime(2)]
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Duplicate in-transit item id 1");
    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          nextItemId: 1,
          buildings: [belt(1, 1)],
          buildingRuntime: [runtime(1)]
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow(
      "nextItemId 1 must exceed in-transit item id 1"
    );
  });

  it("rejects unsafe integers and non-exact sustained objective state", () => {
    const save = emptySave();
    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          tick: Number.MAX_SAFE_INTEGER + 1
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow("Invalid tick");

    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          progression: {
            ...save.progression,
            sustainedObjectives: []
          }
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow(
      "Missing sustained objective objective.chapter-01.sustained-throughput"
    );

    expect(() =>
      Simulation.fromSave(
        {
          ...save,
          progression: {
            ...save.progression,
            sustainedObjectives: [
              ...save.progression.sustainedObjectives,
              ...save.progression.sustainedObjectives
            ]
          }
        },
        TEST_SIMULATION_CONTENT
      )
    ).toThrow(
      "Duplicate sustained objective objective.chapter-01.sustained-throughput"
    );
  });

  it("validates saved extractors against their exact resource profile", () => {
    const simulation = new Simulation(
      123,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding(
      "building.extractor",
      { x: -6, y: 0 },
      1
    );
    simulation.tickSteps(24);
    const save = simulation.toSave();
    const extractor = save.buildings[0];
    if (!extractor || extractor.kind !== "extractor") {
      throw new Error("Expected extractor fixture");
    }

    const decodeBuildings = (buildings: readonly unknown[]) =>
      decodeSave(
        JSON.stringify({ ...save, buildings }),
        TEST_SIMULATION_CONTENT
      );
    expect(() =>
      decodeBuildings([{ ...extractor, cooldownTicks: 0 }])
    ).toThrow("contains unexpected field cooldownTicks");
    expect(() =>
      decodeBuildings([{ ...extractor, item: null }])
    ).toThrow("contains unexpected field item");
    expect(() =>
      decodeBuildings([
        {
          ...extractor,
          sourceStates: [
            {
              position: { x: -5, y: 0 },
              cycleTicks: 0
            }
          ]
        }
      ])
    ).toThrow("must exactly match stable resolved coverage");
    expect(() =>
      decodeBuildings([
        {
          ...extractor,
          sourceStates: extractor.sourceStates.map((source) => ({
            ...source,
            cycleTicks: 24
          }))
        }
      ])
    ).toThrow("Invalid extractor cycle");
    expect(() =>
      decodeBuildings([
        {
          ...extractor,
          outputQueue: extractor.outputQueue.map((item) => ({
            ...item,
            itemId: TEST_PROCESSED_ITEM_ID
          }))
        }
      ])
    ).toThrow("does not match a bound resource output");
  });

  it("validates processor saves against the exact recipe state machine", () => {
    const content = {
      ...TEST_SIMULATION_CONTENT,
      contentVersion: "test.processor-save.1",
      itemIds: [
        ...TEST_SIMULATION_CONTENT.itemIds,
        "item.other-material" as const
      ],
      unlocks: [],
      initiallyUnlockedContentIds: [
        ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
        "building.processor.test"
      ]
    };
    const base = new Simulation(123, content).toSave();
    const runtime = {
      position: { x: -1, y: 0 },
      blockedTicks: 0,
      operatingState: "processing" as const,
      stateSinceTick: 0,
      lastRejection: null,
      outputTicks: []
    };
    type SavedTuner = Extract<
      SaveGame["buildings"][number],
      { kind: "tuner" }
    >;
    const tuner = (
      item: SavedTuner["item"],
      processingTicks: number
    ): SavedTuner => ({
      buildingId: "building.processor.test",
      kind: "tuner",
      position: { x: -1, y: 0 },
      direction: 1,
      item,
      processingTicks
    });
    const restore = (
      building: SaveGame["buildings"][number],
      nextItemId = 2
    ) =>
      Simulation.fromSave(
        {
          ...base,
          nextItemId,
          buildings: [building],
          buildingRuntime: [runtime]
        },
        content
      );

    for (const valid of [
      tuner(null, 0),
      tuner(null, 40),
      tuner(
        {
          id: 1,
          itemId: TEST_RAW_ITEM_ID,
          progress: 125
        },
        5
      ),
      tuner(
        {
          id: 1,
          itemId: TEST_PROCESSED_ITEM_ID,
          progress: 1_000
        },
        40
      )
    ]) {
      expect(restore(valid).toSave().buildings).toEqual([
        valid
      ]);
    }

    expect(() =>
      restore(
        tuner(
          {
            id: 1,
            itemId: "item.other-material",
            progress: 975
          },
          39
        )
      )
    ).toThrow(
      "Processor building.processor.test cannot contain item.other-material"
    );
    expect(() =>
      restore(
        tuner(
          {
            id: 1,
            itemId: TEST_RAW_ITEM_ID,
            progress: 124
          },
          5
        )
      )
    ).toThrow(
      "Invalid processor input state for building.processor.test"
    );
  });
});

function emptySave(): SaveGame {
  return new Simulation(
    123,
    TEST_SIMULATION_CONTENT
  ).toSave();
}
