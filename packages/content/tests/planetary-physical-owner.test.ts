import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  PLANETARY_BUILD_CATALOG_ENTRIES as legacyBuildCatalogEntries,
  PLANETARY_BUILD_CATALOG_GROUPS as legacyBuildCatalogGroups
} from "../src";
import {
  PLANETARY_BUILDINGS as legacyBuildings
} from "../src";
import { CONTENT_CATALOG, SIMULATION_CONTENT } from "../src/catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  PLANETARY_BUILD_CATALOG_ENTRIES,
  PLANETARY_BUILD_CATALOG_GROUPS,
  PLANETARY_ERA_BUILD_CATALOG
} from "../src/eras/planetary/build-catalog";
import {
  PLANETARY_BUILDINGS,
  PLANETARY_ERA_BUILDINGS
} from "../src/eras/planetary/buildings";
import { PLANETARY_ERA_CONTENT_SLICE } from "../src/eras/planetary";
import {
  PLANETARY_ERA_ITEMS,
  PLANETARY_ITEMS
} from "../src/eras/planetary/items";
import {
  PLANETARY_ERA_RECIPES,
  PLANETARY_RECIPES
} from "../src/eras/planetary/recipes";
import {
  PLANETARY_ERA_RESOURCE_NODES,
  PLANETARY_RESOURCE_NODES
} from "../src/eras/planetary/resources";
import { PLANETARY_ITEMS as legacyItems } from "../src";
import { PLANETARY_RECIPES as legacyRecipes } from "../src";
import { PLANETARY_RESOURCE_NODES as legacyResourceNodes } from "../src";

