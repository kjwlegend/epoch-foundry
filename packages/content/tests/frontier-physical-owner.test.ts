import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  FRONTIER_BUILD_CATALOG_ENTRIES as legacyBuildCatalogEntries
} from "../src";
import {
  FRONTIER_BUILDINGS as legacyBuildings
} from "../src";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  FRONTIER_BUILD_CATALOG_ENTRIES,
  FRONTIER_ERA_BUILD_CATALOG
} from "../src/eras/frontier/build-catalog";
import {
  FRONTIER_BUILDINGS,
  FRONTIER_ERA_BUILDINGS
} from "../src/eras/frontier/buildings";
import { FRONTIER_ERA_CONTENT_SLICE } from "../src/eras/frontier";
import {
  FRONTIER_ERA_ITEMS,
  FRONTIER_ITEM_IDS,
  FRONTIER_ITEMS
} from "../src/eras/frontier/items";
import {
  FRONTIER_ERA_RECIPES,
  FRONTIER_RECIPES
} from "../src/eras/frontier/recipes";
import {
  FRONTIER_ERA_RESOURCE_NODES,
  FRONTIER_RESOURCE_NODES
} from "../src/eras/frontier/resources";
import {
  FRONTIER_ITEM_IDS as legacyItemIds,
  FRONTIER_ITEMS as legacyItems
} from "../src";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION
} from "../src/runtime/current-player-content";
import { FRONTIER_RECIPES as legacyRecipes } from "../src";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../src/resources/material-distribution";
import { FRONTIER_RESOURCE_NODES as legacyResourceNodes } from "../src";

