import { describe, expect, it } from "vitest";
import { CONTENT_CATALOG, SIMULATION_CONTENT } from "../src";

const NEWLY_FROZEN_COSTS = {
  "building.extractor": [["item.wood", 4]],
  "building.fireseed.extractor-river-clay": [
    ["item.wood", 6],
    ["item.fireseed.fiber-grass", 4]
  ],
  "building.fireseed.extractor-flint": [
    ["item.wood-plank", 4],
    ["item.fireseed.river-clay", 4]
  ],
  "building.fireseed.extractor-moss-gel": [
    ["item.wood-plank", 6],
    ["item.fireseed.flint", 4]
  ],
  "building.fireseed.extractor-salt-crystal": [
    ["item.wood-plank", 8],
    ["item.fireseed.river-clay", 6],
    ["item.fireseed.moss-gel", 4]
  ],
  "building.extractor.forestry": [
    ["item.wood-plank", 8],
    ["item.fireseed.fiber-grass", 6],
    ["item.fireseed.flint", 4]
  ],
  "building.belt": [["item.wood", 1]],
  "building.processor.material-converter": [["item.wood", 6]]
} as const;

describe("headquarters build-cost authority", () => {
  it("publishes one positive exact cost for every current placeable", () => {
    const placeables = CONTENT_CATALOG.buildings.filter(
      ({ placeable }) => placeable
    );
    expect(placeables).toHaveLength(103);
    for (const building of placeables) {
      expect(building.buildCost?.length, building.id).toBeGreaterThan(0);
      expect(new Set(building.buildCost?.map(({ itemId }) => itemId)).size)
        .toBe(building.buildCost?.length);
      expect(building.buildCost?.every(
        ({ amount }) => Number.isSafeInteger(amount) && amount > 0
      )).toBe(true);
      expect(
        SIMULATION_CONTENT.buildings.find(({ id }) => id === building.id)
          ?.buildCost
      ).toEqual(building.buildCost);
    }
  });

  it.each(Object.entries(NEWLY_FROZEN_COSTS))(
    "%s has the accepted exact cost",
    (buildingId, expected) => {
      const building = CONTENT_CATALOG.buildings.find(
        ({ id }) => id === buildingId
      );
      expect(building?.buildCost?.map(({ itemId, amount }) => [itemId, amount]))
        .toEqual(expected);
    }
  );

  it("publishes the canonical HQ dispatch endpoint once", () => {
    const hub = CONTENT_CATALOG.buildings.find(
      ({ id }) => id === "building.hub"
    );
    expect(hub?.ports.filter(({ id }) => id === "output.dispatch"))
      .toEqual([expect.objectContaining({
        kind: "output",
        side: "right",
        offset: { right: 2, back: 0 }
      })]);
  });
});
