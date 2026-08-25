import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { MATERIAL_BUILD_CATALOG_CATEGORIES } from "../src/catalog/build-catalog-taxonomy";
import {
  STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES,
  STEAM_ELECTRIC_BUILD_CATALOG_GROUPS
} from "../src/build-catalog/steam-electric-build-catalog";
import { composeEraCatalog } from "../src/catalog/compose-era-catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  CONTENT_CATALOG,
  SIMULATION_CONTENT
} from "../src/catalog";
import { CURRENT_ERA_TRANSITIONS } from "../src/civilization/current-era-transitions";
import { ELECTRIC_ERA_CONTENT_SLICE } from "../src/eras/electric";
import { FIRESEED_ERA_CONTENT_SLICE } from "../src/eras/fireseed";
import { FRONTIER_ERA_CONTENT_SLICE } from "../src/eras/frontier";
import { STEAM_ERA_CONTENT_SLICE } from "../src/eras/steam";
import {
  FIRESEED_ERA_BUILDINGS as MATERIAL_BUILDINGS
} from "../src/eras/fireseed/buildings";
import {
  FIRESEED_ERA_ITEMS as FIVE_RESOURCE_ITEMS
} from "../src/eras/fireseed/items";
import {
  FIRESEED_ERA_RECIPES as MATERIAL_RECIPES
} from "../src/eras/fireseed/recipes";
import {
  FIRESEED_ERA_RESOURCE_NODES as FIVE_RESOURCE_NODES
} from "../src/eras/fireseed/resources";
import { FRONTIER_BUILDINGS } from "../src/eras/frontier/buildings";
import { FRONTIER_ITEMS } from "../src/eras/frontier/items";
import { FRONTIER_RECIPES } from "../src/eras/frontier/recipes";
import { FRONTIER_RESOURCE_NODES } from "../src/eras/frontier/resources";
import { STEAM_BUILDINGS } from "../src/eras/steam/buildings";
import { STEAM_ITEMS } from "../src/eras/steam/items";
import { STEAM_RECIPES } from "../src/eras/steam/recipes";
import { STEAM_RESOURCE_NODES } from "../src/eras/steam/resources";
import { ELECTRIC_BUILDINGS } from "../src/eras/electric/buildings";
import { ELECTRIC_ITEMS } from "../src/eras/electric/items";
import { ELECTRIC_RECIPES } from "../src/eras/electric/recipes";
import { ELECTRIC_RESOURCE_NODES } from "../src/eras/electric/resources";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../src/resources/material-distribution";

const SLICES = [
  FIRESEED_ERA_CONTENT_SLICE,
  FRONTIER_ERA_CONTENT_SLICE,
  STEAM_ERA_CONTENT_SLICE,
  ELECTRIC_ERA_CONTENT_SLICE
] as const;

const BATCH_A_ERA_CATALOG = composeEraCatalog(SLICES);

