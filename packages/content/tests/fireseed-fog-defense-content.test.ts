import { describe, expect, it } from "vitest";
import { Simulation } from "@fluxloom/sim";
import {
  CONTENT_CATALOG,
  MVP_SCENARIO,
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT
} from "../src";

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
      unlockTechnologyId: "technology.fireseed.basic-construction",
      footprint: [{ right: 0, back: 0 }],
      behavior: "passive.infrastructure",
      explorationRevealRadiusCells: 5,
      buildCost: [
        { itemId: "item.wood-plank", amount: 6 },
        { itemId: "item.fireseed.fiber-grass", amount: 4 }
      ]
    });
    expect(fence).toMatchObject({
      assetSetId: "asset.building.fireseed.palisade-fence",
      footprint: [{ right: 0, back: 0 }],
      behavior: "passive.infrastructure",
      continuousPlacement: "orthogonal-line",
      buildCost: [{ itemId: "item.wood", amount: 2 }]
    });
    expect(MVP_SCENARIO.version).toBe(9);
  });

  it("rejects placement whose footprint is still covered by fog", () => {
    const simulation = new Simulation(
      9988,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );

    expect(simulation.checkBuildingPlacement(
      "building.belt",
      { x: 11, y: 0 },
      1
    )).toEqual({
      ok: false,
      reason: "unexplored-area",
      details: { position: { x: 11, y: 0 } }
    });
    expect(simulation.placeBuilding(
      "building.belt",
      { x: 11, y: 0 },
      1
    )).toEqual({
      ok: false,
      reason: "unexplored-area",
      details: { position: { x: 11, y: 0 } }
    });
    expect(simulation.getBuilding({ x: 11, y: 0 })).toBeNull();
  });
});

function building(id: `building.${string}`) {
  const definition = CONTENT_CATALOG.buildings.find(
    (candidate) => candidate.id === id
  );
  expect(definition).toBeDefined();
  return definition;
}
