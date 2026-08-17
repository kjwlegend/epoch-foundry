import type {
  BuildingDefinitionId,
  BuildingOperatingState,
  Direction,
  GridPosition,
  ItemId,
  ResourceNodeId,
  SimulationContent
} from "@fluxloom/sim";
import { SIMULATION_CONTENT } from "../../src";

export interface MaterialProfileCase {
  readonly key: string;
  readonly resourceNodeId: ResourceNodeId;
  readonly buildingId: BuildingDefinitionId;
  readonly position: GridPosition;
  readonly direction: Direction;
  readonly intervalTicks: number;
  readonly outputAmount: number;
  readonly itemId: ItemId;
  readonly emptyQueueState: BuildingOperatingState;
  readonly mechanism:
    | "continuous-batch-1"
    | "renewing-batch-2"
    | "renewing-batch-3";
}

export const MATERIAL_PROFILE_CASES = [
  profile("forest/basic", "resource-node.forest", "building.extractor",
    -6, 0, 1, 80, 2, "item.wood", "regrowing",
    "renewing-batch-2"),
  profile("forest/forestry", "resource-node.forest",
    "building.extractor.forestry", -6, 0, 1, 60, 3,
    "item.wood", "regrowing", "renewing-batch-3"),
  profile("iron/basic", "resource-node.iron-surface",
    "building.extractor", 5, 0, 1, 24, 1, "item.iron-ore",
    "collecting", "continuous-batch-1"),
  profile("iron/surface", "resource-node.iron-surface",
    "building.extractor.surface-mine", 5, 0, 1, 18, 1,
    "item.iron-ore", "collecting", "continuous-batch-1"),
  profile("copper/basic", "resource-node.copper-vein",
    "building.extractor", 0, -10, 1, 40, 1,
    "item.copper-ore", "collecting", "continuous-batch-1"),
  profile("copper/surface", "resource-node.copper-vein",
    "building.extractor.surface-mine", 0, -10, 1, 30, 1,
    "item.copper-ore", "collecting", "continuous-batch-1"),
  profile("coal/basic", "resource-node.coal-layer",
    "building.extractor", 0, 9, 1, 100, 3, "item.coal",
    "regrowing", "renewing-batch-3"),
  profile("coal/surface", "resource-node.coal-layer",
    "building.extractor.surface-mine", 0, 9, 1, 80, 3,
    "item.coal", "regrowing", "renewing-batch-3"),
  profile("gold-surface/basic", "resource-node.gold-surface",
    "building.extractor", 13, 0, 1, 120, 1,
    "item.gold-ore", "collecting", "continuous-batch-1")
] as const satisfies readonly MaterialProfileCase[];

export const BATCH_TRANSFER_REPRESENTATIVES = [
  MATERIAL_PROFILE_CASES[2],
  MATERIAL_PROFILE_CASES[0],
  MATERIAL_PROFILE_CASES[6]
] as const;

export const DUAL_SURFACE_CASES = [
  {
    key: "dual-iron",
    position: { x: 5, y: 0 },
    direction: 3,
    sources: [{ x: 5, y: 0 }, { x: 6, y: 0 }],
    intervalTicks: 18,
    outputAmount: 1,
    itemId: "item.iron-ore"
  },
  {
    key: "dual-copper",
    position: { x: 0, y: -9 },
    direction: 2,
    sources: [{ x: 0, y: -10 }, { x: 0, y: -9 }],
    intervalTicks: 30,
    outputAmount: 1,
    itemId: "item.copper-ore"
  },
  {
    key: "dual-coal",
    position: { x: 0, y: 9 },
    direction: 0,
    sources: [{ x: 0, y: 9 }, { x: 0, y: 10 }],
    intervalTicks: 80,
    outputAmount: 3,
    itemId: "item.coal"
  }
] as const;

export function extractionRuntimeContent(
  fixedResource?: {
    readonly position: GridPosition;
    readonly resourceNodeId: ResourceNodeId;
  }
): SimulationContent {
  const specialistIds = new Set([
    "building.extractor.forestry",
    "building.extractor.surface-mine"
  ]);
  return {
    ...SIMULATION_CONTENT,
    contentVersion: "test.material-extraction-runtime.1",
    rulesetVersion: "test.material-extraction-runtime.1",
    resourceDistribution: fixedResource
      ? {
          ...SIMULATION_CONTENT.resourceDistribution,
          fixedPlacements: [fixedResource]
        }
      : SIMULATION_CONTENT.resourceDistribution,
    initiallyUnlockedContentIds: [
      ...SIMULATION_CONTENT.initiallyUnlockedContentIds,
      ...specialistIds
    ],
    unlocks: SIMULATION_CONTENT.unlocks.filter((unlock) =>
      unlock.grantedContentIds.every(
        (contentId) => !specialistIds.has(contentId)
      )
    )
  };
}

function profile(
  key: string,
  resourceNodeId: ResourceNodeId,
  buildingId: BuildingDefinitionId,
  x: number,
  y: number,
  direction: Direction,
  intervalTicks: number,
  outputAmount: number,
  itemId: ItemId,
  emptyQueueState: BuildingOperatingState,
  mechanism: MaterialProfileCase["mechanism"]
): MaterialProfileCase {
  return {
    key,
    resourceNodeId,
    buildingId,
    position: { x, y },
    direction,
    intervalTicks,
    outputAmount,
    itemId,
    emptyQueueState,
    mechanism
  };
}
