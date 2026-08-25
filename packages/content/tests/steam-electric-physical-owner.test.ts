import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES,
  STEAM_ELECTRIC_BUILD_CATALOG_GROUPS
} from "../src/build-catalog/steam-electric-build-catalog";
import { STEAM_BUILDINGS as legacySteamBuildings } from "../src";
import { ELECTRIC_BUILDINGS as legacyElectricBuildings } from "../src";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  ELECTRIC_BUILD_CATALOG_ENTRIES,
  ELECTRIC_BUILD_CATALOG_GROUPS,
  ELECTRIC_ERA_BUILD_CATALOG
} from "../src/eras/electric/build-catalog";
import {
  ELECTRIC_BUILDINGS,
  ELECTRIC_ERA_BUILDINGS
} from "../src/eras/electric/buildings";
import { ELECTRIC_ERA_CONTENT_SLICE } from "../src/eras/electric";
import {
  ELECTRIC_ERA_ITEMS,
  ELECTRIC_ITEMS
} from "../src/eras/electric/items";
import {
  ELECTRIC_ERA_RECIPES,
  ELECTRIC_RECIPES
} from "../src/eras/electric/recipes";
import {
  ELECTRIC_ERA_RESOURCE_NODES,
  ELECTRIC_RESOURCE_NODES
} from "../src/eras/electric/resources";
import {
  STEAM_BUILD_CATALOG_ENTRIES,
  STEAM_BUILD_CATALOG_GROUPS,
  STEAM_ERA_BUILD_CATALOG
} from "../src/eras/steam/build-catalog";
import {
  STEAM_BUILDINGS,
  STEAM_ERA_BUILDINGS
} from "../src/eras/steam/buildings";
import { STEAM_ERA_CONTENT_SLICE } from "../src/eras/steam";
import { STEAM_ERA_ITEMS, STEAM_ITEMS } from "../src/eras/steam/items";
import {
  STEAM_ERA_RECIPES,
  STEAM_RECIPES
} from "../src/eras/steam/recipes";
import {
  STEAM_ERA_RESOURCE_NODES,
  STEAM_RESOURCE_NODES
} from "../src/eras/steam/resources";
import { ELECTRIC_ITEMS as legacyElectricItems } from "../src";
import { STEAM_ITEMS as legacySteamItems } from "../src";
import { ELECTRIC_RECIPES as legacyElectricRecipes } from "../src";
import { STEAM_RECIPES as legacySteamRecipes } from "../src";
import { ELECTRIC_RESOURCE_NODES as legacyElectricResourceNodes } from "../src";
import { STEAM_RESOURCE_NODES as legacySteamResourceNodes } from "../src";

