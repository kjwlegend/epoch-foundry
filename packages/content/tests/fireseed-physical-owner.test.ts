import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  FOUNDATION_BUILDINGS,
  FOUNDATION_EXTRACTOR_BUILDING,
  FOUNDATION_HUB_BUILDING
} from "../src/buildings/foundation-buildings";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import {
  MATERIAL_BUILD_CATALOG_CATEGORIES,
  MATERIAL_BUILD_CATALOG_GROUPS
} from "../src/catalog/build-catalog-taxonomy";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  FIRESEED_BUILD_CATALOG_ENTRIES,
  FIRESEED_ERA_BUILD_CATALOG
} from "../src/eras/fireseed/build-catalog";
import {
  FIRESEED_BUILDINGS,
  FIRESEED_ERA_BUILDINGS
} from "../src/eras/fireseed/buildings";
import { FIRESEED_ERA_CONTENT_SLICE } from "../src/eras/fireseed";
import {
  FIRESEED_ERA_ITEMS,
  FIRESEED_ITEMS
} from "../src/eras/fireseed/items";
import {
  FIRESEED_ERA_RECIPES,
  FIRESEED_RECIPES
} from "../src/eras/fireseed/recipes";
import {
  FIRESEED_ERA_RESOURCE_NODES,
  FIRESEED_RESOURCE_NODES
} from "../src/eras/fireseed/resources";
import { FRONTIER_ERA_CONTENT_SLICE } from "../src/eras/frontier";
import { FRONTIER_ITEM_IDS } from "../src/eras/frontier/items";
import { CROSS_ERA_BASE_ITEMS } from "../src/items/cross-era-base-items";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION
} from "../src/runtime/current-player-content";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../src/resources/material-distribution";
import { RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS } from "../src/technologies/technology-branch-taxonomy-v3";

