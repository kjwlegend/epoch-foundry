import type { SimulationContent } from "../../src";

export const TEST_RAW_ITEM_ID = "item.raw-material";
export const TEST_PROCESSED_ITEM_ID = "item.processed-material";

export const TEST_SIMULATION_CONTENT: SimulationContent = {
  contentVersion: "test.simulation.1.0.0",
  rulesetVersion: "test.simulation.1.0.0",
  itemIds: [TEST_RAW_ITEM_ID, TEST_PROCESSED_ITEM_ID],
  resourceNodes: [
    {
      id: "resource-node.material-source",
      outputItemId: TEST_RAW_ITEM_ID,
      behavior: "source.continuous",
      extractionGroupId: "extraction-group.test-material",
      extractionProfiles: [
        {
          buildingId: "building.extractor",
          intervalTicks: 24,
          outputAmount: 1
        }
      ]
    }
  ],
  resourceDistribution: {
    version: 1,
    exclusionRadius: 3,
    densityModulo: 41,
    fixedPlacements: [
      {
        position: { x: -6, y: 0 },
        resourceNodeId: "resource-node.material-source"
      },
      {
        position: { x: 5, y: -4 },
        resourceNodeId: "resource-node.material-source"
      },
      {
        position: { x: -4, y: 6 },
        resourceNodeId: "resource-node.material-source"
      }
    ],
    generatedResourceNodeIds: [
      "resource-node.material-source"
    ]
  },
  buildings: [
    {
      id: "building.belt",
      runtimeKind: "belt",
      behavior: "transport.single-lane",
      placeable: true,
      footprint: [{ right: 0, back: 0 }],
      ports: [
        {
          id: "input.back",
          kind: "input",
          side: "back",
          offset: { right: 0, back: 1 }
        },
        {
          id: "output.front",
          kind: "output",
          side: "front",
          offset: { right: 0, back: -1 }
        }
      ],
      stats: {}
    },
    {
      id: "building.extractor",
      runtimeKind: "extractor",
      behavior: "extract.resource",
      placeable: true,
      footprint: [{ right: 0, back: 0 }],
      ports: [
        {
          id: "output.front",
          kind: "output",
          side: "front",
          offset: { right: 0, back: -1 }
        }
      ],
      extractionCoverage: {
        sourceCells: "anchor",
        minSources: 1,
        maxSources: 1,
        requireSameResourceNodeId: true,
        supportedGroupIds: ["extraction-group.test-material"]
      },
      stats: { outputQueueCapacity: 3 }
    },
    {
      id: "building.processor.test",
      runtimeKind: "tuner",
      behavior: "process.recipe",
      placeable: true,
      footprint: [{ right: 0, back: 0 }],
      ports: [
        {
          id: "input.back",
          kind: "input",
          side: "back",
          offset: { right: 0, back: 1 }
        },
        {
          id: "output.front",
          kind: "output",
          side: "front",
          offset: { right: 0, back: -1 }
        }
      ],
      stats: {}
    },
    {
      id: "building.hub",
      runtimeKind: "hub",
      behavior: "deliver.all",
      placeable: false,
      footprint: [{ right: 0, back: 0 }],
      ports: [
        {
          id: "input.all",
          kind: "input",
          side: "all",
          offset: { right: 0, back: 0 }
        }
      ],
      stats: {}
    }
  ],
  beltProgressPerTick: 145,
  recipes: [
    {
      id: "recipe.material-processing",
      processorBuildingIds: ["building.processor.test"],
      inputItemId: TEST_RAW_ITEM_ID,
      outputItemId: TEST_PROCESSED_ITEM_ID,
      durationTicks: 40
    }
  ],
  objectives: [
    {
      id: "objective.chapter-01.raw-delivery",
      kind: "delivery.total",
      itemId: TEST_RAW_ITEM_ID,
      amount: 3
    },
    {
      id: "objective.chapter-01.processed-delivery",
      kind: "delivery.total",
      itemId: TEST_PROCESSED_ITEM_ID,
      amount: 3
    },
    {
      id: "objective.chapter-01.sustained-throughput",
      kind: "delivery.sustained-rate",
      itemId: TEST_PROCESSED_ITEM_ID,
      perMinute: 45,
      durationTicks: 400,
      graceTicks: 20
    }
  ],
  unlocks: [
    {
      id: "unlock.processing-tier-01",
      afterObjectiveId: "objective.chapter-01.raw-delivery",
      grantedContentIds: ["building.processor.test"]
    }
  ],
  initiallyUnlockedContentIds: [
    "building.belt",
    "building.extractor",
    TEST_RAW_ITEM_ID,
    TEST_PROCESSED_ITEM_ID
  ],
  tutorialSteps: [
    {
      id: "tutorial.focus-resource",
      completion: {
        kind: "tutorial.fact",
        fact: {
          type: "building.selected",
          buildingId: "building.extractor"
        }
      }
    },
    {
      id: "tutorial.place-extractor",
      completion: {
        kind: "building.count",
        buildingId: "building.extractor",
        amount: 1
      }
    },
    {
      id: "tutorial.connect-hub",
      completion: {
        kind: "delivery.total",
        itemId: TEST_RAW_ITEM_ID,
        amount: 1
      }
    },
    {
      id: "tutorial.deliver-raw",
      completion: {
        kind: "delivery.total",
        itemId: TEST_RAW_ITEM_ID,
        amount: 2
      }
    },
    {
      id: "tutorial.independently-confirm-flow",
      completion: {
        kind: "delivery.total",
        itemId: TEST_RAW_ITEM_ID,
        amount: 3
      }
    },
    {
      id: "tutorial.unlock-converter",
      completion: {
        kind: "content.unlocked",
        contentId: "building.processor.test"
      }
    },
    {
      id: "tutorial.inspect-recipe",
      completion: {
        kind: "tutorial.fact",
        fact: {
          type: "recipe.inspected",
          recipeId: "recipe.material-processing"
        }
      }
    },
    {
      id: "tutorial.place-converter",
      completion: {
        kind: "building.count",
        buildingId: "building.processor.test",
        amount: 1
      }
    },
    {
      id: "tutorial.deliver-processed",
      completion: {
        kind: "delivery.total",
        itemId: TEST_PROCESSED_ITEM_ID,
        amount: 1
      }
    },
    {
      id: "tutorial.inspect-real-state",
      completion: {
        kind: "tutorial.fact",
        fact: {
          type: "building.inspected",
          buildingId: "building.processor.test"
        }
      }
    },
    {
      id: "tutorial.understand-capacity",
      completion: {
        kind: "delivery.total",
        itemId: TEST_PROCESSED_ITEM_ID,
        amount: 3
      }
    },
    {
      id: "tutorial.build-parallel-line",
      completion: {
        kind: "building.count",
        buildingId: "building.processor.test",
        amount: 2
      }
    },
    {
      id: "tutorial.sustain-throughput",
      completion: {
        kind: "objective.completed",
        objectiveId:
          "objective.chapter-01.sustained-throughput"
      }
    },
    {
      id: "tutorial.complete",
      completion: { kind: "none" }
    }
  ]
};