describe("Steam and Electric physical era ownership", () => {
  it("keeps every stable public binding on its exact era owner", () => {
    expect(legacySteamItems).toBe(STEAM_ITEMS);
    expect(legacySteamResourceNodes).toBe(STEAM_RESOURCE_NODES);
    expect(legacySteamRecipes).toBe(STEAM_RECIPES);
    expect(legacySteamBuildings).toBe(STEAM_BUILDINGS);
    expect(legacyElectricItems).toBe(ELECTRIC_ITEMS);
    expect(legacyElectricResourceNodes).toBe(ELECTRIC_RESOURCE_NODES);
    expect(legacyElectricRecipes).toBe(ELECTRIC_RECIPES);
    expect(legacyElectricBuildings).toBe(ELECTRIC_BUILDINGS);

    expect(STEAM_ERA_ITEMS).toBe(STEAM_ITEMS);
    expect(STEAM_ERA_RESOURCE_NODES).toBe(STEAM_RESOURCE_NODES);
    expect(STEAM_ERA_RECIPES).toBe(STEAM_RECIPES);
    expect(STEAM_ERA_BUILDINGS).toBe(STEAM_BUILDINGS);
    expect(ELECTRIC_ERA_ITEMS).toBe(ELECTRIC_ITEMS);
    expect(ELECTRIC_ERA_RESOURCE_NODES).toBe(ELECTRIC_RESOURCE_NODES);
    expect(ELECTRIC_ERA_RECIPES).toBe(ELECTRIC_RECIPES);
    expect(ELECTRIC_ERA_BUILDINGS).toBe(ELECTRIC_BUILDINGS);
  });

  it("makes each slice and stable public API consume the physical owners", () => {
    expect(STEAM_ERA_CONTENT_SLICE.items).toBe(STEAM_ITEMS);
    expect(STEAM_ERA_CONTENT_SLICE.resourceNodes).toBe(STEAM_RESOURCE_NODES);
    expect(STEAM_ERA_CONTENT_SLICE.recipes).toBe(STEAM_RECIPES);
    expect(STEAM_ERA_CONTENT_SLICE.buildings).toBe(STEAM_BUILDINGS);
    expect(STEAM_ERA_CONTENT_SLICE.buildCatalog).toBe(
      STEAM_ERA_BUILD_CATALOG
    );
    expect(ELECTRIC_ERA_CONTENT_SLICE.items).toBe(ELECTRIC_ITEMS);
    expect(ELECTRIC_ERA_CONTENT_SLICE.resourceNodes).toBe(
      ELECTRIC_RESOURCE_NODES
    );
    expect(ELECTRIC_ERA_CONTENT_SLICE.recipes).toBe(ELECTRIC_RECIPES);
    expect(ELECTRIC_ERA_CONTENT_SLICE.buildings).toBe(ELECTRIC_BUILDINGS);
    expect(ELECTRIC_ERA_CONTENT_SLICE.buildCatalog).toBe(
      ELECTRIC_ERA_BUILD_CATALOG
    );

    expect(publicApi.STEAM_ITEMS).toBe(STEAM_ITEMS);
    expect(publicApi.STEAM_RESOURCE_NODES).toBe(STEAM_RESOURCE_NODES);
    expect(publicApi.STEAM_RECIPES).toBe(STEAM_RECIPES);
    expect(publicApi.STEAM_BUILDINGS).toBe(STEAM_BUILDINGS);
    expect(publicApi.ELECTRIC_ITEMS).toBe(ELECTRIC_ITEMS);
    expect(publicApi.ELECTRIC_RESOURCE_NODES).toBe(ELECTRIC_RESOURCE_NODES);
    expect(publicApi.ELECTRIC_RECIPES).toBe(ELECTRIC_RECIPES);
    expect(publicApi.ELECTRIC_BUILDINGS).toBe(ELECTRIC_BUILDINGS);
    expect(publicApi.STEAM_ERA_CONTENT_SLICE).toBe(
      STEAM_ERA_CONTENT_SLICE
    );
    expect(publicApi.ELECTRIC_ERA_CONTENT_SLICE).toBe(
      ELECTRIC_ERA_CONTENT_SLICE
    );
    expect(publicApi.STEAM_ELECTRIC_BUILD_CATALOG_GROUPS).toBe(
      STEAM_ELECTRIC_BUILD_CATALOG_GROUPS
    );
    expect(publicApi.STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES).toBe(
      STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES
    );
  });

  it("keeps the shared compatibility catalog as Steam then Electric identity-preserving composition", () => {
    expect(STEAM_ERA_BUILD_CATALOG.groups).toBe(
      STEAM_BUILD_CATALOG_GROUPS
    );
    expect(STEAM_ERA_BUILD_CATALOG.entries).toBe(
      STEAM_BUILD_CATALOG_ENTRIES
    );
    expect(ELECTRIC_ERA_BUILD_CATALOG.groups).toBe(
      ELECTRIC_BUILD_CATALOG_GROUPS
    );
    expect(ELECTRIC_ERA_BUILD_CATALOG.entries).toBe(
      ELECTRIC_BUILD_CATALOG_ENTRIES
    );
    expect(STEAM_ELECTRIC_BUILD_CATALOG_GROUPS).toEqual([
      ...STEAM_BUILD_CATALOG_GROUPS,
      ...ELECTRIC_BUILD_CATALOG_GROUPS
    ]);
    expect(STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES).toEqual([
      ...STEAM_BUILD_CATALOG_ENTRIES,
      ...ELECTRIC_BUILD_CATALOG_ENTRIES
    ]);
    expect(
      STEAM_ELECTRIC_BUILD_CATALOG_GROUPS.every((group, index) =>
        index < STEAM_BUILD_CATALOG_GROUPS.length
          ? group === STEAM_BUILD_CATALOG_GROUPS[index]
          : group === ELECTRIC_BUILD_CATALOG_GROUPS[
              index - STEAM_BUILD_CATALOG_GROUPS.length
            ]
      )
    ).toBe(true);
    expect(
      STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES.every((entry, index) =>
        index < STEAM_BUILD_CATALOG_ENTRIES.length
          ? entry === STEAM_BUILD_CATALOG_ENTRIES[index]
          : entry === ELECTRIC_BUILD_CATALOG_ENTRIES[
              index - STEAM_BUILD_CATALOG_ENTRIES.length
            ]
      )
    ).toBe(true);
    expect({
      groups: hash(STEAM_ELECTRIC_BUILD_CATALOG_GROUPS),
      entries: hash(STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES)
    }).toEqual({
      groups: "239773a4b41c72fb3470e5fce64631796494715260b9d337ebd592e7da2d2460",
      entries: "9b67409059ab09d5a00dafd78dabeecea94065f129257fef4caaadda5c3c4dd1"
    });
  });

  it("preserves all component counts, stable order, and bytes", () => {
    expect([
      STEAM_ITEMS.length,
      STEAM_RESOURCE_NODES.length,
      STEAM_BUILDINGS.length,
      STEAM_RECIPES.length,
      STEAM_BUILD_CATALOG_GROUPS.length,
      STEAM_BUILD_CATALOG_ENTRIES.length
    ]).toEqual([27, 6, 14, 25, 8, 14]);
    expect([
      ELECTRIC_ITEMS.length,
      ELECTRIC_RESOURCE_NODES.length,
      ELECTRIC_BUILDINGS.length,
      ELECTRIC_RECIPES.length,
      ELECTRIC_BUILD_CATALOG_GROUPS.length,
      ELECTRIC_BUILD_CATALOG_ENTRIES.length
    ]).toEqual([29, 6, 15, 24, 10, 15]);

    expect({
      steamItems: hash(STEAM_ITEMS),
      steamNodes: hash(STEAM_RESOURCE_NODES),
      steamBuildings: hash(STEAM_BUILDINGS),
      steamRecipes: hash(STEAM_RECIPES),
      steamGroups: hash(STEAM_BUILD_CATALOG_GROUPS),
      steamEntries: hash(STEAM_BUILD_CATALOG_ENTRIES),
      electricItems: hash(ELECTRIC_ITEMS),
      electricNodes: hash(ELECTRIC_RESOURCE_NODES),
      electricBuildings: hash(ELECTRIC_BUILDINGS),
      electricRecipes: hash(ELECTRIC_RECIPES),
      electricGroups: hash(ELECTRIC_BUILD_CATALOG_GROUPS),
      electricEntries: hash(ELECTRIC_BUILD_CATALOG_ENTRIES)
    }).toEqual({
      steamItems: "65ca5bfbbbc66d71f9787b5a481c989fba21d9a6e2a1a37c76349b7a3b4400dc",
      steamNodes: "32ac85b2b7c28094b36c47f3fbb54fcb0dfb24fa7893bca020d75f59a6363bdd",
      steamBuildings: "2c8b1dea2a146a82d38e0734686d6f594a2405eb1b44aca95decc37579583f94",
      steamRecipes: "607140131c0d2b4aa15797e517862d74a4059a13050c7690d91a49bacca4e493",
      steamGroups: "85bffe9b40bf8dee771d6526c3a7a0323cc3a38196a0a08c2f48eccf3e52df02",
      steamEntries: "e987c736d6471da5ad2355e6d2d28c32b53ede5a124d10d30678956b406354ce",
      electricItems: "9a35947cc0ba0f42d0ed061b336ba347ec5b1a1f796a36bb2721f77d94fbb2c0",
      electricNodes: "57d3d2b61c48c18973a95d957d2263dc2206f1e9a5cee6a4b42c1e9c5e62e7aa",
      electricBuildings: "82f5590c9dc7ed284bea97915c828d54968bfd40535746a513861990aa954c28",
      electricRecipes: "de00be8ba94a8e108c360c0c44b6b44e091940f64eeacc27f0e166a7eb1e3549",
      electricGroups: "d3b9291411da5c6a5699b61bfce8b567529a0853cf67bbf84ed4f29ad5d54a25",
      electricEntries: "b5177689e0c995882d6b1278dd9430b25e9f5c0a897b92c42875503a49d714b8"
    });
  });

  it("preserves publication boundaries, world slices, transitions, manifests, and root bytes", () => {
    const steamBoundary =
      STEAM_ERA_CONTENT_SLICE.technologies.publicationBoundary;
    const electricBoundary =
      ELECTRIC_ERA_CONTENT_SLICE.technologies.publicationBoundary;
    expect([
      steamBoundary.currentExecutableTechnologyIds.length,
      steamBoundary.roadmapVisibleTechnologyIds.length,
      steamBoundary.holdTechnologyIds.length
    ]).toEqual([20, 1, 7]);
    expect([
      electricBoundary.currentExecutableTechnologyIds.length,
      electricBoundary.roadmapVisibleTechnologyIds.length,
      electricBoundary.holdTechnologyIds.length
    ]).toEqual([19, 1, 8]);
    expect(steamBoundary.runtimePublishedTechnologyIds).toEqual(
      steamBoundary.currentExecutableTechnologyIds
    );
    expect(electricBoundary.runtimePublishedTechnologyIds).toEqual(
      electricBoundary.currentExecutableTechnologyIds
    );

    expect(STEAM_ERA_CONTENT_SLICE.transition?.definition).toMatchObject({
      transitionId: "era-transition.frontier-to-steam-v1",
      fromEraId: "era.frontier",
      toEraId: "era.steam"
    });
    expect(ELECTRIC_ERA_CONTENT_SLICE.transition?.definition).toMatchObject({
      transitionId: "era-transition.steam-to-electric-v1",
      fromEraId: "era.steam",
      toEraId: "era.electric"
    });
    expect(STEAM_ERA_CONTENT_SLICE.referenceManifest.references).toBe(
      STEAM_ERA_CONTENT_SLICE.externalReferences
    );
    expect(ELECTRIC_ERA_CONTENT_SLICE.referenceManifest.references).toBe(
      ELECTRIC_ERA_CONTENT_SLICE.externalReferences
    );

    expect({
      steamWorld: hash(STEAM_ERA_CONTENT_SLICE.worldSlice),
      steamManifest: hash(STEAM_ERA_CONTENT_SLICE.referenceManifest),
      steamTransition: hash(STEAM_ERA_CONTENT_SLICE.transition?.definition),
      electricWorld: hash(ELECTRIC_ERA_CONTENT_SLICE.worldSlice),
      electricManifest: hash(ELECTRIC_ERA_CONTENT_SLICE.referenceManifest),
      electricTransition: hash(
        ELECTRIC_ERA_CONTENT_SLICE.transition?.definition
      ),
      currentEraCatalog: hash(CURRENT_ERA_CATALOG),
      contentCatalog: hash(CONTENT_CATALOG),
      simulationContent: hash(SIMULATION_CONTENT)
    }).toEqual({
      steamWorld: "33e01b2627392049a0324c1be69632354524a402de5f82e8f4c5ef44f4baa65e",
      steamManifest: "ac6dcbcf1bef50f182dad23dcd1f110c1c9c1dce77b974c8174e7450ca5a7e6c",
      steamTransition: "e6104783d88bb26bbef09afbeb903bc7b480dd484b6857a32a75bb2df39f3f4b",
      electricWorld: "9d75694e58edeb35d8261f820867c07f1227b1274ad6751b13e38ed995d6d965",
      electricManifest: "e732351d920ba237903c706d55baac9c43c362e9c61dd7f36822c5ea892bbc36",
      electricTransition: "8207fa2eb6870a2771db99f0acd8277f79ce365334d48f841da536f669230b3b",
      currentEraCatalog: "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16",
      contentCatalog: "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07",
      simulationContent: "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    });
  });

  it("keeps cross-era references explicit and validator behavior fail-closed", () => {
    const steamReferencedItemIds = referencedItemIds(
      STEAM_ERA_CONTENT_SLICE
    );
    const electricReferencedItemIds = referencedItemIds(
      ELECTRIC_ERA_CONTENT_SLICE
    );
    for (const itemId of STEAM_ERA_CONTENT_SLICE.externalReferences.itemIds) {
      expect(steamReferencedItemIds.has(itemId)).toBe(true);
    }
    for (const itemId of ELECTRIC_ERA_CONTENT_SLICE.externalReferences
      .itemIds) {
      expect(electricReferencedItemIds.has(itemId)).toBe(true);
    }

    expect(validateEraSlice(STEAM_ERA_CONTENT_SLICE)).toBe(
      STEAM_ERA_CONTENT_SLICE
    );
    expect(validateEraSlice(ELECTRIC_ERA_CONTENT_SLICE)).toBe(
      ELECTRIC_ERA_CONTENT_SLICE
    );
    expect(() => validateEraSlice({
      ...STEAM_ERA_CONTENT_SLICE,
      items: [...STEAM_ITEMS, STEAM_ITEMS[0]!]
    })).toThrow("era items duplicates item.steam.tar-sand");
    expect(() => validateEraSlice({
      ...ELECTRIC_ERA_CONTENT_SLICE,
      items: [...ELECTRIC_ITEMS, ELECTRIC_ITEMS[0]!]
    })).toThrow("era items duplicates item.electric.zinc-ore");
  });

  it("keeps the retained shared path as a thin composer", () => {
    const sharedCatalogSource = source(
      "../src/build-catalog/steam-electric-build-catalog.ts"
    );
    expect(sharedCatalogSource).toContain(
      'from "../eras/steam/build-catalog"'
    );
    expect(sharedCatalogSource).toContain(
      'from "../eras/electric/build-catalog"'
    );
    expect(sharedCatalogSource).toContain("...STEAM_BUILD_CATALOG_GROUPS");
    expect(sharedCatalogSource).toContain(
      "...ELECTRIC_BUILD_CATALOG_GROUPS"
    );
    expect(sharedCatalogSource).toContain("...STEAM_BUILD_CATALOG_ENTRIES");
    expect(sharedCatalogSource).toContain(
      "...ELECTRIC_BUILD_CATALOG_ENTRIES"
    );
    expect(sharedCatalogSource).not.toContain("build-group.");
    expect(sharedCatalogSource).not.toContain("building.steam.");
    expect(sharedCatalogSource).not.toContain("building.electric.");
    expect(sharedCatalogSource).not.toContain("export default");
  });

  it("uses local era ownership without compatibility back-references", () => {
    for (const era of ["steam", "electric"] as const) {
      const indexSource = source(`../src/eras/${era}/index.ts`);
      const worldSliceSource = source(`../src/eras/${era}/world-slice.ts`);
      expect(indexSource).toContain('from "./items"');
      expect(indexSource).toContain('from "./resources"');
      expect(indexSource).toContain('from "./recipes"');
      expect(indexSource).toContain('from "./buildings"');
      expect(indexSource).toContain('from "./build-catalog"');
      expect(worldSliceSource).toContain('from "./resources"');

      for (const ownerFile of [
        "items",
        "resources",
        "recipes",
        "buildings",
        "build-catalog",
        "world-slice",
        "index"
      ]) {
        const ownerSource = source(`../src/eras/${era}/${ownerFile}.ts`);
        expect(ownerSource).not.toContain(`../../items/${era}-materials`);
        expect(ownerSource).not.toContain(`../../resources/${era}-nodes`);
        expect(ownerSource).not.toContain(`../../recipes/${era}-recipes`);
        expect(ownerSource).not.toContain(`../../buildings/${era}-buildings`);
        expect(ownerSource).not.toContain(
          "../../build-catalog/steam-electric-build-catalog"
        );
      }
    }
  });
});

function referencedItemIds(
  slice: typeof STEAM_ERA_CONTENT_SLICE | typeof ELECTRIC_ERA_CONTENT_SLICE
): Set<string> {
  return new Set([
    ...slice.recipes.flatMap(({ input, output }) =>
      [...input, ...output].map(({ itemId }) => itemId)
    ),
    ...slice.buildings.flatMap(({ buildCost, ports }) => [
      ...(buildCost ?? []).map(({ itemId }) => itemId),
      ...ports.flatMap(({ acceptsItemIds }) => acceptsItemIds)
    ]),
    ...slice.resourceNodes.map(({ outputItemId }) => outputItemId),
    ...(slice.transition?.definition.automaticFacts.flatMap((fact) =>
      fact.kind === "headquarters.delivery-total" ? [fact.itemId] : []
    ) ?? []),
    ...slice.technologies.pathNodes.flatMap(({ grants, materialCosts }) => [
      ...materialCosts.map(({ itemId }) => itemId),
      ...grants.itemIds
    ])
  ]);
}

function source(path: string): string {
  return readFileSync(new URL(path, import.meta.url), "utf8");
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