describe("Frontier physical era ownership", () => {
  it("keeps every stable public binding on the exact owner", () => {
    expect(legacyItemIds).toBe(FRONTIER_ITEM_IDS);
    expect(legacyItems).toBe(FRONTIER_ITEMS);
    expect(legacyResourceNodes).toBe(FRONTIER_RESOURCE_NODES);
    expect(legacyRecipes).toBe(FRONTIER_RECIPES);
    expect(legacyBuildings).toBe(FRONTIER_BUILDINGS);
    expect(legacyBuildCatalogEntries).toBe(FRONTIER_BUILD_CATALOG_ENTRIES);

    expect(FRONTIER_ERA_ITEMS).toBe(FRONTIER_ITEMS);
    expect(FRONTIER_ERA_RESOURCE_NODES).toBe(FRONTIER_RESOURCE_NODES);
    expect(FRONTIER_ERA_RECIPES).toBe(FRONTIER_RECIPES);
    expect(FRONTIER_ERA_BUILDINGS).toBe(FRONTIER_BUILDINGS);
    expect(FRONTIER_ERA_BUILD_CATALOG.entries).toBe(
      FRONTIER_BUILD_CATALOG_ENTRIES
    );
  });

  it("makes the era slice and stable public API consume the owners", () => {
    expect(FRONTIER_ERA_CONTENT_SLICE.items).toBe(FRONTIER_ITEMS);
    expect(FRONTIER_ERA_CONTENT_SLICE.resourceNodes).toBe(
      FRONTIER_RESOURCE_NODES
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.recipes).toBe(FRONTIER_RECIPES);
    expect(FRONTIER_ERA_CONTENT_SLICE.buildings).toBe(FRONTIER_BUILDINGS);
    expect(FRONTIER_ERA_CONTENT_SLICE.buildCatalog).toBe(
      FRONTIER_ERA_BUILD_CATALOG
    );
    expect(publicApi.FRONTIER_ITEM_IDS).toBe(FRONTIER_ITEM_IDS);
    expect(publicApi.FRONTIER_ITEMS).toBe(FRONTIER_ITEMS);
    expect(publicApi.FRONTIER_RESOURCE_NODES).toBe(FRONTIER_RESOURCE_NODES);
    expect(publicApi.FRONTIER_RECIPES).toBe(FRONTIER_RECIPES);
    expect(publicApi.FRONTIER_BUILDINGS).toBe(FRONTIER_BUILDINGS);
    expect(publicApi.FRONTIER_ERA_CONTENT_SLICE).toBe(
      FRONTIER_ERA_CONTENT_SLICE
    );
  });

  it("preserves counts, technology tiers, and incoming transition", () => {
    expect([
      FRONTIER_ITEMS.length,
      FRONTIER_RESOURCE_NODES.length,
      FRONTIER_BUILDINGS.length,
      FRONTIER_RECIPES.length,
      FRONTIER_BUILD_CATALOG_ENTRIES.length
    ]).toEqual([33, 6, 17, 28, 17]);

    const boundary =
      FRONTIER_ERA_CONTENT_SLICE.technologies.publicationBoundary;
    expect([
      boundary.currentExecutableTechnologyIds.length,
      boundary.roadmapVisibleTechnologyIds.length,
      boundary.holdTechnologyIds.length
    ]).toEqual([21, 0, 7]);
    expect(boundary.runtimePublishedTechnologyIds).toEqual(
      boundary.currentExecutableTechnologyIds
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.transition?.definition).toBe(
      MVP_CIVILIZATION_DEFINITION.transition
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.transition?.definition).toMatchObject({
      fromEraId: "era.fireseed",
      toEraId: "era.frontier"
    });
  });

  it("preserves HQ, Outpost, components, manifest, and root bytes", () => {
    expect({
      items: hash(FRONTIER_ITEMS),
      itemIds: hash(FRONTIER_ITEM_IDS),
      resourceNodes: hash(FRONTIER_RESOURCE_NODES),
      recipes: hash(FRONTIER_RECIPES),
      buildings: hash(FRONTIER_BUILDINGS),
      buildCatalogEntries: hash(FRONTIER_BUILD_CATALOG_ENTRIES),
      referenceManifest: hash(FRONTIER_ERA_CONTENT_SLICE.referenceManifest),
      headquarters: hash(MVP_CIVILIZATION_DEFINITION.headquarters),
      settlement: hash(MVP_CIVILIZATION_DEFINITION.settlement),
      transition: hash(MVP_CIVILIZATION_DEFINITION.transition)
    }).toEqual({
      items: "200f72b97f8ffb3108d6a221b59fd021cc588645e7c3dbc95905e5d048cce03b",
      itemIds: "17d1f74135f68908bfc63e175bb72a0ae58ae750fc83bcea12c602beb7e6397f",
      resourceNodes: "3335c1972bf426b795192cf0ee0b98414af52b10d9cc4cd02557f08d1bd57e1f",
      recipes: "4587af706760e503abb767b41e28ae1575dc9abb53bcedc21e1d1551cedac28a",
      buildings: "d122caf7f0e963904e4e23559d77913d422cb2864c1625679210e0bc6c16047b",
      buildCatalogEntries: "4421f8b2e5649baeacf6dc44e2efef1a80512b8aa77a3eedb3d39fde7d003d14",
      referenceManifest: "d8d3bc0f15133cc2501d9e77e923d4c2f49bef78f3764af2a01b0842507dfc87",
      headquarters: "d707c38fccd345af6883b983a3c7b2eb4c8227f0c10ab8f61f1ec302e3b3791e",
      settlement: "02bbb5653d6add4d5108eb7cfc725bc9bc427bf2d0bc95c336284a1c372ca348",
      transition: "240adfe0ac825d9a0f0e137da225a1a7e8b9ceb2ba9d60e2896712673dbeeeb2"
    });
    expect(hash(CURRENT_ERA_CATALOG)).toBe(
      "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16"
    );
    expect(hash(CONTENT_CATALOG)).toBe(
      "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07"
    );
    expect(hash(SIMULATION_CONTENT)).toBe(
      "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    );
  });

  it("keeps explicit cross-era references and world distribution closed", () => {
    const explicitlyReferencedItemIds = new Set([
      ...FRONTIER_RECIPES.flatMap(({ input, output }) =>
        [...input, ...output].map(({ itemId }) => itemId)
      ),
      ...FRONTIER_BUILDINGS.flatMap(({ buildCost, ports }) => [
        ...(buildCost ?? []).map(({ itemId }) => itemId),
        ...ports.flatMap(({ acceptsItemIds }) => acceptsItemIds)
      ]),
      ...FRONTIER_RESOURCE_NODES.map(({ outputItemId }) => outputItemId),
      ...FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes.flatMap(
        ({ grants, materialCosts }) => [
          ...materialCosts.map(({ itemId }) => itemId),
          ...grants.itemIds
        ]
      )
    ]);
    for (const itemId of FRONTIER_ERA_CONTENT_SLICE.externalReferences
      .itemIds) {
      expect(explicitlyReferencedItemIds.has(itemId)).toBe(true);
    }
    expect(FRONTIER_ERA_CONTENT_SLICE.referenceManifest.references).toBe(
      FRONTIER_ERA_CONTENT_SLICE.externalReferences
    );

    const nodeIds = new Set(FRONTIER_RESOURCE_NODES.map(({ id }) => id));
    expect(FRONTIER_ERA_CONTENT_SLICE.worldSlice.fixedPlacements).toEqual(
      MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
        ({ resourceNodeId }) => nodeIds.has(resourceNodeId)
      )
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.worldSlice.radialBands).toEqual(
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
    expect(validateEraSlice(FRONTIER_ERA_CONTENT_SLICE)).toBe(
      FRONTIER_ERA_CONTENT_SLICE
    );
    expect(() => validateEraSlice({
      ...FRONTIER_ERA_CONTENT_SLICE,
      items: [...FRONTIER_ITEMS, FRONTIER_ITEMS[0]!]
    })).toThrow("era items duplicates item.frontier.limestone");
  });

  it("leaves exact re-exports and direct owner imports", () => {
    const buildingsSource = source("../src/eras/frontier/buildings.ts");
    const worldSliceSource = source("../src/eras/frontier/world-slice.ts");
    const foundationBuildingsSource = source(
      "../src/buildings/foundation-buildings.ts"
    );
    expect(buildingsSource).toContain('from "./recipes"');
    expect(buildingsSource).not.toContain("../../recipes/frontier-recipes");
    expect(worldSliceSource).toContain('from "./resources"');
    expect(worldSliceSource).not.toContain("../../resources/frontier-nodes");
    expect(foundationBuildingsSource).toContain(
      'from "../eras/frontier/items"'
    );
    expect(foundationBuildingsSource).not.toContain(
      'from "../items/frontier-materials"'
    );
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
