import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES,
  STEAM_ELECTRIC_BUILD_CATALOG_GROUPS
} from "../src/build-catalog/steam-electric-build-catalog";
import {
  MATERIAL_BUILD_CATALOG_CATEGORIES,
  MATERIAL_BUILD_CATALOG_GROUPS
} from "../src/catalog/build-catalog-taxonomy";
import { CURRENT_ERA_TRANSITION_GRAPH } from "../src/civilization/current-era-transitions";
import { AUTOMATION_TECHNOLOGY_DEFINITIONS } from "../src/eras/automation/technology-current-executable";
import { ELECTRIC_TECHNOLOGY_DEFINITIONS } from "../src/eras/electric/technology-current-executable";
import { FIRESEED_BUILD_CATALOG_ENTRIES } from "../src/eras/fireseed/build-catalog";
import {
  FIRESEED_CURRENT_SPEED_EFFECTS,
  FIRESEED_CURRENT_TECHNOLOGY_COSTS
} from "../src/eras/fireseed/technology-current-executable";
import { FIRESEED_ERA_ITEMS } from "../src/eras/fireseed/items";
import { FIRESEED_ERA_RESOURCE_NODES } from "../src/eras/fireseed/resources";
import { FRONTIER_TECHNOLOGY_DEFINITIONS } from "../src/eras/frontier/technology-current-executable";
import { PLANETARY_TECHNOLOGY_DEFINITIONS } from "../src/eras/planetary/technology-current-executable";
import { STARSEED_TECHNOLOGY_DEFINITIONS } from "../src/eras/starseed/technology-current-executable";
import { STEAM_TECHNOLOGY_DEFINITIONS } from "../src/eras/steam/technology-current-executable";

const RETIRED_COMPATIBILITY_PATHS = [
  "../src/items/materials.ts",
  "../src/items/frontier-materials.ts",
  "../src/items/steam-materials.ts",
  "../src/items/electric-materials.ts",
  "../src/items/automation-materials.ts",
  "../src/items/planetary-materials.ts",
  "../src/items/starseed-materials.ts",
  "../src/resources/material-nodes.ts",
  "../src/resources/frontier-nodes.ts",
  "../src/resources/steam-nodes.ts",
  "../src/resources/electric-nodes.ts",
  "../src/resources/automation-nodes.ts",
  "../src/resources/planetary-nodes.ts",
  "../src/resources/starseed-nodes.ts",
  "../src/recipes/material-recipes.ts",
  "../src/recipes/frontier-recipes.ts",
  "../src/recipes/steam-recipes.ts",
  "../src/recipes/electric-recipes.ts",
  "../src/recipes/automation-recipes.ts",
  "../src/recipes/planetary-recipes.ts",
  "../src/recipes/starseed-recipes.ts",
  "../src/buildings/material-buildings.ts",
  "../src/buildings/frontier-buildings.ts",
  "../src/buildings/steam-buildings.ts",
  "../src/buildings/electric-buildings.ts",
  "../src/buildings/automation-buildings.ts",
  "../src/buildings/planetary-buildings.ts",
  "../src/buildings/starseed-buildings.ts",
  "../src/build-catalog/material-build-catalog.ts",
  "../src/build-catalog/frontier-build-catalog.ts",
  "../src/build-catalog/automation-build-catalog.ts",
  "../src/build-catalog/planetary-build-catalog.ts",
  "../src/build-catalog/starseed-build-catalog.ts",
  "../src/technologies/fireseed-technology-cost-progression-v1.ts",
  "../src/technologies/fireseed-current-speed-effects-v1.ts",
  "../src/technologies/frontier-current-executable-v1.ts",
  "../src/technologies/steam-current-executable-v2.ts",
  "../src/technologies/electric-current-executable-v1.ts",
  "../src/technologies/automation-current-executable-v1.ts",
  "../src/technologies/planetary-current-executable-v1.ts",
  "../src/technologies/starseed-current-executable-v1.ts",
  "../src/mvp/current-era-transitions.ts"
] as const;

describe("Content compatibility exit and public surface", () => {
  it("removes only the audited zero-consumer deep-import shells", () => {
    expect(RETIRED_COMPATIBILITY_PATHS).toHaveLength(42);
    for (const path of RETIRED_COMPATIBILITY_PATHS) {
      expect(existsSync(new URL(path, import.meta.url)), path).toBe(false);
    }
  });

  it("keeps the package surface closed to root and the explicit QA subpath", () => {
    const packageJson = JSON.parse(readFileSync(
      new URL("../package.json", import.meta.url),
      "utf8"
    )) as { readonly exports: Readonly<Record<string, string>> };
    expect(packageJson.exports).toEqual({
      ".": "./src/index.ts",
      "./qa/precision-splitter": "./src/qa/precision-splitter-content.ts"
    });
  });

  it("preserves every runtime public name except the approved Batch A alias", () => {
    const publicKeys = Object.keys(publicApi).sort();
    expect(publicKeys).toHaveLength(225);
    expect(hash(publicKeys)).toBe(
      "84511258ddf00636727987e6956b1494d542bdc93bf4648bbd44f3b384e73465"
    );
    expect("BATCH_A_ERA_CATALOG" in publicApi).toBe(false);
  });

  it("binds stable root names directly to owner and shared-domain objects", () => {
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
    expect(publicApi.FIRESEED_CURRENT_TECHNOLOGY_COSTS).toBe(
      FIRESEED_CURRENT_TECHNOLOGY_COSTS
    );
    expect(publicApi.FIRESEED_CURRENT_SPEED_EFFECTS).toBe(
      FIRESEED_CURRENT_SPEED_EFFECTS
    );
    expect(publicApi.FRONTIER_TECHNOLOGY_DEFINITIONS).toBe(
      FRONTIER_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.STEAM_TECHNOLOGY_DEFINITIONS).toBe(
      STEAM_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.ELECTRIC_TECHNOLOGY_DEFINITIONS).toBe(
      ELECTRIC_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.AUTOMATION_TECHNOLOGY_DEFINITIONS).toBe(
      AUTOMATION_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.PLANETARY_TECHNOLOGY_DEFINITIONS).toBe(
      PLANETARY_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.STARSEED_TECHNOLOGY_DEFINITIONS).toBe(
      STARSEED_TECHNOLOGY_DEFINITIONS
    );
    expect(publicApi.CURRENT_ERA_TRANSITION_GRAPH).toBe(
      CURRENT_ERA_TRANSITION_GRAPH
    );
    expect(publicApi.STEAM_ELECTRIC_BUILD_CATALOG_GROUPS).toBe(
      STEAM_ELECTRIC_BUILD_CATALOG_GROUPS
    );
    expect(publicApi.STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES).toBe(
      STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES
    );
  });
});

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