describe("Phase 5 Batch A era content slices", () => {
  it("composes in registry order and preserves the root Catalog bytes", () => {
    expect(BATCH_A_ERA_CATALOG.registry.orderedEraIds).toEqual([
      "era.fireseed",
      "era.frontier",
      "era.steam",
      "era.electric"
    ]);
    expect(hash(CONTENT_CATALOG)).toBe(
      "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07"
    );
    expect(hash(SIMULATION_CONTENT)).toBe(
      "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    );

    const composedFromUnorderedInput = composeEraCatalog([
      ELECTRIC_ERA_CONTENT_SLICE,
      FIRESEED_ERA_CONTENT_SLICE,
      STEAM_ERA_CONTENT_SLICE,
      FRONTIER_ERA_CONTENT_SLICE
    ]);
    expect(composedFromUnorderedInput.slices).toEqual(SLICES);
    expect(hash(composedFromUnorderedInput.items)).toBe(
      hash(BATCH_A_ERA_CATALOG.items)
    );
  });

  it("reuses every authoritative data object without copying definitions", () => {
    expect(FIRESEED_ERA_CONTENT_SLICE.items).toBe(FIVE_RESOURCE_ITEMS);
    expect(FRONTIER_ERA_CONTENT_SLICE.items).toBe(FRONTIER_ITEMS);
    expect(STEAM_ERA_CONTENT_SLICE.items).toBe(STEAM_ITEMS);
    expect(ELECTRIC_ERA_CONTENT_SLICE.items).toBe(ELECTRIC_ITEMS);

    expect(FIRESEED_ERA_CONTENT_SLICE.resourceNodes).toBe(FIVE_RESOURCE_NODES);
    expect(FRONTIER_ERA_CONTENT_SLICE.resourceNodes).toBe(
      FRONTIER_RESOURCE_NODES
    );
    expect(STEAM_ERA_CONTENT_SLICE.resourceNodes).toBe(STEAM_RESOURCE_NODES);
    expect(ELECTRIC_ERA_CONTENT_SLICE.resourceNodes).toBe(
      ELECTRIC_RESOURCE_NODES
    );

    expect(FIRESEED_ERA_CONTENT_SLICE.buildings).toBe(MATERIAL_BUILDINGS);
    expect(FRONTIER_ERA_CONTENT_SLICE.buildings).toBe(FRONTIER_BUILDINGS);
    expect(STEAM_ERA_CONTENT_SLICE.buildings).toBe(STEAM_BUILDINGS);
    expect(ELECTRIC_ERA_CONTENT_SLICE.buildings).toBe(ELECTRIC_BUILDINGS);

    expect(FIRESEED_ERA_CONTENT_SLICE.recipes).toBe(MATERIAL_RECIPES);
    expect(FRONTIER_ERA_CONTENT_SLICE.recipes).toBe(FRONTIER_RECIPES);
    expect(STEAM_ERA_CONTENT_SLICE.recipes).toBe(STEAM_RECIPES);
    expect(ELECTRIC_ERA_CONTENT_SLICE.recipes).toBe(ELECTRIC_RECIPES);

    const legacyItems = [
      ...FIVE_RESOURCE_ITEMS,
      ...FRONTIER_ITEMS,
      ...STEAM_ITEMS,
      ...ELECTRIC_ITEMS
    ];
    expect(
      BATCH_A_ERA_CATALOG.items.every(
        (item, index) => item === legacyItems[index]
      )
    ).toBe(true);
    expect(
      CONTENT_CATALOG.items.slice(0, legacyItems.length).every(
        (item, index) => item === legacyItems[index]
      )
    ).toBe(true);
  });

  it("projects the shared Steam/Electric build catalog without ID inference", () => {
    const steamBuildingIds = new Set(STEAM_BUILDINGS.map(({ id }) => id));
    const electricBuildingIds = new Set(ELECTRIC_BUILDINGS.map(({ id }) => id));
    const steamEntries = STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES.filter(
      ({ buildingId }) => steamBuildingIds.has(buildingId)
    );
    const electricEntries = STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES.filter(
      ({ buildingId }) => electricBuildingIds.has(buildingId)
    );
    expect(STEAM_ERA_CONTENT_SLICE.buildCatalog.entries).toEqual(steamEntries);
    expect(ELECTRIC_ERA_CONTENT_SLICE.buildCatalog.entries).toEqual(
      electricEntries
    );
    expect(
      [...STEAM_ERA_CONTENT_SLICE.buildCatalog.groups,
       ...ELECTRIC_ERA_CONTENT_SLICE.buildCatalog.groups]
    ).toEqual(STEAM_ELECTRIC_BUILD_CATALOG_GROUPS);
    expect(BATCH_A_ERA_CATALOG.buildCatalogCategories).toEqual(
      MATERIAL_BUILD_CATALOG_CATEGORIES
    );
    expect(BATCH_A_ERA_CATALOG.buildCatalogCategories).toBe(
      MATERIAL_BUILD_CATALOG_CATEGORIES
    );
  });

  it("projects exact incoming transitions and deterministic world slices", () => {
    expect(FIRESEED_ERA_CONTENT_SLICE.transition).toBeNull();
    for (let index = 1; index < SLICES.length; index += 1) {
      expect(SLICES[index]?.transition?.definition).toBe(
        CURRENT_ERA_TRANSITIONS[index - 1]?.definition
      );
    }
    for (const slice of SLICES) {
      const resourceNodeIds = new Set(
        slice.resourceNodes.map(({ id }) => id)
      );
      expect(slice.worldSlice.fixedPlacements).toEqual(
        MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
          ({ resourceNodeId }) => resourceNodeIds.has(resourceNodeId)
        )
      );
      expect(slice.worldSlice.generatedResourceNodeIds).toEqual(
        MATERIAL_RESOURCE_DISTRIBUTION.generatedResourceNodeIds.filter(
          (resourceNodeId) => resourceNodeIds.has(resourceNodeId)
        )
      );
    }
  });

  it("enforces CURRENT/HOLD publication and manifest compatibility", () => {
    const expectedTierCounts = [
      [8, 13, 0],
      [21, 0, 7],
      [20, 1, 7],
      [19, 1, 8]
    ];
    for (const [index, slice] of SLICES.entries()) {
      expect(validateEraSlice(slice)).toBe(slice);
      expect(slice.referenceManifest.references).toBe(
        slice.externalReferences
      );
      const boundary = slice.technologies.publicationBoundary;
      expect([
        boundary.currentExecutableTechnologyIds.length,
        boundary.roadmapVisibleTechnologyIds.length,
        boundary.holdTechnologyIds.length
      ]).toEqual(expectedTierCounts[index]);
      expect(boundary.runtimePublishedTechnologyIds).toEqual(
        boundary.currentExecutableTechnologyIds
      );
    }

    const heldTechnologyId =
      FRONTIER_ERA_CONTENT_SLICE.technologies.publicationBoundary
        .holdTechnologyIds[0]!;
    expect(() => validateEraSlice({
      ...FRONTIER_ERA_CONTENT_SLICE,
      technologies: {
        ...FRONTIER_ERA_CONTENT_SLICE.technologies,
        publicationBoundary: {
          ...FRONTIER_ERA_CONTENT_SLICE.technologies.publicationBoundary,
          runtimePublishedTechnologyIds: [
            ...FRONTIER_ERA_CONTENT_SLICE.technologies.publicationBoundary
              .runtimePublishedTechnologyIds,
            heldTechnologyId
          ]
        }
      }
    })).toThrow("publication boundary differs");
  });

  it("fails closed when a prefix omits runtime cross-era dependencies", () => {
    expect(() => composeEraCatalog([
      FIRESEED_ERA_CONTENT_SLICE
    ])).toThrow("runtime itemIds reference does not resolve");
  });

  it("fails closed on technology, build catalog, and world reference drift", () => {
    const technology = FIRESEED_ERA_CONTENT_SLICE.technologies.pathNodes.find(
      ({ prerequisiteIds }) => prerequisiteIds.length > 0
    )!;
    const missingPrerequisiteId =
      "technology.test.missing-prerequisite" as const;
    expect(() => validateEraSlice({
      ...FIRESEED_ERA_CONTENT_SLICE,
      technologies: {
        ...FIRESEED_ERA_CONTENT_SLICE.technologies,
        pathNodes: FIRESEED_ERA_CONTENT_SLICE.technologies.pathNodes.map(
          (node) => node === technology
            ? { ...node, prerequisiteIds: [missingPrerequisiteId] }
            : node
        ),
        researchDefinitions:
          FIRESEED_ERA_CONTENT_SLICE.technologies.researchDefinitions.map(
            (definition) => definition.id === technology.technologyId
              ? { ...definition, prerequisiteIds: [missingPrerequisiteId] }
              : definition
          )
      }
    })).toThrow("undeclared technologyIds ID");

    expect(() => validateEraSlice({
      ...STEAM_ERA_CONTENT_SLICE,
      buildCatalog: {
        ...STEAM_ERA_CONTENT_SLICE.buildCatalog,
        entries: STEAM_ERA_CONTENT_SLICE.buildCatalog.entries.map(
          (entry, index) => index === 0
            ? { ...entry, groupId: "build-group.test.missing" }
            : entry
        )
      }
    })).toThrow("undeclared buildCatalogGroupIds ID");

    expect(() => validateEraSlice({
      ...FIRESEED_ERA_CONTENT_SLICE,
      worldSlice: {
        ...FIRESEED_ERA_CONTENT_SLICE.worldSlice,
        fixedPlacements: [
          {
            ...FIRESEED_ERA_CONTENT_SLICE.worldSlice.fixedPlacements[0]!,
            resourceNodeId: "resource-node.steam.tar-sand"
          }
        ]
      }
    })).toThrow("Era world slice references unknown");
  });
});

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
