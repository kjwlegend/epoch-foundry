import type { TechnologyId, TechnologyItemStack } from "@fluxloom/sim";

export const FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256 =
  "085b705901d4881441574e505f51ed0360b09fd4d7618ece50ef8bdf1838376d";

export const FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION =
  "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-v1";

const MINIMUM_SAME_BRANCH_GROWTH_PERMILLE = 1800;

type FireseedCurrentCostDefinition = Readonly<{
  technologyId: TechnologyId;
  branchId: "gathering" | "construction";
  tier: number;
  totalItemCount: number;
  materialCosts: readonly TechnologyItemStack[];
}>;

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

const COST_BY_TECHNOLOGY_ID = new Map<
  TechnologyId,
  readonly TechnologyItemStack[]
>(
  FIRESEED_CURRENT_TECHNOLOGY_COSTS.map((definition) => [
    definition.technologyId,
    definition.materialCosts
  ])
);

validateFireseedCurrentTechnologyCosts();

export function fireseedCurrentTechnologyCosts(
  technologyId: TechnologyId
): readonly TechnologyItemStack[] | null {
  return COST_BY_TECHNOLOGY_ID.get(technologyId) ?? null;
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
    throw new Error("Fireseed technology cost authority must cover eight current nodes");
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
