import { describe, expect, it } from "vitest";
import {
  ITEM_PROGRESS_MAX,
  Simulation,
  UnsupportedOlderSaveError,
  decodeSave,
  encodeSave,
  type SaveGame,
  type SimulationContent
} from "../src";
import {
  IRON_ID,
  SURFACE_ID,
  createExtractionCoverageTestContent,
  resourcePlacement
} from "./fixtures/test-extraction-coverage-content";
import {
  TEST_PROCESSED_ITEM_ID,
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";

const ANCHOR = { x: 10, y: 20 };

describe("SaveGame V7 extractor persistence", () => {
  it.each([
    {
      ticks: 7,
      queueLength: 0,
      cycles: [7, 7],
      operatingState: "collecting",
      withReceiver: false
    },
    {
      ticks: 20,
      queueLength: 2,
      cycles: [0, 0],
      operatingState: "disconnected-output",
      withReceiver: false
    },
    {
      ticks: 40,
      queueLength: 3,
      cycles: [0, 19],
      operatingState: "disconnected-output",
      withReceiver: false
    },
    {
      ticks: 80,
      queueLength: 3,
      cycles: [0, 0],
      operatingState: "blocked-output",
      withReceiver: true
    }
  ])(
    "round trips dual-source queue state after $ticks ticks",
    ({
      ticks,
      queueLength,
      cycles,
      operatingState,
      withReceiver
    }) => {
      const { simulation, content } = dualSurfaceSimulation(
        ticks,
        withReceiver
      );
      const before = simulation.toSave();
      const extractor = requireExtractor(before);
      const runtime = before.buildingRuntime.find(
        (candidate) =>
          candidate.position.x === ANCHOR.x &&
          candidate.position.y === ANCHOR.y
      );

      expect(extractor.outputQueue).toHaveLength(queueLength);
      expect(
        extractor.sourceStates.map((source) => source.cycleTicks)
      ).toEqual(cycles);
      expect(runtime?.operatingState).toBe(operatingState);
      if (ticks === 20) {
        expect(runtime?.outputTicks).toEqual([20, 20]);
      }

      const encoded = encodeSave(before);
      const decoded = decodeSave(encoded, content);
      expect(encodeSave(decoded)).toBe(encoded);
      expect(
        Simulation.fromSave(decoded, content).toSave()
      ).toEqual(before);
    }
  );

  it("preserves independent source progress and canonical source order", () => {
    const { simulation, content } = dualSurfaceSimulation(20);
    const save = simulation.toSave();
    const crafted: SaveGame = {
      ...save,
      buildings: save.buildings.map((building) =>
        building.kind === "extractor"
          ? {
              ...building,
              sourceStates: building.sourceStates.map(
                (source, index) => ({
                  ...source,
                  cycleTicks: index === 0 ? 3 : 7
                })
              )
            }
          : building
      )
    };

    const encoded = encodeSave(crafted);
    const decoded = decodeSave(encoded, content);
    expect(encodeSave(decoded)).toBe(encoded);
    expect(
      requireExtractor(decoded).sourceStates.map((source) => ({
        position: source.position,
        cycleTicks: source.cycleTicks
      }))
    ).toEqual([
      { position: { x: 10, y: 20 }, cycleTicks: 3 },
      { position: { x: 10, y: 21 }, cycleTicks: 7 }
    ]);
  });

  it("rejects malformed source arrays, cycles, and queues", () => {
    const { simulation, content } = dualSurfaceSimulation(40);
    const save = simulation.toSave();
    const extractor = requireExtractor(save);
    const decodeExtractor = (
      replacement: unknown,
      saveOverrides: Record<string, unknown> = {}
    ) =>
      decodeSave(
        JSON.stringify({
          ...save,
          ...saveOverrides,
          buildings: [replacement]
        }),
        content
      );

    expect(() =>
      decodeExtractor({ ...extractor, sourceStates: [] })
    ).toThrow("do not match resolved coverage");
    expect(() =>
      decodeExtractor({
        ...extractor,
        sourceStates: [...extractor.sourceStates].reverse()
      })
    ).toThrow("must exactly match stable resolved coverage");
    expect(() =>
      decodeExtractor({
        ...extractor,
        sourceStates: extractor.sourceStates.map(
          (source, index) => ({
            ...source,
            cycleTicks: index === 0 ? -1 : source.cycleTicks
          })
        )
      })
    ).toThrow("Invalid save.buildings[10,20].sourceStates[0].cycleTicks");
    expect(() =>
      decodeExtractor({
        ...extractor,
        sourceStates: extractor.sourceStates.map(
          (source, index) => ({
            ...source,
            cycleTicks: index === 0 ? 20 : source.cycleTicks
          })
        )
      })
    ).toThrow("Invalid extractor cycle");

    const nextQueueItem = {
      id: save.nextItemId,
      itemId: TEST_RAW_ITEM_ID,
      progress: ITEM_PROGRESS_MAX
    };
    expect(() =>
      decodeExtractor(
        {
          ...extractor,
          outputQueue: [
            ...extractor.outputQueue,
            nextQueueItem
          ]
        },
        { nextItemId: save.nextItemId + 1 }
      )
    ).toThrow("outputQueue exceeds capacity");
    expect(() =>
      decodeExtractor({
        ...extractor,
        outputQueue: extractor.outputQueue.map((item, index) => ({
          ...item,
          progress:
            index === 0
              ? ITEM_PROGRESS_MAX - 1
              : item.progress
        }))
      })
    ).toThrow("must be complete");
    expect(() =>
      decodeExtractor({
        ...extractor,
        outputQueue: extractor.outputQueue.map((item, index) => ({
          ...item,
          itemId:
            index === 0
              ? TEST_PROCESSED_ITEM_ID
              : item.itemId
        }))
      })
    ).toThrow("does not match a bound resource output");
    expect(() =>
      decodeExtractor({
        ...extractor,
        outputQueue: [
          extractor.outputQueue[1],
          extractor.outputQueue[0],
          ...extractor.outputQueue.slice(2)
        ]
      })
    ).toThrow("must preserve increasing FIFO item IDs");
  });

  it("checks queue IDs against every other building and nextItemId", () => {
    const { simulation, content } = dualSurfaceSimulation(20);
    const save = simulation.toSave();
    const extractor = requireExtractor(save);
    const queueHead = extractor.outputQueue[0];
    if (!queueHead) throw new Error("Missing queue fixture");
    const belt = {
      buildingId: "building.belt" as const,
      kind: "belt" as const,
      position: { x: 12, y: 20 },
      direction: 1 as const,
      item: { ...queueHead, progress: 400 }
    };
    const beltRuntime = {
      position: { ...belt.position },
      blockedTicks: 0,
      operatingState: "moving" as const,
      stateSinceTick: save.tick,
      lastRejection: null,
      outputTicks: []
    };

    expect(() =>
      decodeSave(
        JSON.stringify({
          ...save,
          buildings: [...save.buildings, belt],
          buildingRuntime: [
            ...save.buildingRuntime,
            beltRuntime
          ]
        }),
        content
      )
    ).toThrow(`Duplicate in-transit item id ${queueHead.id}`);
    expect(() =>
      decodeSave(
        JSON.stringify({
          ...save,
          nextItemId:
            extractor.outputQueue[
              extractor.outputQueue.length - 1
            ]?.id
        }),
        content
      )
    ).toThrow("must exceed in-transit item id");
  });

  it("canonicalizes building/runtime order before the next encode", () => {
    const simulation = new Simulation(
      42,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding(
      "building.belt",
      { x: -2, y: 0 },
      1
    );
    simulation.placeBuilding(
      "building.belt",
      { x: -1, y: 0 },
      1
    );
    const canonical = simulation.serializeSave();
    const save = simulation.toSave();
    const nonCanonical = JSON.stringify({
      ...save,
      buildings: [...save.buildings].reverse(),
      buildingRuntime: [...save.buildingRuntime].reverse()
    });

    expect(
      encodeSave(
        decodeSave(nonCanonical, TEST_SIMULATION_CONTENT)
      )
    ).toBe(canonical);
  });

  it("continues 2,000 ticks identically after a V7 restore", () => {
    const simulation = connectedSimulation();
    simulation.tickSteps(137);
    const restored = Simulation.fromSave(
      decodeSave(
        simulation.serializeSave(),
        TEST_SIMULATION_CONTENT
      ),
      TEST_SIMULATION_CONTENT
    );

    simulation.tickSteps(2_000);
    restored.tickSteps(2_000);
    expect(restored.serializeSave()).toBe(
      simulation.serializeSave()
    );
  });

  it("classifies a literal V5 extractor payload before field validation", () => {
    const v5Payload = JSON.stringify({
      schemaVersion: 5,
      contentVersion: TEST_SIMULATION_CONTENT.contentVersion,
      rulesetVersion: TEST_SIMULATION_CONTENT.rulesetVersion,
      buildings: [
        {
          buildingId: "building.extractor",
          kind: "extractor",
          position: { x: -6, y: 0 },
          direction: 1,
          item: null,
          cooldownTicks: -2
        }
      ]
    });
    expect(() =>
      decodeSave(v5Payload, TEST_SIMULATION_CONTENT)
    ).toThrow(UnsupportedOlderSaveError);
  });
});

function dualSurfaceSimulation(
  ticks: number,
  withReceiver = false
): {
  readonly simulation: Simulation;
  readonly content: SimulationContent;
} {
  const content = createExtractionCoverageTestContent([
    resourcePlacement({ x: 10, y: 20 }, IRON_ID),
    resourcePlacement({ x: 10, y: 21 }, IRON_ID)
  ]);
  const simulation = new Simulation(42, content);
  const placed = simulation.placeBuilding(
    SURFACE_ID,
    ANCHOR,
    0
  );
  if (!placed.ok) {
    throw new Error(`Failed dual-source fixture: ${placed.reason}`);
  }
  if (withReceiver) {
    const receiver = simulation.placeBuilding(
      "building.belt",
      { x: 10, y: 19 },
      0
    );
    if (!receiver.ok) {
      throw new Error(
        `Failed blocking receiver fixture: ${receiver.reason}`
      );
    }
  }
  simulation.tickSteps(ticks);
  return { simulation, content };
}

function requireExtractor(
  save: SaveGame
): Extract<
  SaveGame["buildings"][number],
  { kind: "extractor" }
> {
  const extractor = save.buildings.find(
    (building) => building.kind === "extractor"
  );
  if (!extractor || extractor.kind !== "extractor") {
    throw new Error("Missing extractor fixture");
  }
  return extractor;
}

function connectedSimulation(): Simulation {
  const simulation = new Simulation(
    123,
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
  return simulation;
}
