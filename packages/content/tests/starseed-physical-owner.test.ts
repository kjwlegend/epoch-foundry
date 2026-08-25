import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  STARSEED_BUILD_CATALOG_ENTRIES as legacyBuildCatalogEntries,
  STARSEED_BUILD_CATALOG_GROUPS as legacyBuildCatalogGroups
} from "../src";
import {
  STARSEED_BUILDINGS as legacyBuildings
} from "../src";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  CURRENT_ERA_TRANSITIONS,
  currentEraTransitionFrom
} from "../src/civilization/current-era-transitions";
import {
  STARSEED_BUILD_CATALOG_ENTRIES,
  STARSEED_BUILD_CATALOG_GROUPS,
  STARSEED_ERA_BUILD_CATALOG
} from "../src/eras/starseed/build-catalog";
import {
  STARSEED_BUILDINGS,
  STARSEED_ERA_BUILDINGS
} from "../src/eras/starseed/buildings";
import { STARSEED_ERA_CONTENT_SLICE } from "../src/eras/starseed";
import {
  STARSEED_ERA_ITEMS,
  STARSEED_ITEMS
} from "../src/eras/starseed/items";
import {
  STARSEED_ERA_RECIPES,
  STARSEED_RECIPES
} from "../src/eras/starseed/recipes";
import {
  STARSEED_ERA_RESOURCE_NODES,
  STARSEED_RESOURCE_NODES
} from "../src/eras/starseed/resources";
import { STARSEED_ITEMS as legacyItems } from "../src";
import { STARSEED_RECIPES as legacyRecipes } from "../src";
import { STARSEED_RESOURCE_NODES as legacyResourceNodes } from "../src";

