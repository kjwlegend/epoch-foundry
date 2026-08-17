import { describe, expect, it } from "vitest";
import {
  FIRESEED_CURRENT_TECHNOLOGY_COSTS,
  FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION,
  FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION,
  FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256,
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src";

const EXPECTED_COSTS = Object.freeze({
  "technology.fireseed.gather.01-habitat-reading": Object.freeze([
    Object.freeze({ itemId: "item.wood", amount: 80 }),
    Object.freeze({ itemId: "item.fireseed.fiber-grass", amount: 120 })
  ]),
  "technology.fireseed.gather.02-hand-sampling": Object.freeze([
    Object.freeze({ itemId: "item.wood", amount: 240 }),
    Object.freeze({ itemId: "item.fireseed.fiber-grass", amount: 240 })
  ]),
  "technology.fireseed.gather.03-forestry": Object.freeze([
    Object.freeze({ itemId: "item.wood-plank", amount: 500 }),
    Object.freeze({ itemId: "item.fireseed.fiber-grass", amount: 400 })
  ]),
  "technology.fireseed.gather.04-shallow-extraction": Object.freeze([
    Object.freeze({ itemId: "item.wood-plank", amount: 900 }),
    Object.freeze({ itemId: "item.fireseed.river-clay", amount: 600 }),
    Object.freeze({ itemId: "item.fireseed.flint", amount: 300 })
  ]),
  "technology.fireseed.gather.05-resource-marking": Object.freeze([
    Object.freeze({ itemId: "item.wood-plank", amount: 1600 }),
    Object.freeze({ itemId: "item.fireseed.flint", amount: 1100 }),
    Object.freeze({ itemId: "item.fireseed.moss-gel", amount: 900 })
  ]),
  "technology.fireseed.basic-construction": Object.freeze([
    Object.freeze({ itemId: "item.wood", amount: 180 })
  ]),
  "technology.fireseed.build.02-single-line-transport": Object.freeze([
    Object.freeze({ itemId: "item.wood-plank", amount: 320 }),
    Object.freeze({ itemId: "item.fireseed.fiber-grass", amount: 240 })
  ]),
  "technology.fireseed.build.03-timber-structure": Object.freeze([
    Object.freeze({ itemId: "item.wood-plank", amount: 800 }),
    Object.freeze({ itemId: "item.fireseed.fiber-grass", amount: 600 }),
    Object.freeze({ itemId: "item.fireseed.flint", amount: 400 })
  ])
});

describe("Fireseed technology cost progression v1", () => {
  it("publishes the accepted authority and exact eight current costs", () => {
    expect(FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256).toBe(
      "085b705901d4881441574e505f51ed0360b09fd4d7618ece50ef8bdf1838376d"
    );
    expect(TECHNOLOGY_PATH_CATALOG.costAuthoritySha256).toBe(
      FIRESEED_TECHNOLOGY_COST_PROGRESSION_V1_SHA256
    );
    expect(TECHNOLOGY_RESEARCH_CATALOG.version).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS_CATALOG_VERSION
    );
    expect(FIRESEED_TECHNOLOGY_COST_CATALOG_VERSION).toBe(
      "technology-path.current-executable.seven-era-taxonomy-v3-fireseed-cost-progression-v1"
    );
    expect(FIRESEED_CURRENT_TECHNOLOGY_COSTS).toHaveLength(8);

    for (const [technologyId, costs] of Object.entries(EXPECTED_COSTS)) {
      expect(
        TECHNOLOGY_RESEARCH_CATALOG.definitions.find(
          (definition) => definition.id === technologyId
        )?.materialCosts
      ).toEqual(costs);
    }
  });

  it("uses hundred-scale opening costs and at least 1.8x growth per implemented branch", () => {
    const openingTotals = FIRESEED_CURRENT_TECHNOLOGY_COSTS
      .filter(({ tier }) => tier === 1)
      .map(({ totalItemCount }) => totalItemCount);
    expect(openingTotals.every((total) => total >= 150)).toBe(true);

    for (const branchId of ["gathering", "construction"] as const) {
      const branch = FIRESEED_CURRENT_TECHNOLOGY_COSTS
        .filter((definition) => definition.branchId === branchId)
        .sort((left, right) => left.tier - right.tier);
      for (let index = 1; index < branch.length; index += 1) {
        expect(branch[index]!.totalItemCount * 10).toBeGreaterThanOrEqual(
          branch[index - 1]!.totalItemCount * 18
        );
      }
    }
  });
});
