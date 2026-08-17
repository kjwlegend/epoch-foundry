import { describe, expect, it } from "vitest";
import { CONTENT_CATALOG, MVP_SCENARIO } from "../src";

describe("Fireseed fog and perimeter Content", () => {
  it("publishes a combat catalog category without restoring Fireseed combat technology", () => {
    const category = CONTENT_CATALOG.buildCatalogCategories.find(
      ({ id }) => id === "build-category.combat"
    );
    const group = CONTENT_CATALOG.buildCatalogGroups.find(
      ({ id }) => id === "build-group.combat.perimeter"
    );

    expect(category).toMatchObject({
      nameKey: "content.build-category.combat.name"
    });
    expect(group).toMatchObject({
      categoryId: "build-category.combat",
      nameKey: "content.build-group.combat.perimeter.name"
    });
  });

  it("publishes the scouting outpost and palisade as paid buildables", () => {
    const outpost = building("building.fireseed.scouting-outpost");
    const fence = building("building.fireseed.palisade-fence");

    expect(outpost).toMatchObject({
      assetSetId: "asset.building.fireseed.scouting-outpost",
      footprint: [{ right: 0, back: 0 }],
      behavior: "passive.infrastructure",
      explorationRevealRadiusCells: 2,
      buildCost: [
        { itemId: "item.wood-plank", amount: 6 },
        { itemId: "item.fireseed.fiber-grass", amount: 4 }
      ]
    });
    expect(fence).toMatchObject({
      assetSetId: "asset.building.fireseed.palisade-fence",
      footprint: [{ right: 0, back: 0 }],
      behavior: "passive.infrastructure",
      buildCost: [{ itemId: "item.wood", amount: 2 }]
    });
    expect(MVP_SCENARIO.version).toBe(9);
  });
});

function building(id: `building.${string}`) {
  const definition = CONTENT_CATALOG.buildings.find(
    (candidate) => candidate.id === id
  );
  expect(definition).toBeDefined();
  return definition;
}
