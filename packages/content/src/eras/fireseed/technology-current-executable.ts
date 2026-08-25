import type {
  TechnologyGrantSet,
  TechnologyId,
  TechnologyItemStack,
  TechnologyRateEffectDefinition,
  TechnologyResearchDefinition
} from "@fluxloom/sim";
import { currentResearchDurationTicks } from "../../technologies/research-time-current-v1";

export const FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256 =
  "085b705901d4881441574e505f51ed0360b09fd4d7618ece50ef8bdf1838376d";

export const FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION =
  "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-v1";

export const FIRESEED_CURRENT_SPEED_EFFECTS_V1_SHA256 =
  "7950db58e25faa6ba789e8e42746d19a8b4fa1e5fce413ba41c2e47d3f362fb9";

export const FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION =
  "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-speed-effects-outpost-early-v2";

const MINIMUM_SAME_BRANCH_GROWTH_PERMILLE = 1800;

type FireseedCurrentCostDefinition = Readonly<{
  technologyId: TechnologyId;
  branchId: "gathering" | "construction";
  tier: number;
  totalItemCount: number;
  materialCosts: readonly TechnologyItemStack[];
}>;

export interface FireseedCurrentSpeedEffectDefinition
  extends TechnologyRateEffectDefinition {
  readonly sourceCapabilityId: `capability.${string}`;
  readonly derivedCapabilityId: `capability.${string}`;
}

export const FIRESEED_CURRENT_TECHNOLOGY_COSTS = Object.freeze([
  cost("technology.fireseed.gather.01-habitat-reading", "gathering", 1, [
    ["item.wood", 80],
    ["item.fireseed.fiber-grass", 120]
  ]),
  cost("technology.fireseed.gather.02-hand-sampling", "gathering", 2, [
    ["item.wood", 240],
    ["item.fireseed.fiber-grass", 240]
  ]),
  cost("technology.fireseed.gather.03-forestry", "gathering", 3, [
    ["item.wood-plank", 500],
    ["item.fireseed.fiber-grass", 400]
  ]),
  cost("technology.fireseed.gather.04-shallow-extraction", "gathering", 4, [
    ["item.wood-plank", 900],
    ["item.fireseed.river-clay", 600],
    ["item.fireseed.flint", 300]
  ]),
  cost("technology.fireseed.gather.05-resource-marking", "gathering", 5, [
    ["item.wood-plank", 1600],
    ["item.fireseed.flint", 1100],
    ["item.fireseed.moss-gel", 900]
  ]),
  cost("technology.fireseed.basic-construction", "construction", 1, [
    ["item.wood", 180]
  ]),
  cost(
    "technology.fireseed.build.02-single-line-transport",
    "construction",
    2,
    [
      ["item.wood-plank", 320],
      ["item.fireseed.fiber-grass", 240]
    ]
  ),
  cost(
    "technology.fireseed.build.03-timber-structure",
    "construction",
    3,
    [
      ["item.wood-plank", 800],
      ["item.fireseed.fiber-grass", 600],
      ["item.fireseed.flint", 400]
    ]
  )
] satisfies readonly FireseedCurrentCostDefinition[]);

/** Exact executable Fireseed set used by the player-confirmed Frontier gate. */
export const FIRESEED_CURRENT_TECHNOLOGY_IDS = Object.freeze(
  FIRESEED_CURRENT_TECHNOLOGY_COSTS.map(({ technologyId }) => technologyId)
);

const COST_BY_TECHNOLOGY_ID = new Map<
  TechnologyId,
  readonly TechnologyItemStack[]
>(
  FIRESEED_CURRENT_TECHNOLOGY_COSTS.map((definition) => [
    definition.technologyId,
    definition.materialCosts
  ])
);

export const FIRESEED_TECHNOLOGY_DEFINITIONS:
  readonly TechnologyResearchDefinition[] = Object.freeze([
    executable(
      0,
      "technology.fireseed.gather.01-habitat-reading",
      "gathering",
      1,
      [],
      grants([], [], [], ["capability.fireseed.gather.01"])
    ),
    executable(
      1,
      "technology.fireseed.gather.02-hand-sampling",
      "gathering",
      2,
      ["technology.fireseed.gather.01-habitat-reading"],
      grants(
        ["building.fireseed.extractor-river-clay"],
        [],
        ["item.fireseed.river-clay"],
        ["capability.fireseed.gather.02"]
      )
    ),
    executable(
      2,
      "technology.fireseed.gather.03-forestry",
      "gathering",
      3,
      ["technology.fireseed.gather.02-hand-sampling"],
      grants(
        ["building.fireseed.extractor-flint"],
        [],
        ["item.fireseed.flint"],
        ["capability.fireseed.gather.03"]
      )
    ),
    executable(
      3,
      "technology.fireseed.gather.04-shallow-extraction",
      "gathering",
      4,
      ["technology.fireseed.gather.03-forestry"],
      grants(
        [
          "building.extractor.forestry",
          "building.fireseed.extractor-moss-gel"
        ],
        [],
        ["item.fireseed.moss-gel"],
        ["capability.fireseed.gather.04"]
      )
    ),
    executable(
      4,
      "technology.fireseed.gather.05-resource-marking",
      "gathering",
      5,
      ["technology.fireseed.gather.04-shallow-extraction"],
      grants(
        ["building.fireseed.extractor-salt-crystal"],
        [],
        ["item.fireseed.salt-crystal"],
        ["capability.fireseed.gather.05"]
      )
    ),
    executable(
      7,
      "technology.fireseed.basic-construction",
      "construction",
      1,
      [],
      grants(
        ["building.fireseed.scouting-outpost"],
        [],
        [],
        [],
        ["construction-project.headquarters.fireseed-awakening"]
      )
    ),
    executable(
      8,
      "technology.fireseed.build.02-single-line-transport",
      "construction",
      2,
      [
        "technology.fireseed.basic-construction",
        "technology.fireseed.gather.01-habitat-reading"
      ],
      grants(
        ["building.logistics.three-phase-splitter"],
        [],
        [],
        ["capability.fireseed.build.02"]
      )
    ),
    executable(
      9,
      "technology.fireseed.build.03-timber-structure",
      "construction",
      3,
      [
        "technology.fireseed.build.02-single-line-transport",
        "technology.fireseed.gather.03-forestry"
      ],
      grants(
        [
          "building.fireseed.campfire",
          "building.fireseed.palisade-fence",
          "building.fireseed.torch",
          "building.logistics.four-phase-splitter"
        ],
        [],
        [],
        ["capability.fireseed.build.03"]
      )
    )
  ]);

