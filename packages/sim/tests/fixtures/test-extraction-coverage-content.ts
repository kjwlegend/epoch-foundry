import type {
  BuildingDefinitionId,
  GridPosition,
  ResourceNodeId,
  ResourceNodePlacement,
  SimBuildingDefinition,
  SimulationContent
} from "../../src";
import {
  TEST_RAW_ITEM_ID,
  TEST_SIMULATION_CONTENT
} from "./test-simulation-content";

export const FORESTRY_ID = "building.extractor.test-forestry";
export const SURFACE_ID = "building.extractor.test-surface";
export const DEEP_ID = "building.extractor.test-deep";
export const FOREST_ID = "resource-node.test-forest";
export const IRON_ID = "resource-node.test-iron";
export const COPPER_ID = "resource-node.test-copper";
export const DEEP_RESOURCE_ID = "resource-node.test-deep";

export function createExtractionCoverageTestContent(
  fixedPlacements: readonly ResourceNodePlacement[],
  minimumSurfaceSources = 1
): SimulationContent {
  const extractor = requiredBuilding("building.extractor");
  const extractionBuildings: readonly SimBuildingDefinition[] = [
    extractorDefinition(extractor, FORESTRY_ID, {
      footprint: squareFootprint(),
      supportedGroupIds: ["extraction-group.test-forest"],
      minSources: 1,
      maxSources: 1
    }),
    extractorDefinition(extractor, SURFACE_ID, {
      footprint: [
        { right: 0, back: 0 },
        { right: 0, back: 1 }
      ],
      supportedGroupIds: ["extraction-group.test-surface"],
      minSources: minimumSurfaceSources,
      maxSources: 2
    }),
    extractorDefinition(extractor, DEEP_ID, {
      footprint: squareFootprint(),
      supportedGroupIds: ["extraction-group.test-deep"],
      minSources: 1,
      maxSources: 1
    })
  ];
  return {
    ...TEST_SIMULATION_CONTENT,
    resourceNodes: [
      ...TEST_SIMULATION_CONTENT.resourceNodes,
      resourceNode(FOREST_ID, "extraction-group.test-forest", FORESTRY_ID),
      resourceNode(IRON_ID, "extraction-group.test-surface", SURFACE_ID),
      resourceNode(COPPER_ID, "extraction-group.test-surface", SURFACE_ID),
      resourceNode(DEEP_RESOURCE_ID, "extraction-group.test-deep", DEEP_ID)
    ],
    resourceDistribution: {
      ...TEST_SIMULATION_CONTENT.resourceDistribution,
      exclusionRadius: 100,
      fixedPlacements
    },
    buildings: [
      ...TEST_SIMULATION_CONTENT.buildings,
      ...extractionBuildings
    ],
    initiallyUnlockedContentIds: [
      ...TEST_SIMULATION_CONTENT.initiallyUnlockedContentIds,
      FORESTRY_ID,
      SURFACE_ID,
      DEEP_ID
    ]
  };
}

export function resourcePlacement(
  position: GridPosition,
  resourceNodeId: ResourceNodeId
): ResourceNodePlacement {
  return { position, resourceNodeId };
}

function extractorDefinition(
  base: SimBuildingDefinition,
  id: BuildingDefinitionId,
  options: {
    readonly footprint: SimBuildingDefinition["footprint"];
    readonly supportedGroupIds: readonly `extraction-group.${string}`[];
    readonly minSources: number;
    readonly maxSources: number;
  }
): SimBuildingDefinition {
  return {
    ...base,
    id,
    footprint: options.footprint,
    extractionCoverage: {
      sourceCells: "footprint",
      minSources: options.minSources,
      maxSources: options.maxSources,
      requireSameResourceNodeId: true,
      supportedGroupIds: options.supportedGroupIds
    }
  };
}

function resourceNode(
  id: ResourceNodeId,
  extractionGroupId: `extraction-group.${string}`,
  buildingId: BuildingDefinitionId
): SimulationContent["resourceNodes"][number] {
  return {
    id,
    outputItemId: TEST_RAW_ITEM_ID,
    behavior: "source.continuous",
    extractionGroupId,
    extractionProfiles: [
      { buildingId, intervalTicks: 20, outputAmount: 1 }
    ]
  };
}

function squareFootprint() {
  return [
    { right: 0, back: 0 },
    { right: 1, back: 0 },
    { right: 0, back: 1 },
    { right: 1, back: 1 }
  ] as const;
}

function requiredBuilding(id: BuildingDefinitionId) {
  const building = TEST_SIMULATION_CONTENT.buildings.find(
    (candidate) => candidate.id === id
  );
  if (!building) throw new Error(`Missing ${id}`);
  return building;
}