describe("Starseed physical era ownership", () => {
  it("keeps every stable public binding on the exact owner", () => {
    expect(legacyItems).toBe(STARSEED_ITEMS);
    expect(legacyResourceNodes).toBe(STARSEED_RESOURCE_NODES);
    expect(legacyRecipes).toBe(STARSEED_RECIPES);
    expect(legacyBuildings).toBe(STARSEED_BUILDINGS);
    expect(legacyBuildCatalogGroups).toBe(STARSEED_BUILD_CATALOG_GROUPS);
    expect(legacyBuildCatalogEntries).toBe(STARSEED_BUILD_CATALOG_ENTRIES);

    expect(STARSEED_ERA_ITEMS).toBe(STARSEED_ITEMS);
    expect(STARSEED_ERA_RESOURCE_NODES).toBe(STARSEED_RESOURCE_NODES);
    expect(STARSEED_ERA_RECIPES).toBe(STARSEED_RECIPES);
    expect(STARSEED_ERA_BUILDINGS).toBe(STARSEED_BUILDINGS);
    expect(STARSEED_ERA_BUILD_CATALOG.groups).toBe(
      STARSEED_BUILD_CATALOG_GROUPS
    );
    expect(STARSEED_ERA_BUILD_CATALOG.entries).toBe(
      STARSEED_BUILD_CATALOG_ENTRIES
    );
  });

  it("makes the era slice and stable public API consume the physical owners", () => {
    expect(STARSEED_ERA_CONTENT_SLICE.items).toBe(STARSEED_ITEMS);
    expect(STARSEED_ERA_CONTENT_SLICE.resourceNodes).toBe(
      STARSEED_RESOURCE_NODES
    );
    expect(STARSEED_ERA_CONTENT_SLICE.recipes).toBe(STARSEED_RECIPES);
    expect(STARSEED_ERA_CONTENT_SLICE.buildings).toBe(STARSEED_BUILDINGS);
    expect(STARSEED_ERA_CONTENT_SLICE.buildCatalog).toBe(
      STARSEED_ERA_BUILD_CATALOG
    );
    expect(publicApi.STARSEED_ITEMS).toBe(STARSEED_ITEMS);
    expect(publicApi.STARSEED_RESOURCE_NODES).toBe(
      STARSEED_RESOURCE_NODES
    );
    expect(publicApi.STARSEED_RECIPES).toBe(STARSEED_RECIPES);
    expect(publicApi.STARSEED_BUILDINGS).toBe(STARSEED_BUILDINGS);
    expect(publicApi.STARSEED_ERA_CONTENT_SLICE).toBe(
      STARSEED_ERA_CONTENT_SLICE
    );
  });

  it("preserves terminal-era and technology publication semantics", () => {
    expect(STARSEED_ERA_CONTENT_SLICE.era.nextEraId).toBeNull();
    expect(
      STARSEED_ERA_CONTENT_SLICE.transition?.definition.transitionId
    ).toBe("era-transition.planetary-to-starseed-v1");
    expect(currentEraTransitionFrom("era.starseed")).toBeNull();
    expect(CURRENT_ERA_TRANSITIONS).toHaveLength(6);
    expect(CURRENT_ERA_TRANSITIONS.some(
      ({ definition }) => definition.fromEraId === "era.starseed"
    )).toBe(false);
    expect(
      CURRENT_ERA_TRANSITIONS[CURRENT_ERA_TRANSITIONS.length - 1]
        ?.definition.toEraId
    ).toBe("era.starseed");

    const boundary =
      STARSEED_ERA_CONTENT_SLICE.technologies.publicationBoundary;
    expect([
      boundary.currentExecutableTechnologyIds.length,
      boundary.roadmapVisibleTechnologyIds.length,
      boundary.holdTechnologyIds.length
    ]).toEqual([20, 0, 8]);
    expect(boundary.runtimePublishedTechnologyIds).toEqual(
      boundary.currentExecutableTechnologyIds
    );
  });

  it("preserves component order, stable IDs, and root bytes", () => {
    expect({
      items: hash(STARSEED_ITEMS),
      resourceNodes: hash(STARSEED_RESOURCE_NODES),
      recipes: hash(STARSEED_RECIPES),
      buildings: hash(STARSEED_BUILDINGS),
      buildCatalogGroups: hash(STARSEED_BUILD_CATALOG_GROUPS),
      buildCatalogEntries: hash(STARSEED_BUILD_CATALOG_ENTRIES),
      referenceManifest: hash(STARSEED_ERA_CONTENT_SLICE.referenceManifest)
    }).toEqual({
      items: "bda40b01bf67cf7d6b960b958a1f10badf8aad50d9e42d76438bc333cf492450",
      resourceNodes: "eee1c01bdf07c3c6662de152f58be7e715ec9afcc930c802ee888d60f18c9159",
      recipes: "01f45d67d63d1ea1ee4d00096bbfe191b65a8337a7569602f8c5eb6174807f41",
      buildings: "865819cb602bab672d47638c2cebd72036cdf66c731fceac239f69c7d9d373bb",
      buildCatalogGroups: "4d78f14c1bdd757dae0d53b0739d9f62a7e176b91267c67347f3fc39535f2df5",
      buildCatalogEntries: "e76d2df80e60d5a3f03fe39f744b65d6e260164de00d363292087fff4df986c6",
      referenceManifest: "7ec2b82b303ed4333d3df775c9572b47f316588a01ae37c4d209090175be7c21"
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

  it("keeps cross-era stable-ID references explicit and closed", () => {
    const physicallyReferencedItemIds = new Set([
      ...STARSEED_RECIPES.flatMap(({ input, output }) =>
        [...input, ...output].map(({ itemId }) => itemId)
      ),
      ...STARSEED_BUILDINGS.flatMap(({ buildCost, ports }) => [
        ...(buildCost ?? []).map(({ itemId }) => itemId),
        ...ports.flatMap(({ acceptsItemIds }) => acceptsItemIds)
      ])
    ]);
    const expectedCrossEraItemIds = [
      "item.automation.knowledge-carrier",
      "item.planetary.biosphere-seed-bank",
      "item.planetary.carbon-scrubber",
      "item.planetary.composite-panel",
      "item.planetary.continuity-charter",
      "item.planetary.ecological-substrate",
      "item.planetary.habitat-seal",
      "item.planetary.life-support-medium",
      "item.planetary.planetary-census-core"
    ] as const;

    for (const itemId of expectedCrossEraItemIds) {
      expect(physicallyReferencedItemIds.has(itemId)).toBe(true);
      expect(
        STARSEED_ERA_CONTENT_SLICE.externalReferences.itemIds
      ).toContain(itemId);
    }
    expect(STARSEED_ERA_CONTENT_SLICE.referenceManifest.references).toBe(
      STARSEED_ERA_CONTENT_SLICE.externalReferences
    );
  });

  it("keeps validator acceptance and duplicate-ID failure semantics", () => {
    expect(validateEraSlice(STARSEED_ERA_CONTENT_SLICE)).toBe(
      STARSEED_ERA_CONTENT_SLICE
    );
    expect(() => validateEraSlice({
      ...STARSEED_ERA_CONTENT_SLICE,
      items: [...STARSEED_ITEMS, STARSEED_ITEMS[0]!]
    })).toThrow(
      "era items duplicates item.starseed.regolith-simulant"
    );
  });

  it("uses only local era data imports", () => {
    const buildingsSource = source("../src/eras/starseed/buildings.ts");
    const worldSliceSource = source("../src/eras/starseed/world-slice.ts");
    expect(buildingsSource).toContain('from "./recipes"');
    expect(buildingsSource).not.toContain("../../recipes/starseed-recipes");
    expect(worldSliceSource).toContain('from "./resources"');
    expect(worldSliceSource).not.toContain("../../resources/starseed-nodes");
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
