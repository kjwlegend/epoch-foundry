import { describe, expect, it } from "vitest";
import {
  compileSimulationContent,
  findResourceExtractionProfile,
  findSimBuildingDefinition,
  findSimResourceNodeDefinition,
  Simulation,
  type Direction,
  type SaveGame,
  type SimulationContent
} from "../src";
import {
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./fixtures/test-simulation-content";
import { outputItemAt } from "./fixtures/building-output-fixtures";

const SECOND_EXTRACTOR_ID = "building.extractor.test-fast";

describe("stable building definition IDs", () => {
  it("rejects unknown, non-placeable, and locked IDs without partial mutation", () => {
    const simulation = new Simulation(
      9988,
      contentWithSecondExtractor(false)
    );
    const before = simulation.toSave();

    expect(
      simulation.checkBuildingPlacement(
        "building.extractor",
        { x: -6.5, y: 0 }
      )
    ).toEqual({ ok: false, reason: "invalid-position" });
    expect(
      simulation.placeBuilding(
        "building.belt",
        { x: Number.MAX_SAFE_INTEGER + 1, y: 0 },
        1
      )
    ).toEqual({ ok: false, reason: "invalid-position" });
    expect(
      simulation.placeBuilding(
        "building.unknown",
        { x: -6.5, y: 0 },
        4 as Direction
      )
    ).toEqual({ ok: false, reason: "invalid-position" });
    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: -6, y: 0 },
        4 as Direction
      )
    ).toEqual({ ok: false, reason: "invalid-direction" });
    expect(
      simulation.checkBuildingPlacement(
        "building.unknown",
        { x: -6, y: 0 }
      )
    ).toEqual({ ok: false, reason: "unknown-building" });
    expect(
      simulation.placeBuilding(
        "building.hub",
        { x: 4, y: 4 },
        1
      )
    ).toEqual({ ok: false, reason: "not-placeable" });
    expect(
      simulation.placeBuilding(
        SECOND_EXTRACTOR_ID,
        { x: -6, y: 0 },
        1
      )
    ).toEqual({ ok: false, reason: "locked" });
    expect(simulation.toSave()).toEqual(before);
    expect(simulation.drainEvents()).toEqual([]);
  });

  it("keeps two extractor IDs distinct while sharing runtime behavior and profiles", () => {
    const simulation = new Simulation(
      9988,
      contentWithSecondExtractor(true)
    );

    expect(
      simulation.placeBuilding(
        "building.extractor",
        { x: -6, y: 0 },
        1
      )
    ).toEqual({
      ok: true,
      buildingId: "building.extractor",
      runtimeKind: "extractor"
    });
    expect(
      simulation.placeBuilding(
        SECOND_EXTRACTOR_ID,
        { x: 5, y: -4 },
        1
      )
    ).toEqual({
      ok: true,
      buildingId: SECOND_EXTRACTOR_ID,
      runtimeKind: "extractor"
    });

    simulation.tickSteps(1);

    expect(simulation.getBuilding({ x: -6, y: 0 })).toMatchObject({
      buildingId: "building.extractor",
      kind: "extractor",
      sourceStates: [
        {
          position: { x: -6, y: 0 },
          cycleTicks: 1
        }
      ],
      outputQueue: []
    });
    expect(simulation.getBuilding({ x: 5, y: -4 })).toMatchObject({
      buildingId: SECOND_EXTRACTOR_ID,
      kind: "extractor",
      sourceStates: [
        {
          position: { x: 5, y: -4 },
          cycleTicks: 0
        }
      ],
      outputQueue: [
        { itemId: TEST_RAW_ITEM_ID },
        { itemId: TEST_RAW_ITEM_ID }
      ]
    });
    expect(simulation.snapshot().buildingCounts).toMatchObject({
      "building.extractor": 1,
      [SECOND_EXTRACTOR_ID]: 1
    });

    expect(simulation.setDirection({ x: 5, y: -4 }, 2)).toBe(true);
    expect(simulation.removeBuilding({ x: 5, y: -4 })).toBe(true);
    expect(
      simulation
        .drainEvents()
        .flatMap(({ event }) =>
          event.type === "building.placed" ||
          event.type === "building.rotated" ||
          event.type === "building.removed"
            ? [event.buildingId]
            : []
        )
    ).toEqual([
      "building.extractor",
      SECOND_EXTRACTOR_ID,
      SECOND_EXTRACTOR_ID,
      SECOND_EXTRACTOR_ID
    ]);
  });

  it("validates duplicate IDs, runtime behavior, and placeable consistency", () => {
    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          buildings: [
            ...TEST_SIMULATION_CONTENT.buildings,
            TEST_SIMULATION_CONTENT.buildings[0]!
          ]
        })
    ).toThrow("simulation.buildings duplicates building.belt");

    expect(
      () =>
        new Simulation(
          9988,
          {
            ...TEST_SIMULATION_CONTENT,
            buildings: [
              {
                id: "building.invalid",
                runtimeKind: "remote-script",
                placeable: true
              }
            ]
          } as unknown as SimulationContent
        )
    ).toThrow("runtimeKind has unknown behavior remote-script");

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          buildings: TEST_SIMULATION_CONTENT.buildings.map(
            (building) =>
              building.id === "building.hub"
                ? { ...building, placeable: true }
                : building
          )
        })
    ).toThrow(
      "placeable is inconsistent with runtimeKind hub"
    );
  });

  it("compiles exact IDs once even when definitions share a runtime kind", () => {
    const content = contentWithSecondExtractor(false);
    const first = compileSimulationContent(content);
    const second = compileSimulationContent(content);

    expect(second).toBe(first);
    expect(
      findSimBuildingDefinition(first, "building.extractor")
    ).toMatchObject({
      id: "building.extractor",
      runtimeKind: "extractor"
    });
    expect(
      findSimBuildingDefinition(first, SECOND_EXTRACTOR_ID)
    ).toMatchObject({
      id: SECOND_EXTRACTOR_ID,
      runtimeKind: "extractor"
    });
    expect(
      findSimResourceNodeDefinition(
        first,
        "resource-node.material-source"
      )
    ).toBe(content.resourceNodes[0]);
    expect(
      findResourceExtractionProfile(
        first,
        "resource-node.material-source",
        SECOND_EXTRACTOR_ID
      )
    ).toBe(
      content.resourceNodes[0]?.extractionProfiles[1]
    );
  });

  it("rejects invalid rotation commands without state or event mutation", () => {
    const simulation = new Simulation(
      9988,
      TEST_SIMULATION_CONTENT
    );
    simulation.placeBuilding(
      "building.belt",
      { x: 4, y: 4 },
      1
    );
    simulation.drainEvents();
    const before = simulation.toSave();

    expect(
      simulation.setDirection(
        { x: 4, y: 4 },
        99 as Direction
      )
    ).toBe(false);
    expect(
      simulation.setDirection(
        { x: 4.5, y: 4 },
        2
      )
    ).toBe(false);
    const unsafePosition = {
      x: Number.MAX_SAFE_INTEGER + 1,
      y: 4
    };
    expect(
      simulation.setDirection(unsafePosition, 2)
    ).toBe(false);
    expect(simulation.removeBuilding(unsafePosition)).toBe(false);
    expect(simulation.getBuilding(unsafePosition)).toBeNull();
    expect(simulation.getResourceNode(unsafePosition)).toBeNull();
    expect(simulation.buildingSnapshot(unsafePosition)).toBeNull();
    expect(simulation.toSave()).toEqual(before);
    expect(simulation.drainEvents()).toEqual([]);
    expect(() => simulation.tickSteps(1)).not.toThrow();
  });

  it("validates unique, placeable acquisition paths for every building", () => {
    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          initiallyUnlockedContentIds: [
            ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
            "building.belt"
          ]
        })
    ).toThrow(
      "simulation.initiallyUnlockedContentIds duplicates building.belt"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          initiallyUnlockedContentIds: [
            ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
            "building.hub"
          ]
        })
    ).toThrow("grants non-placeable building.hub");

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          initiallyUnlockedContentIds:
            TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds.filter(
              (contentId) => contentId !== "building.belt"
            )
        })
    ).toThrow(
      "building.belt has no initial or unlock acquisition path"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          initiallyUnlockedContentIds: [
            ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
            "building.processor.test"
          ]
        })
    ).toThrow(
      "building.processor.test has multiple acquisition paths"
    );
  });

  it("requires exactly one recipe for every placeable processor", () => {
    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          recipes: []
        })
    ).toThrow(
      "building.processor.test has no processor recipe"
    );
  });

  it("keeps two processor IDs bound to independent recipes through events, diagnostics, and V5", () => {
    const content = contentWithSecondProcessor();
    const base = new Simulation(9988, content).toSave();
    const save: SaveGame = {
      ...base,
      nextItemId: 3,
      buildings: [
        {
          buildingId: "building.processor.test",
          kind: "tuner",
          position: { x: -3, y: 2 },
          direction: 1,
          item: {
            id: 1,
            itemId: TEST_RAW_ITEM_ID,
            progress: 975
          },
          processingTicks: 39
        },
        {
          buildingId: "building.processor.reverse",
          kind: "tuner",
          position: { x: 3, y: 2 },
          direction: 1,
          item: {
            id: 2,
            itemId: "item.processed-material",
            progress: 950
          },
          processingTicks: 19
        }
      ],
      buildingRuntime: [
        processorRuntime(-3, 2),
        processorRuntime(3, 2)
      ]
    };
    const simulation = Simulation.fromSave(save, content);

    simulation.tickSteps(1);

    expect(
      simulation
        .drainEvents()
        .flatMap(({ event }) =>
          event.type === "recipe.completed"
            ? [
                {
                  buildingId: event.buildingId,
                  recipeId: event.recipeId
                }
              ]
            : []
        )
    ).toEqual([
      {
        buildingId: "building.processor.test",
        recipeId: "recipe.material-processing"
      },
      {
        buildingId: "building.processor.reverse",
        recipeId: "recipe.reverse-processing"
      }
    ]);
    expect(
      simulation.buildingSnapshot({ x: -3, y: 2 })?.diagnostic
        .recipeId
    ).toBe("recipe.material-processing");
    expect(
      simulation.buildingSnapshot({ x: 3, y: 2 })?.diagnostic
        .recipeId
    ).toBe("recipe.reverse-processing");
    expect(
      outputItemAt(simulation, { x: -3, y: 2 })?.itemId
    ).toBe("item.processed-material");
    expect(
      outputItemAt(simulation, { x: 3, y: 2 })?.itemId
    ).toBe(TEST_RAW_ITEM_ID);

    const restored = Simulation.fromSave(
      simulation.toSave(),
      content
    );
    simulation.tickSteps(3);
    restored.tickSteps(3);
    expect(restored.toSave()).toEqual(simulation.toSave());
  });

  it("requires every extractor to have a profile and rejects an incompatible resource node", () => {
    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          buildings: [
            ...TEST_SIMULATION_CONTENT.buildings,
            secondExtractorDefinition()
          ]
        })
    ).toThrow(
      `${SECOND_EXTRACTOR_ID}.extractionCoverage has no matching resourceNodes[*].extractionProfiles`
    );

    const simulation = new Simulation(
      9988,
      contentWithResourceSpecificExtractor()
    );
    const before = simulation.toSave();
    expect(
      simulation.placeBuilding(
        SECOND_EXTRACTOR_ID,
        { x: -6, y: 0 },
        1
      )
    ).toMatchObject({
      ok: false,
      reason: "extractor-wrong-resource"
    });
    expect(simulation.toSave()).toEqual(before);
    expect(() => simulation.tickSteps(1)).not.toThrow();
  });

  it("validates fatal numeric, objective, and unlock invariants", () => {
    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          beltProgressPerTick: 0
        })
    ).toThrow("simulation.beltProgressPerTick is invalid");

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          objectives: [
            ...TEST_SIMULATION_CONTENT.objectives,
            TEST_SIMULATION_CONTENT.objectives[0]!
          ]
        })
    ).toThrow(
      "simulation.objectives duplicates objective.chapter-01.raw-delivery"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          objectives: TEST_SIMULATION_CONTENT.objectives.map(
            (objective, index) =>
              index === 0 && objective.kind === "delivery.total"
                ? { ...objective, amount: 0 }
                : objective
          )
        })
    ).toThrow(
      "objective.chapter-01.raw-delivery.amount is invalid"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          objectives: TEST_SIMULATION_CONTENT.objectives.map(
            (objective) =>
              objective.kind === "delivery.sustained-rate"
                ? { ...objective, durationTicks: 0 }
                : objective
          )
        })
    ).toThrow(
      "objective.chapter-01.sustained-throughput.durationTicks is invalid"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          unlocks: [
            ...TEST_SIMULATION_CONTENT.unlocks,
            TEST_SIMULATION_CONTENT.unlocks[0]!
          ]
        })
    ).toThrow(
      "simulation.unlocks duplicates unlock.processing-tier-01"
    );

    expect(
      () =>
        new Simulation(9988, {
          ...TEST_SIMULATION_CONTENT,
          unlocks: TEST_SIMULATION_CONTENT.unlocks.map(
            (unlock) => ({
              ...unlock,
              afterObjectiveId: "objective.missing"
            })
          )
        })
    ).toThrow(
      "simulation.unlocks[0].afterObjectiveId references unknown objective objective.missing"
    );
  });
});

