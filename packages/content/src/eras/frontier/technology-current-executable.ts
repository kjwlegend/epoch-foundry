import type {
  TechnologyAuthorityTier,
  TechnologyBranchId,
  TechnologyGrantSet,
  TechnologyResearchDefinition
} from "@fluxloom/sim";
import { currentResearchDurationTicks } from "../../technologies/research-time-current-v1";

type CostTuple = readonly [`item.${string}`, number];

export const FIRESEED_FRONTIER_CURRENT_EXECUTABLE_V1_SHA256 =
  "cf030b880d87a0f5326a4d8ce4c1ef92b15c7b7f61993ad5f70ade7ff24600f8";

export const FRONTIER_INITIAL_SELECTED_TECHNOLOGY_ID =
  "technology.frontier.gather.01-surface-prospecting" as const;

export const FRONTIER_TECHNOLOGY_DEFINITIONS:
  readonly TechnologyResearchDefinition[] = Object.freeze([
    tech(28, "gather.01-surface-prospecting", "gathering", 1,
      ["technology.fireseed.gather.05-resource-marking"],
      [["item.wood-plank", 12], ["item.fireseed.flint", 8], ["item.fireseed.salt-crystal", 4]],
      grant(["building.extractor.surface-mine"], [], ["item.iron-ore"], ["capability.frontier.gather.01"])),
    tech(29, "gather.02-iron-recognition", "gathering", 2,
      ["technology.frontier.gather.01-surface-prospecting"],
      [["item.iron-ore", 10], ["item.wood-plank", 8]],
      grant([], [], [], ["capability.frontier.gather.02"])),
    tech(30, "gather.03-limestone-quarrying", "gathering", 3,
      ["technology.frontier.gather.02-iron-recognition", "technology.frontier.research.01-ore-refining"],
      [["item.frontier.iron-plate", 8], ["item.fireseed.flint", 8]],
      grant(["building.frontier.frontier-quarry"], [], ["item.frontier.limestone"], ["capability.frontier.gather.03"])),
    tech(31, "gather.04-quartz-screening", "gathering", 4,
      ["technology.frontier.build.03-roadbed-engineering", "technology.frontier.gather.03-limestone-quarrying"],
      [["item.frontier.roadbed-slab", 4], ["item.frontier.iron-plate", 8]],
      grant(["building.frontier.extractor-quartz-sand"], [], ["item.frontier.quartz-sand"], ["capability.frontier.gather.04"])),
    tech(32, "gather.05-sulfur-clay-handling", "gathering", 5,
      ["technology.frontier.gather.04-quartz-screening", "technology.frontier.research.03-glass-forming"],
      [["item.frontier.glass-blank", 6], ["item.frontier.quartz-sand", 10]],
      grant(["building.frontier.extractor-sulfur-clay"], ["recipe.frontier.sulfur-compound"], ["item.frontier.sulfur-clay", "item.frontier.sulfur-compound"], ["capability.frontier.gather.05"])),
    tech(33, "gather.06-hardwood-management", "gathering", 6,
      ["technology.frontier.build.04-settlement-framing", "technology.frontier.gather.05-sulfur-clay-handling"],
      [["item.frontier.fastener-set", 8], ["item.frontier.mechanical-part", 8], ["item.frontier.sulfur-clay", 10]],
      grant(["building.frontier.extractor-hardwood"], ["recipe.frontier.hardwood-plank"], ["item.frontier.hardwood", "item.frontier.hardwood-plank"], ["capability.frontier.gather.06"])),
    tech(34, "gather.07-frontier-resource-atlas", "gathering", 7,
      ["technology.frontier.gather.06-hardwood-management", "technology.frontier.research.05-bearings-and-fasteners"],
      [["item.frontier.survey-lens", 4], ["item.frontier.hardwood-plank", 12], ["item.frontier.fastener-set", 8]],
      grant(["building.frontier.extractor-mineral-fiber"], [], ["item.frontier.mineral-fiber"], ["capability.frontier.gather.07"])),

    tech(35, "build.01-buffered-transport", "construction", 1,
      ["technology.fireseed.build.03-timber-structure"],
      [["item.wood-plank", 12], ["item.fireseed.fiber-grass", 12], ["item.fireseed.flint", 6]],
      grant([], [], [], ["capability.frontier.build.01"])),
    tech(36, "build.02-flow-splitting", "construction", 2,
      ["technology.frontier.build.01-buffered-transport", "technology.frontier.research.01-ore-refining"],
      [["item.frontier.iron-plate", 10], ["item.wood-plank", 10]],
      grant(["building.frontier.frame-assembler"], ["recipe.frontier.structural-frame"], ["item.frontier.structural-frame"], ["capability.frontier.build.02"])),
    tech(37, "build.03-roadbed-engineering", "construction", 3,
      ["technology.frontier.build.02-flow-splitting", "technology.frontier.research.02-lime-burning"],
      [["item.frontier.structural-frame", 4], ["item.frontier.quicklime", 8]],
      grant(["building.frontier.roadworks-yard"], ["recipe.frontier.roadbed-slab"], ["item.frontier.roadbed-slab"], ["capability.frontier.build.03"])),
    tech(38, "build.04-settlement-framing", "construction", 4,
      ["technology.frontier.build.03-roadbed-engineering", "technology.frontier.research.04-mechanical-design"],
      [["item.frontier.mechanical-part", 8], ["item.frontier.structural-frame", 6]],
      grant(["building.frontier.precision-bench"], ["recipe.frontier.reinforced-panel", "recipe.frontier.buffer-cassette", "recipe.frontier.repair-crate"], ["item.frontier.reinforced-panel", "item.frontier.buffer-cassette", "item.frontier.repair-crate"], ["capability.frontier.build.04"])),
    tech(39, "build.05-service-conduits", "construction", 5,
      ["technology.frontier.build.04-settlement-framing", "technology.frontier.research.06-water-machinery"],
      [["item.frontier.service-conduit", 6], ["item.frontier.reinforced-panel", 8], ["item.frontier.hardwood-plank", 10]],
      grant(["building.frontier.enclosed-lantern"], ["recipe.frontier.settlement-beam"], ["item.frontier.settlement-beam"], ["capability.frontier.build.05"])),
    tech(40, "build.06-regional-storage", "construction", 6,
      ["technology.frontier.build.05-service-conduits", "technology.frontier.research.06-water-machinery"],
      [["item.frontier.water-tank", 4], ["item.frontier.reinforced-panel", 12], ["item.frontier.survey-lens", 6]],
      grant([], ["recipe.frontier.land-survey-map", "recipe.frontier.workshop-permit"], ["item.frontier.land-survey-map", "item.frontier.workshop-permit"], ["capability.frontier.build.06"])),
    tech(41, "build.07-settlement-engineering", "construction", 7,
      ["technology.frontier.build.06-regional-storage", "technology.frontier.research.07-frontier-process-integration"],
      [["item.frontier.frontier-charter", 1], ["item.frontier.settlement-beam", 10], ["item.frontier.service-conduit", 8]],
      grant(["building.frontier.frontier-civic-hall"], [], [], ["capability.frontier.build.07"])),

    tech(42, "research.01-ore-refining", "research", 1,
      ["technology.fireseed.basic-construction", "technology.frontier.gather.01-surface-prospecting"],
      [["item.iron-ore", 12], ["item.wood-plank", 8], ["item.fireseed.river-clay", 6]],
      grant(["building.frontier.ore-smelter"], ["recipe.frontier.iron-plate"], ["item.frontier.iron-plate"], ["capability.frontier.research.01"])),
    tech(43, "research.02-lime-burning", "research", 2,
      ["technology.frontier.gather.03-limestone-quarrying", "technology.frontier.research.01-ore-refining"],
      [["item.frontier.iron-plate", 8], ["item.frontier.limestone", 12]],
      grant(["building.frontier.lime-kiln"], ["recipe.frontier.quicklime"], ["item.frontier.quicklime"], ["capability.frontier.research.02"])),
    tech(44, "research.03-glass-forming", "research", 3,
      ["technology.frontier.gather.04-quartz-screening", "technology.frontier.research.02-lime-burning"],
      [["item.frontier.quartz-sand", 12], ["item.frontier.quicklime", 8], ["item.frontier.iron-plate", 6]],
      grant(["building.frontier.glassworks"], ["recipe.frontier.glass-blank", "recipe.frontier.glass-tube"], ["item.frontier.glass-blank", "item.frontier.glass-tube"], ["capability.frontier.research.03"])),
    tech(45, "research.04-mechanical-design", "research", 4,
      ["technology.frontier.build.02-flow-splitting", "technology.frontier.gather.05-sulfur-clay-handling", "technology.frontier.research.03-glass-forming"],
      [["item.frontier.glass-tube", 6], ["item.frontier.iron-plate", 12], ["item.frontier.sulfur-clay", 8]],
      grant(["building.frontier.mechanical-workshop"], ["recipe.frontier.mechanical-part", "recipe.frontier.bearing-set", "recipe.frontier.fastener-set", "recipe.frontier.gear-train"], ["item.frontier.mechanical-part", "item.frontier.bearing-set", "item.frontier.fastener-set", "item.frontier.gear-train"], ["capability.frontier.research.04"])),
    tech(46, "research.05-bearings-and-fasteners", "research", 5,
      ["technology.frontier.build.04-settlement-framing", "technology.frontier.gather.06-hardwood-management", "technology.frontier.research.04-mechanical-design"],
      [["item.frontier.bearing-set", 6], ["item.frontier.hardwood-plank", 10], ["item.frontier.glass-tube", 8]],
      grant(["building.frontier.fiber-loom", "building.frontier.frontier-laboratory"], ["recipe.frontier.woven-mineral-cloth", "recipe.frontier.pressure-seal", "recipe.frontier.survey-lens", "recipe.frontier.pump-core"], ["item.frontier.woven-mineral-cloth", "item.frontier.pressure-seal", "item.frontier.survey-lens", "item.frontier.pump-core"], ["capability.frontier.research.05"])),
    tech(47, "research.06-water-machinery", "research", 6,
      ["technology.frontier.build.04-settlement-framing", "technology.frontier.gather.07-frontier-resource-atlas", "technology.frontier.research.05-bearings-and-fasteners"],
      [["item.frontier.woven-mineral-cloth", 8], ["item.frontier.pressure-seal", 6], ["item.frontier.reinforced-panel", 8]],
      grant([], ["recipe.frontier.service-conduit", "recipe.frontier.water-tank", "recipe.frontier.outpost-service-kit", "recipe.frontier.field-medicine-kit"], ["item.frontier.service-conduit", "item.frontier.water-tank", "item.frontier.outpost-service-kit", "item.frontier.field-medicine-kit"], ["capability.frontier.research.06"])),
    tech(48, "research.07-frontier-process-integration", "research", 7,
      ["technology.frontier.build.06-regional-storage", "technology.frontier.gather.07-frontier-resource-atlas", "technology.frontier.research.06-water-machinery"],
      [["item.frontier.buffer-cassette", 8], ["item.frontier.roadbed-slab", 12], ["item.frontier.structural-frame", 10]],
      grant([], ["recipe.frontier.frontier-charter", "recipe.frontier.settlement-archive"], ["item.frontier.frontier-charter", "item.frontier.settlement-archive"], ["capability.frontier.research.07"])),

    hold(49, "battle.01-perimeter-inspection", 1,
      ["technology.fireseed.battle.07-recovery-protocols"], [["item.iron-ore", 4], ["item.frontier.limestone", 6]]),
    hold(50, "battle.02-tool-supply", 2,
      ["technology.frontier.battle.01-perimeter-inspection"], [["item.frontier.limestone", 6], ["item.frontier.iron-plate", 8]]),
    hold(51, "battle.03-water-safety", 3,
      ["technology.frontier.battle.02-tool-supply"], [["item.frontier.mechanical-part", 8], ["item.frontier.quartz-sand", 10]]),
    hold(52, "battle.04-dust-isolation", 4,
      ["technology.frontier.battle.03-water-safety", "technology.frontier.research.03-glass-forming"], [["item.frontier.limestone", 10], ["item.frontier.glass-blank", 12]]),
    hold(53, "battle.05-site-emergency-repair", 5,
      ["technology.frontier.battle.04-dust-isolation"], [["item.frontier.fastener-set", 12], ["item.frontier.limestone", 14], ["item.frontier.hardwood", 16]]),
    hold(54, "battle.06-medical-logistics", 6,
      ["technology.frontier.battle.05-site-emergency-repair"], [["item.frontier.glass-tube", 14], ["item.frontier.outpost-service-kit", 16], ["item.iron-ore", 18]]),
    hold(55, "battle.07-settlement-resilience", 7,
      ["technology.frontier.battle.06-medical-logistics", "technology.frontier.build.06-regional-storage"], [["item.frontier.bearing-set", 16], ["item.frontier.service-conduit", 18], ["item.frontier.land-survey-map", 20]])
  ]);