describe("Planetary physical era ownership", () => {
  it("keeps every stable public binding on the exact owner", () => {
    expect(legacyItems).toBe(PLANETARY_ITEMS);
    expect(legacyResourceNodes).toBe(PLANETARY_RESOURCE_NODES);
    expect(legacyRecipes).toBe(PLANETARY_RECIPES);
    expect(legacyBuildings).toBe(PLANETARY_BUILDINGS);
    expect(legacyBuildCatalogGroups).toBe(PLANETARY_BUILD_CATALOG_GROUPS);
    expect(legacyBuildCatalogEntries).toBe(PLANETARY_BUILD_CATALOG_ENTRIES);

    expect(PLANETARY_ERA_ITEMS).toBe(PLANETARY_ITEMS);
    expect(PLANETARY_ERA_RESOURCE_NODES).toBe(PLANETARY_RESOURCE_NODES);
    expect(PLANETARY_ERA_RECIPES).toBe(PLANETARY_RECIPES);
    expect(PLANETARY_ERA_BUILDINGS).toBe(PLANETARY_BUILDINGS);
    expect(PLANETARY_ERA_BUILD_CATALOG.groups).toBe(
      PLANETARY_BUILD_CATALOG_GROUPS
    );
    expect(PLANETARY_ERA_BUILD_CATALOG.entries).toBe(
      PLANETARY_BUILD_CATALOG_ENTRIES
    );
  });

  it("makes the era slice and stable public API consume the physical owners", () => {
    expect(PLANETARY_ERA_CONTENT_SLICE.items).toBe(PLANETARY_ITEMS);
    expect(PLANETARY_ERA_CONTENT_SLICE.resourceNodes).toBe(
      PLANETARY_RESOURCE_NODES
    );
    expect(PLANETARY_ERA_CONTENT_SLICE.recipes).toBe(PLANETARY_RECIPES);
    expect(PLANETARY_ERA_CONTENT_SLICE.buildings).toBe(PLANETARY_BUILDINGS);
    expect(PLANETARY_ERA_CONTENT_SLICE.buildCatalog).toBe(
      PLANETARY_ERA_BUILD_CATALOG
    );
    expect(publicApi.PLANETARY_ITEMS).toBe(PLANETARY_ITEMS);
    expect(publicApi.PLANETARY_RESOURCE_NODES).toBe(
      PLANETARY_RESOURCE_NODES
    );
    expect(publicApi.PLANETARY_RECIPES).toBe(PLANETARY_RECIPES);
    expect(publicApi.PLANETARY_BUILDINGS).toBe(PLANETARY_BUILDINGS);
    expect(publicApi.PLANETARY_ERA_CONTENT_SLICE).toBe(
      PLANETARY_ERA_CONTENT_SLICE
    );
  });

  it("preserves component order, stable IDs, and root bytes", () => {
    expect({
      items: hash(PLANETARY_ITEMS),
      resourceNodes: hash(PLANETARY_RESOURCE_NODES),
      recipes: hash(PLANETARY_RECIPES),
      buildings: hash(PLANETARY_BUILDINGS),
      buildCatalogGroups: hash(PLANETARY_BUILD_CATALOG_GROUPS),
      buildCatalogEntries: hash(PLANETARY_BUILD_CATALOG_ENTRIES)
    }).toEqual({
      items: "80dd5c29910c8c02879a1c64b643069f6bd01f3ab00c0dcdba2e8471d2efad7d",
      resourceNodes: "3d0eae0124c2b4f34a9db746fd01e4d200581d9ba37c3111fb2be888562e1f45",
      recipes: "ed8d9d6539123fb1b619bac15b7e8cfa351252a4502f47412fc6055784bcec17",
      buildings: "65a01af507527c09cd48f05eaa6a5dd722b74d2143f29ffaf3df86561a4a0060",
      buildCatalogGroups: "0c519dc5e288cfc6b3363484e72e2264f1aaec6f2f1048808c3787c79f7c4b1e",
      buildCatalogEntries: "67e72d84029be72f2c293e87c816ed072e3de7748a535bba2533104ab77c4843"
    });
    expect(hash(CONTENT_CATALOG)).toBe(
      "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07"
    );
    expect(hash(SIMULATION_CONTENT)).toBe(
      "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    );
  });

  it("keeps cross-era stable-ID references explicit and closed", () => {
    const physicallyReferencedItemIds = new Set([
      ...PLANETARY_RECIPES.flatMap(({ input, output }) =>
        [...input, ...output].map(({ itemId }) => itemId)
      ),
      ...PLANETARY_BUILDINGS.flatMap(({ buildCost, ports }) => [
        ...(buildCost ?? []).map(({ itemId }) => itemId),
        ...ports.flatMap(({ acceptsItemIds }) => acceptsItemIds)
      ])
    ]);
    const expectedCrossEraItemIds = [
      "item.automation.control-cabinet",
      "item.automation.control-circuit",
      "item.automation.data-trunk",
      "item.automation.robot-chassis",
      "item.electric.power-unit",
      "item.steam.enzyme-catalyst"
    ] as const;

    for (const itemId of expectedCrossEraItemIds) {
      expect(physicallyReferencedItemIds.has(itemId)).toBe(true);
      expect(
        PLANETARY_ERA_CONTENT_SLICE.externalReferences.itemIds
      ).toContain(itemId);
    }
    expect(PLANETARY_ERA_CONTENT_SLICE.referenceManifest.references).toBe(
      PLANETARY_ERA_CONTENT_SLICE.externalReferences
    );
  });

  it("keeps validator acceptance and duplicate-ID failure semantics", () => {
    expect(validateEraSlice(PLANETARY_ERA_CONTENT_SLICE)).toBe(
      PLANETARY_ERA_CONTENT_SLICE
    );
    expect(() => validateEraSlice({
      ...PLANETARY_ERA_CONTENT_SLICE,
      items: [...PLANETARY_ITEMS, PLANETARY_ITEMS[0]!]
    })).toThrow(
      "era items duplicates item.planetary.algae-biomass"
    );
  });

  it("uses only local era data imports", () => {
    const buildingsSource = source("../src/eras/planetary/buildings.ts");
    const worldSliceSource = source("../src/eras/planetary/world-slice.ts");
    expect(buildingsSource).toContain('from "./recipes"');
    expect(buildingsSource).not.toContain("../../recipes/planetary-recipes");
    expect(worldSliceSource).toContain('from "./resources"');
    expect(worldSliceSource).not.toContain("../../resources/planetary-nodes");
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
