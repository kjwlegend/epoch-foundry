import type {
  CivilizationLogisticsBridgeDefinitionPort,
  SimulationContent,
  SimulationCivilizationBridgeOptions
} from "../../src";
import {
  createCivilizationLogisticsBridgeComposition
} from "../../src";
import {
  TEST_CIVILIZATION_DEFINITION
} from "./civilization-definition";
import { TEST_SIMULATION_CONTENT } from "./test-simulation-content";

export const BRIDGE_ITEM_ID = "item.wood-plank" as const;
export const BRIDGE_WOOD_ID = "item.wood" as const;
export const BRIDGE_OBJECTIVE_ID = "objective.research.wood" as const;

const BRIDGE_WOOD_SOURCE_ID = "resource-node.wood-source" as const;
const BRIDGE_CONVERTER_BUILDING_ID = "building.material-converter" as const;

export const BRIDGE_SIMULATION_CONTENT: SimulationContent = {
  ...TEST_SIMULATION_CONTENT,
  itemIds: [
    ...TEST_SIMULATION_CONTENT.itemIds,
    BRIDGE_WOOD_ID,
    BRIDGE_ITEM_ID
  ],
  resourceNodes: [
    ...TEST_SIMULATION_CONTENT.resourceNodes,
    {
      id: BRIDGE_WOOD_SOURCE_ID,
      outputItemId: BRIDGE_WOOD_ID,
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
  buildings: [
    ...TEST_SIMULATION_CONTENT.buildings,
    {
      id: BRIDGE_CONVERTER_BUILDING_ID,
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
    }
  ],
  resourceDistribution: {
    ...TEST_SIMULATION_CONTENT.resourceDistribution,
    fixedPlacements: [
      ...TEST_SIMULATION_CONTENT.resourceDistribution.fixedPlacements,
      { position: { x: 0, y: 1 }, resourceNodeId: BRIDGE_WOOD_SOURCE_ID },
      { position: { x: -10, y: 0 }, resourceNodeId: BRIDGE_WOOD_SOURCE_ID },
      { position: { x: -10, y: 8 }, resourceNodeId: BRIDGE_WOOD_SOURCE_ID }
    ],
    generatedResourceNodeIds: [
      ...TEST_SIMULATION_CONTENT.resourceDistribution.generatedResourceNodeIds,
      BRIDGE_WOOD_SOURCE_ID
    ]
  },
  recipes: [
    ...TEST_SIMULATION_CONTENT.recipes,
    {
      id: "recipe.wood-plank",
      processorBuildingIds: [BRIDGE_CONVERTER_BUILDING_ID],
      inputItemId: BRIDGE_WOOD_ID,
      outputItemId: BRIDGE_ITEM_ID,
      durationTicks: 40
    }
  ],
  objectives: [
    {
      id: BRIDGE_OBJECTIVE_ID,
      kind: "delivery.total",
      itemId: BRIDGE_WOOD_ID,
      amount: 6
    },
    ...TEST_SIMULATION_CONTENT.objectives
  ],
  initiallyUnlockedContentIds: [
    ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
    BRIDGE_WOOD_ID,
    BRIDGE_ITEM_ID,
    BRIDGE_CONVERTER_BUILDING_ID
  ]
};

export const CIVILIZATION_BRIDGE_DEFINITION: CivilizationLogisticsBridgeDefinitionPort = {
  ...TEST_CIVILIZATION_DEFINITION,
  receiverBindings: [
    {
      receiverDefinitionId: TEST_CIVILIZATION_DEFINITION.headquarters.buildingId,
      anchor: TEST_CIVILIZATION_DEFINITION.headquarters.position,
      inputPortId: "input.all",
      targetId: TEST_CIVILIZATION_DEFINITION.headquarters.project.targetId,
      acceptedItemIds: [BRIDGE_ITEM_ID]
    },
    {
      receiverDefinitionId: TEST_CIVILIZATION_DEFINITION.settlement.definitionId,
      anchor: TEST_CIVILIZATION_DEFINITION.settlement.position,
      inputPortId: "input.primary",
      targetId: TEST_CIVILIZATION_DEFINITION.settlement.project.targetId,
      acceptedItemIds: [BRIDGE_ITEM_ID]
    }
  ]
};

export const CIVILIZATION_BRIDGE_COMPOSITION = createCivilizationLogisticsBridgeComposition(
  CIVILIZATION_BRIDGE_DEFINITION,
  [
    {
      receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.headquarters.buildingId,
      position: CIVILIZATION_BRIDGE_DEFINITION.headquarters.position
    },
    {
      receiverDefinitionId: CIVILIZATION_BRIDGE_DEFINITION.settlement.definitionId,
      position: { x: 11, y: 8 }
    }
  ]
);

export const CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING = Object.freeze({
  mappings: Object.freeze([
    {
      objectiveId: BRIDGE_OBJECTIVE_ID,
      technologyId: CIVILIZATION_BRIDGE_DEFINITION.transition.requiredTechnologyId
    }
  ])
});

export function createBridgeOptions(): SimulationCivilizationBridgeOptions {
  return {
    composition: CIVILIZATION_BRIDGE_COMPOSITION,
    objectiveTechnologyMapping: CONTROLLED_OBJECTIVE_TECHNOLOGY_MAPPING
  };
}