function tech(
  deterministicOrder: number,
  slug: string,
  branchId: TechnologyBranchId,
  tier: number,
  prerequisiteIds: readonly `technology.${string}`[],
  materialCosts: readonly CostTuple[],
  grants: TechnologyGrantSet,
  authorityTier: TechnologyAuthorityTier = "CURRENT-EXECUTABLE"
): TechnologyResearchDefinition {
  const id = `technology.frontier.${slug}` as const;
  return {
    id,
    deterministicOrder,
    eraId: "era.frontier",
    branchId,
    tier,
    prerequisiteIds,
    materialCosts: materialCosts.map(([itemId, amount]) => ({ itemId, amount })),
    durationTicks:
      authorityTier === "CURRENT-EXECUTABLE"
        ? currentResearchDurationTicks(id)
        : null,
    grants,
    authorityTier,
    runtimePublicationAllowed: authorityTier === "CURRENT-EXECUTABLE"
  };
}

function hold(
  deterministicOrder: number,
  slug: string,
  tier: number,
  prerequisiteIds: readonly `technology.${string}`[],
  materialCosts: readonly CostTuple[]
): TechnologyResearchDefinition {
  return tech(
    deterministicOrder,
    slug,
    "combat",
    tier,
    prerequisiteIds,
    materialCosts,
    grant([], [], [], []),
    "HOLD"
  );
}

function grant(
  buildingIds: readonly string[],
  recipeIds: readonly string[],
  itemIds: readonly string[],
  capabilityIds: readonly string[]
): TechnologyGrantSet {
  return {
    buildingIds,
    recipeIds,
    itemIds,
    capabilityIds,
    projectIds: [],
    objectiveIds: [],
    settlementIds: []
  };
}
