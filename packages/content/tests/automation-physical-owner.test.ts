import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  AUTOMATION_BUILD_CATALOG_ENTRIES as legacyBuildCatalogEntries,
  AUTOMATION_BUILD_CATALOG_GROUPS as legacyBuildCatalogGroups
} from "../src";
import {
  AUTOMATION_BUILDINGS as legacyBuildings
} from "../src";
import { CONTENT_CATALOG, SIMULATION_CONTENT } from "../src/catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  AUTOMATION_BUILD_CATALOG_ENTRIES,
  AUTOMATION_BUILD_CATALOG_GROUPS,
  AUTOMATION_ERA_BUILD_CATALOG
} from "../src/eras/automation/build-catalog";
import {
  AUTOMATION_BUILDINGS,
  AUTOMATION_ERA_BUILDINGS
} from "../src/eras/automation/buildings";
import { AUTOMATION_ERA_CONTENT_SLICE } from "../src/eras/automation";
import {
  AUTOMATION_ERA_ITEMS,
  AUTOMATION_ITEMS
} from "../src/eras/automation/items";
import {
  AUTOMATION_ERA_RECIPES,
  AUTOMATION_RECIPES
} from "../src/eras/automation/recipes";
import {
  AUTOMATION_ERA_RESOURCE_NODES,
  AUTOMATION_RESOURCE_NODES
} from "../src/eras/automation/resources";
import { AUTOMATION_ITEMS as legacyItems } from "../src";
import { AUTOMATION_RECIPES as legacyRecipes } from "../src";
import { AUTOMATION_RESOURCE_NODES as legacyResourceNodes } from "../src";

describe("Automation physical era ownership", () => {
  it("keeps every stable public binding on the exact owner", () => {
    expect(legacyItems).toBe(AUTOMATION_ITEMS);
    expect(legacyResourceNodes).toBe(AUTOMATION_RESOURCE_NODES);
    expect(legacyRecipes).toBe(AUTOMATION_RECIPES);
    expect(legacyBuildings).toBe(AUTOMATION_BUILDINGS);
    expect(legacyBuildCatalogGroups).toBe(AUTOMATION_BUILD_CATALOG_GROUPS);
    expect(legacyBuildCatalogEntries).toBe(AUTOMATION_BUILD_CATALOG_ENTRIES);

    expect(AUTOMATION_ERA_ITEMS).toBe(AUTOMATION_ITEMS);
    expect(AUTOMATION_ERA_RESOURCE_NODES).toBe(AUTOMATION_RESOURCE_NODES);
    expect(AUTOMATION_ERA_RECIPES).toBe(AUTOMATION_RECIPES);
    expect(AUTOMATION_ERA_BUILDINGS).toBe(AUTOMATION_BUILDINGS);
    expect(AUTOMATION_ERA_BUILD_CATALOG.groups).toBe(
      AUTOMATION_BUILD_CATALOG_GROUPS
    );
    expect(AUTOMATION_ERA_BUILD_CATALOG.entries).toBe(
      AUTOMATION_BUILD_CATALOG_ENTRIES
    );
  });

  it("makes the era slice and stable public API consume the physical owners", () => {
    expect(AUTOMATION_ERA_CONTENT_SLICE.items).toBe(AUTOMATION_ITEMS);
    expect(AUTOMATION_ERA_CONTENT_SLICE.resourceNodes).toBe(
      AUTOMATION_RESOURCE_NODES
    );
    expect(AUTOMATION_ERA_CONTENT_SLICE.recipes).toBe(AUTOMATION_RECIPES);
    expect(AUTOMATION_ERA_CONTENT_SLICE.buildings).toBe(AUTOMATION_BUILDINGS);
    expect(AUTOMATION_ERA_CONTENT_SLICE.buildCatalog).toBe(
      AUTOMATION_ERA_BUILD_CATALOG
    );
    expect(publicApi.AUTOMATION_ITEMS).toBe(AUTOMATION_ITEMS);
    expect(publicApi.AUTOMATION_RESOURCE_NODES).toBe(
      AUTOMATION_RESOURCE_NODES
    );
    expect(publicApi.AUTOMATION_RECIPES).toBe(AUTOMATION_RECIPES);
    expect(publicApi.AUTOMATION_BUILDINGS).toBe(AUTOMATION_BUILDINGS);
    expect(publicApi.AUTOMATION_ERA_CONTENT_SLICE).toBe(
      AUTOMATION_ERA_CONTENT_SLICE
    );
  });

  it("preserves component order, stable IDs, and root bytes", () => {
    expect({
      items: hash(AUTOMATION_ITEMS),
      resourceNodes: hash(AUTOMATION_RESOURCE_NODES),
      recipes: hash(AUTOMATION_RECIPES),
      buildings: hash(AUTOMATION_BUILDINGS),
      buildCatalogGroups: hash(AUTOMATION_BUILD_CATALOG_GROUPS),
      buildCatalogEntries: hash(AUTOMATION_BUILD_CATALOG_ENTRIES)
    }).toEqual({
      items: "ee13db3c3405e415de9047429276fbfadd08f65992dc55d732dce19944ce65f3",
      resourceNodes: "d3ac2bb04d791bbe5035f49b457d7b5262345ce09e64451e6be5c085703f756a",
      recipes: "db0f242a472358fc549c91b733cf0fa67a93ea3650690a1f772dadb44805526b",
      buildings: "ae9d810f51ed50b4953b0ed63bff79ac14a2a193bd34773bcd3729ab39cdc5c2",
      buildCatalogGroups: "988d532c0df0c410b2bf9e89e56dd019129ab97ccc73b3d1aac113ef0730f769",
      buildCatalogEntries: "b64c49a8920195169ebede7cb1bcdffe2b353fbb165a3093f023d200db0ace8c"
    });
    expect(hash(CONTENT_CATALOG)).toBe(
      "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07"
    );
    expect(hash(SIMULATION_CONTENT)).toBe(
      "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    );
  });

  it("keeps validator acceptance and duplicate-ID failure semantics", () => {
    expect(validateEraSlice(AUTOMATION_ERA_CONTENT_SLICE)).toBe(
      AUTOMATION_ERA_CONTENT_SLICE
    );
    expect(() => validateEraSlice({
      ...AUTOMATION_ERA_CONTENT_SLICE,
      items: [...AUTOMATION_ITEMS, AUTOMATION_ITEMS[0]!]
    })).toThrow(
      "era items duplicates item.automation.rare-earth-ore"
    );
  });

  it("uses only local era data imports", () => {
    const buildingsSource = source("../src/eras/automation/buildings.ts");
    const worldSliceSource = source("../src/eras/automation/world-slice.ts");
    expect(buildingsSource).toContain('from "./recipes"');
    expect(buildingsSource).not.toContain("../../recipes/automation-recipes");
    expect(worldSliceSource).toContain('from "./resources"');
    expect(worldSliceSource).not.toContain("../../resources/automation-nodes");
  });
});

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