describe("Fireseed physical era ownership", () => {
  it("separates the frozen A/B ownership matrix", () => {
    expect(FIRESEED_ITEMS.map(({ id }) => id)).toEqual([
      "item.wood",
      "item.fireseed.fiber-grass",
      "item.fireseed.river-clay",
      "item.fireseed.flint",
      "item.fireseed.moss-gel",
      "item.fireseed.salt-crystal",
      "item.wood-plank"
    ]);
    expect(CROSS_ERA_BASE_ITEMS.map(({ id }) => id)).toEqual([
      "item.iron-ore",
      "item.copper-ore",
      "item.coal",
      "item.gold-ore"
    ]);
    expect(FIRESEED_BUILDINGS.map(({ id }) => id)).toEqual([
      "building.fireseed.extractor-river-clay",
      "building.fireseed.extractor-flint",
      "building.fireseed.extractor-moss-gel",
      "building.fireseed.extractor-salt-crystal",
      "building.extractor.forestry",
      "building.processor.material-converter",
      "building.fireseed.torch",
      "building.fireseed.campfire",
      "building.fireseed.scouting-outpost",
      "building.fireseed.palisade-fence"
    ]);
    expect(FOUNDATION_BUILDINGS.map(({ id }) => id)).toEqual([
      "building.belt",
      "building.extractor",
      "building.logistics.three-phase-splitter",
      "building.logistics.four-phase-splitter",
      "building.hub"
    ]);
    expect([
      MATERIAL_BUILD_CATALOG_CATEGORIES.length,
      MATERIAL_BUILD_CATALOG_GROUPS.length,
      FIRESEED_BUILD_CATALOG_ENTRIES.length
    ]).toEqual([5, 12, 14]);
  });

  it("preserves stable public arrays, order, and element identity", () => {
    expect(publicApi.FIVE_RESOURCE_ITEMS).toBe(FIRESEED_ERA_ITEMS);
    expect(publicApi.FIVE_RESOURCE_NODES).toBe(FIRESEED_ERA_RESOURCE_NODES);
    expect(publicApi.MATERIAL_BUILD_CATALOG_CATEGORIES).toBe(
      MATERIAL_BUILD_CATALOG_CATEGORIES
    );
    expect(publicApi.MATERIAL_BUILD_CATALOG_GROUPS).toBe(
      MATERIAL_BUILD_CATALOG_GROUPS
    );
    expect(publicApi.MATERIAL_BUILD_CATALOG_ENTRIES).toBe(
      FIRESEED_BUILD_CATALOG_ENTRIES
    );

    expect(FIRESEED_ERA_ITEMS).toEqual([
      ...FIRESEED_ITEMS.slice(0, 6),
      ...CROSS_ERA_BASE_ITEMS,
      FIRESEED_ITEMS[6]
    ]);
    expect(FIRESEED_ERA_ITEMS.every((item, index) =>
      index < 6
        ? item === FIRESEED_ITEMS[index]
        : index < 10
          ? item === CROSS_ERA_BASE_ITEMS[index - 6]
          : item === FIRESEED_ITEMS[6]
    )).toBe(true);
    expect(FIRESEED_ERA_BUILDINGS).toEqual([
      ...FOUNDATION_BUILDINGS.slice(0, 4),
      ...FIRESEED_BUILDINGS,
      FOUNDATION_BUILDINGS[4]
    ]);
    expect(FIRESEED_ERA_BUILDINGS.every((building, index) =>
      index < 4
        ? building === FOUNDATION_BUILDINGS[index]
        : index < 14
          ? building === FIRESEED_BUILDINGS[index - 4]
          : building === FOUNDATION_BUILDINGS[4]
    )).toBe(true);
  });

  it("makes the era slice and stable public API consume the owner projections", () => {
    expect(FIRESEED_ERA_CONTENT_SLICE.items).toBe(FIRESEED_ERA_ITEMS);
    expect(FIRESEED_ERA_CONTENT_SLICE.resourceNodes).toBe(
      FIRESEED_RESOURCE_NODES
    );
    expect(FIRESEED_ERA_CONTENT_SLICE.buildings).toBe(
      FIRESEED_ERA_BUILDINGS
    );
    expect(FIRESEED_ERA_CONTENT_SLICE.recipes).toBe(FIRESEED_RECIPES);
    expect(FIRESEED_ERA_CONTENT_SLICE.buildCatalog).toBe(
      FIRESEED_ERA_BUILD_CATALOG
    );
    expect(FIRESEED_ERA_BUILD_CATALOG.categories).toBe(
      MATERIAL_BUILD_CATALOG_CATEGORIES
    );
    expect(FIRESEED_ERA_BUILD_CATALOG.groups).toBe(
      MATERIAL_BUILD_CATALOG_GROUPS
    );
    expect(FIRESEED_ERA_BUILD_CATALOG.entries).toBe(
      FIRESEED_BUILD_CATALOG_ENTRIES
    );

    expect(publicApi.FIVE_RESOURCE_ITEMS).toBe(FIRESEED_ERA_ITEMS);
    expect(publicApi.FIVE_RESOURCE_NODES).toBe(FIRESEED_RESOURCE_NODES);
    expect(publicApi.MATERIAL_BUILD_CATALOG_CATEGORIES).toBe(
      MATERIAL_BUILD_CATALOG_CATEGORIES
    );
    expect(publicApi.MATERIAL_BUILD_CATALOG_GROUPS).toBe(
      MATERIAL_BUILD_CATALOG_GROUPS
    );
    expect(publicApi.MATERIAL_BUILD_CATALOG_ENTRIES).toBe(
      FIRESEED_BUILD_CATALOG_ENTRIES
    );
    expect(publicApi.FIRESEED_ERA_CONTENT_SLICE).toBe(
      FIRESEED_ERA_CONTENT_SLICE
    );
    expect(publicApi.FIRESEED_ITEMS).toBe(FIRESEED_ITEMS);
    expect(publicApi.FIRESEED_RESOURCE_NODES).toBe(
      FIRESEED_RESOURCE_NODES
    );
    expect(publicApi.FIRESEED_BUILDINGS).toBe(FIRESEED_BUILDINGS);
    expect(publicApi.FIRESEED_RECIPES).toBe(FIRESEED_RECIPES);
    expect(publicApi.FIRESEED_BUILD_CATALOG_ENTRIES).toBe(
      FIRESEED_BUILD_CATALOG_ENTRIES
    );
  });

  it("preserves six resources, bytes, HQ, Outpost, and root catalogs", () => {
    expect([
      FIRESEED_ERA_ITEMS.length,
      FIRESEED_RESOURCE_NODES.length,
      FIRESEED_ERA_BUILDINGS.length,
      FIRESEED_RECIPES.length,
      FIRESEED_BUILD_CATALOG_ENTRIES.length
    ]).toEqual([11, 6, 15, 1, 14]);

    const outpost = FIRESEED_BUILDINGS.find(
      ({ id }) => id === "building.fireseed.scouting-outpost"
    );
    expect(FIRESEED_ERA_BUILDINGS[14]).toBe(FOUNDATION_HUB_BUILDING);
    expect(FIRESEED_ERA_BUILDINGS[12]).toBe(outpost);
    expect({
      items: hash(FIRESEED_ERA_ITEMS),
      resourceNodes: hash(FIRESEED_RESOURCE_NODES),
      buildings: hash(FIRESEED_ERA_BUILDINGS),
      recipes: hash(FIRESEED_RECIPES),
      categories: hash(MATERIAL_BUILD_CATALOG_CATEGORIES),
      groups: hash(MATERIAL_BUILD_CATALOG_GROUPS),
      entries: hash(FIRESEED_BUILD_CATALOG_ENTRIES),
      hub: hash(FOUNDATION_HUB_BUILDING),
      outpost: hash(outpost),
      world: hash(FIRESEED_ERA_CONTENT_SLICE.worldSlice),
      manifest: hash(FIRESEED_ERA_CONTENT_SLICE.referenceManifest),
      currentEraCatalog: hash(CURRENT_ERA_CATALOG),
      contentCatalog: hash(CONTENT_CATALOG),
      simulationContent: hash(SIMULATION_CONTENT)
    }).toEqual({
      items: "f3befb16f1e2b1144caca2bd3073b91ca9d86dfd3dfc8fb3e362840a79c07540",
      resourceNodes: "67beea332d3ab4a7ee0fe597f57f6552d0f10b3354319ff57c0d8bee698d5af1",
      buildings: "bd54546d659a44820bb761c925dd7b1ab039304805b2d337fa9129d800b82471",
      recipes: "e22d8edf6f7ddf69420016dd725863e86a372031eb9213765283de946f05f895",
      categories: "80454c81968f2fe57e60a58d44d3764e817ec5f83405ff29f440bd11c0bd4598",
      groups: "13ecc51a4727a21216a04bdd70dfb33854deca5266525c93544e800ac3b481d6",
      entries: "33bb33fc990259a6a685e5434aadc8d14d598a2d7c789f463919022912bc83e4",
      hub: "537ab6ff4c3ed2f13ce48a994ed836dab6e93b5f414e9ccd95cc3b97200425f4",
      outpost: "9673d8d680e1eeaca11661600f85033385e7dc284cbb6dcf49efc8e73a5aa89d",
      world: "4acf9ed8eebe45d87c927804c936eb6bfde2586388fbefebd1b6a9df4f9342f4",
      manifest: "c414928c7f8d219e15d938ce3f4e8c4331a72f3faa1b43c047b1252593cc0414",
      currentEraCatalog: "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16",
      contentCatalog: "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07",
      simulationContent: "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    });
  });

  it("preserves technology authority and transition direction semantics", () => {
    const boundary =
      FIRESEED_ERA_CONTENT_SLICE.technologies.publicationBoundary;
    expect([
      boundary.currentExecutableTechnologyIds.length,
      boundary.roadmapVisibleTechnologyIds.length,
      boundary.holdTechnologyIds.length,
      boundary.runtimeWithheldTechnologyIds.length
    ]).toEqual([8, 13, 0, 13]);
    expect(boundary.runtimePublishedTechnologyIds).toEqual(
      boundary.currentExecutableTechnologyIds
    );
    expect(RETIRED_FIRESEED_COMBAT_TECHNOLOGY_IDS).toHaveLength(7);

    expect(FIRESEED_ERA_CONTENT_SLICE.transition).toBeNull();
    expect(FRONTIER_ERA_CONTENT_SLICE.transition?.definition).toBe(
      MVP_CIVILIZATION_DEFINITION.transition
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.transition?.definition).toMatchObject({
      fromEraId: "era.fireseed",
      toEraId: "era.frontier"
    });
    expect(hash(MVP_CIVILIZATION_DEFINITION.transition)).toBe(
      "240adfe0ac825d9a0f0e137da225a1a7e8b9ceb2ba9d60e2896712673dbeeeb2"
    );
  });

  it("keeps explicit cross-era foundation references and world projection", () => {
    expect(CROSS_ERA_BASE_ITEMS.map(({ id }) => id)).toEqual(
      ["item.iron-ore", "item.copper-ore", "item.coal", "item.gold-ore"]
    );
    expect(FOUNDATION_EXTRACTOR_BUILDING.ports[0]?.acceptsItemIds).toContain(
      "item.gold-ore"
    );
    expect(
      FOUNDATION_EXTRACTOR_BUILDING.extractionCoverage?.supportedGroupIds
    ).toContain("extraction-group.gold-surface");
    const hubAcceptedItemIds = FOUNDATION_HUB_BUILDING.ports.flatMap(
      ({ acceptsItemIds }) => acceptsItemIds
    );
    for (const itemId of [
      ...CROSS_ERA_BASE_ITEMS.map(({ id }) => id),
      ...FRONTIER_ITEM_IDS
    ]) {
      expect(hubAcceptedItemIds).toContain(itemId);
    }
    expect(FIRESEED_ERA_CONTENT_SLICE.referenceManifest.references).toBe(
      FIRESEED_ERA_CONTENT_SLICE.externalReferences
    );

    const nodeIds = new Set(FIRESEED_RESOURCE_NODES.map(({ id }) => id));
    expect(FIRESEED_ERA_CONTENT_SLICE.worldSlice.fixedPlacements).toEqual(
      MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
        ({ resourceNodeId }) => nodeIds.has(resourceNodeId)
      )
    );
    expect(FIRESEED_ERA_CONTENT_SLICE.worldSlice.radialBands).toEqual(
      (MATERIAL_RESOURCE_DISTRIBUTION.radialBands ?? []).flatMap((band) => {
        const resourceNodeIds = band.resourceNodeIds.filter(
          (resourceNodeId) => nodeIds.has(resourceNodeId)
        );
        return resourceNodeIds.length === 0
          ? []
          : [{ ...band, resourceNodeIds }];
      })
    );
  });

  it("keeps validator acceptance and duplicate-ID failure semantics", () => {
    expect(validateEraSlice(FIRESEED_ERA_CONTENT_SLICE)).toBe(
      FIRESEED_ERA_CONTENT_SLICE
    );
    expect(() => validateEraSlice({
      ...FIRESEED_ERA_CONTENT_SLICE,
      items: [...FIRESEED_ERA_ITEMS, FIRESEED_ERA_ITEMS[0]!]
    })).toThrow("era items duplicates item.wood");
  });

  it("leaves direct owner imports and no era back-reference", () => {
    for (const ownerFile of [
      "items",
      "resources",
      "recipes",
      "buildings",
      "build-catalog",
      "world-slice",
      "era",
      "index"
    ]) {
      const ownerSource = source(`../src/eras/fireseed/${ownerFile}.ts`);
      expect(ownerSource).not.toContain("../../items/materials");
      expect(ownerSource).not.toContain("../../resources/material-nodes");
      expect(ownerSource).not.toContain("../../recipes/material-recipes");
      expect(ownerSource).not.toContain("../../buildings/material-buildings");
      expect(ownerSource).not.toContain(
        "../../build-catalog/material-build-catalog"
      );
      expect(ownerSource).not.toContain("../../items/frontier-materials");
    }
    expect(source("../src/eras/fireseed/era.ts")).toContain(
      'from "../frontier/items"'
    );
    expect(source("../src/eras/fireseed/world-slice.ts")).toContain(
      'from "./resources"'
    );
    expect(source("../src/buildings/foundation-buildings.ts")).toContain(
      'from "../eras/frontier/items"'
    );
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