function contentWithSecondExtractor(
  unlocked: boolean
): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.building-id.1",
    buildings: [
      ...TEST_SIMULATION_CONTENT.buildings,
      secondExtractorDefinition()
    ],
    resourceNodes: TEST_SIMULATION_CONTENT.resourceNodes.map(
      (resourceNode) => ({
        ...resourceNode,
        extractionProfiles: [
          {
            buildingId: "building.extractor",
            intervalTicks: 3,
            outputAmount: 1
          },
          {
            buildingId: SECOND_EXTRACTOR_ID,
            intervalTicks: 1,
            outputAmount: 2
          }
        ]
      })
    ),
    unlocks: unlocked
      ? TEST_SIMULATION_CONTENT.unlocks
      : [
          ...TEST_SIMULATION_CONTENT.unlocks,
          {
            id: "unlock.test-fast-extractor",
            afterObjectiveId:
              "objective.chapter-01.raw-delivery",
            grantedContentIds: [SECOND_EXTRACTOR_ID]
          }
        ],
    initiallyUnlockedContentIds: unlocked
      ? [
          ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
          SECOND_EXTRACTOR_ID
        ]
      : TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds
  };
}

function contentWithResourceSpecificExtractor(): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.resource-specific-extractor.1",
    buildings: [
      ...TEST_SIMULATION_CONTENT.buildings,
      secondExtractorDefinition([
        "extraction-group.test-forest"
      ])
    ],
    resourceNodes: [
      ...TEST_SIMULATION_CONTENT.resourceNodes,
      {
        id: "resource-node.test-forest",
        outputItemId: TEST_RAW_ITEM_ID,
        behavior: "source.continuous",
        extractionGroupId: "extraction-group.test-forest",
        extractionProfiles: [
          {
            buildingId: SECOND_EXTRACTOR_ID,
            intervalTicks: 12,
            outputAmount: 1
          }
        ]
      }
    ],
    resourceDistribution: {
      ...TEST_SIMULATION_CONTENT.resourceDistribution,
      fixedPlacements: [
        ...TEST_SIMULATION_CONTENT.resourceDistribution
          .fixedPlacements,
        {
          position: { x: 7, y: 0 },
          resourceNodeId: "resource-node.test-forest"
        }
      ]
    },
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      SECOND_EXTRACTOR_ID
    ]
  };
}