/**
 * Temporary CURRENT bindings. The target 28-node Fireseed catalog will replace
 * these bindings atomically with standalone technology IDs; effects never
 * stack across the replacement boundary.
 */
export const FIRESEED_CURRENT_SPEED_EFFECTS = Object.freeze([
  Object.freeze({
    technologyId: "technology.fireseed.gather.05-resource-marking",
    sourceCapabilityId: "capability.fireseed.gather.05",
    derivedCapabilityId:
      "capability.gathering.extraction-speed.level-01",
    kind: "extraction-speed",
    multiplierPermille: 1_250
  }),
  Object.freeze({
    technologyId:
      "technology.fireseed.build.02-single-line-transport",
    sourceCapabilityId: "capability.fireseed.build.02",
    derivedCapabilityId: "capability.logistics.belt-speed.level-01",
    kind: "belt-speed",
    multiplierPermille: 1_250
  })
] as const satisfies readonly FireseedCurrentSpeedEffectDefinition[]);

validateFireseedCurrentTechnologyCosts();

export function fireseedCurrentTechnologyCosts(
  technologyId: TechnologyId
): readonly TechnologyItemStack[] | null {
  return COST_BY_TECHNOLOGY_ID.get(technologyId) ?? null;
}

function executable(
  deterministicOrder: number,
  id: `technology.${string}`,
  branchId: "gathering" | "construction",
  tier: number,
  prerequisiteIds: readonly `technology.${string}`[],
  technologyGrants: TechnologyGrantSet
): TechnologyResearchDefinition {
  const materialCosts = fireseedCurrentTechnologyCosts(id);
  if (!materialCosts) {
    throw new Error(`Missing accepted Fireseed technology cost for ${id}`);
  }
  return {
    id,
    deterministicOrder,
    eraId: "era.fireseed",
    branchId,
    tier,
    prerequisiteIds,
    materialCosts,
    durationTicks: currentResearchDurationTicks(id),
    grants: technologyGrants,
    authorityTier: "CURRENT-EXECUTABLE",
    runtimePublicationAllowed: true
  };
}

function grants(
  buildingIds: readonly string[],
  recipeIds: readonly string[],
  itemIds: readonly string[],
  capabilityIds: readonly string[],
  projectIds: readonly string[] = []
): TechnologyGrantSet {
  return {
    buildingIds,
    recipeIds,
    itemIds,
    capabilityIds,
    projectIds,
    objectiveIds: [],
    settlementIds: []
  };
}

function cost(
  technologyId: TechnologyId,
  branchId: FireseedCurrentCostDefinition["branchId"],
  tier: number,
  materialCosts: readonly (readonly [`item.${string}`, number])[]
): FireseedCurrentCostDefinition {
  const stacks = Object.freeze(
    materialCosts.map(([itemId, amount]) => Object.freeze({ itemId, amount }))
  );
  return Object.freeze({
    technologyId,
    branchId,
    tier,
    totalItemCount: stacks.reduce((total, stack) => total + stack.amount, 0),
    materialCosts: stacks
  });
}

function validateFireseedCurrentTechnologyCosts(): void {
  const technologyIds = new Set<TechnologyId>();
  for (const definition of FIRESEED_CURRENT_TECHNOLOGY_COSTS) {
    if (technologyIds.has(definition.technologyId)) {
      throw new Error("Fireseed technology cost authority contains duplicate IDs");
    }
    technologyIds.add(definition.technologyId);
    const itemIds = new Set<string>();
    let total = 0;
    for (const stack of definition.materialCosts) {
      if (
        itemIds.has(stack.itemId) ||
        !Number.isSafeInteger(stack.amount) ||
        stack.amount <= 0
      ) {
        throw new Error(
          `Fireseed technology cost authority is invalid for ${definition.technologyId}`
        );
      }
      itemIds.add(stack.itemId);
      total += stack.amount;
    }
    if (total !== definition.totalItemCount) {
      throw new Error(
        `Fireseed technology cost total is invalid for ${definition.technologyId}`
      );
    }
  }
  if (technologyIds.size !== 8) {
    throw new Error(
      "Fireseed technology cost authority must cover eight current nodes"
    );
  }
  for (const branchId of ["gathering", "construction"] as const) {
    const branch = FIRESEED_CURRENT_TECHNOLOGY_COSTS
      .filter((definition) => definition.branchId === branchId)
      .sort((left, right) => left.tier - right.tier);
    for (let index = 1; index < branch.length; index += 1) {
      const previous = branch[index - 1];
      const current = branch[index];
      if (
        !previous ||
        !current ||
        current.totalItemCount * 1000 <
          previous.totalItemCount * MINIMUM_SAME_BRANCH_GROWTH_PERMILLE
      ) {
        throw new Error(
          `Fireseed ${branchId} technology costs do not follow the accepted growth curve`
        );
      }
    }
  }
}