function contentWithSecondProcessor(): SimulationContent {
  return {
    ...TEST_SIMULATION_CONTENT,
    contentVersion: "test.second-processor.1",
    buildings: [
      ...TEST_SIMULATION_CONTENT.buildings,
      secondProcessorDefinition()
    ],
    recipes: [
      ...TEST_SIMULATION_CONTENT.recipes,
      {
        id: "recipe.reverse-processing",
        processorBuildingIds: [
          "building.processor.reverse"
        ],
        inputItemId: "item.processed-material",
        outputItemId: TEST_RAW_ITEM_ID,
        durationTicks: 20
      }
    ],
    unlocks: [],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      "building.processor.test",
      "building.processor.reverse"
    ]
  };
}

function processorRuntime(x: number, y: number) {
  return {
    position: { x, y },
    blockedTicks: 0,
    operatingState: "processing" as const,
    stateSinceTick: 0,
    lastRejection: null,
    outputTicks: []
  };
}

function secondExtractorDefinition(
  supportedGroupIds: readonly `extraction-group.${string}`[] = [
    "extraction-group.test-material"
  ]
) {
  const extractor = TEST_SIMULATION_CONTENT.buildings.find(
    (building) => building.id === "building.extractor"
  );
  if (!extractor) throw new Error("Missing test extractor");
  if (!extractor.extractionCoverage) {
    throw new Error("Missing test extractor coverage");
  }
  return {
    ...extractor,
    id: SECOND_EXTRACTOR_ID,
    extractionCoverage: {
      ...extractor.extractionCoverage,
      supportedGroupIds
    }
  } as const;
}

function secondProcessorDefinition() {
  const processor = TEST_SIMULATION_CONTENT.buildings.find(
    (building) => building.id === "building.processor.test"
  );
  if (!processor) throw new Error("Missing test processor");
  return {
    ...processor,
    id: "building.processor.reverse"
  } as const;
}
