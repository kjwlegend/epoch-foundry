import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import * as publicApi from "../src";
import {
  AUTOMATION_BUILD_CATALOG_ENTRIES,
  AUTOMATION_BUILD_CATALOG_GROUPS
} from "../src/eras/automation/build-catalog";
import {
  PLANETARY_BUILD_CATALOG_ENTRIES,
  PLANETARY_BUILD_CATALOG_GROUPS
} from "../src/eras/planetary/build-catalog";
import {
  STARSEED_BUILD_CATALOG_ENTRIES,
  STARSEED_BUILD_CATALOG_GROUPS
} from "../src/eras/starseed/build-catalog";
import { AUTOMATION_BUILDINGS } from "../src/eras/automation/buildings";
import { PLANETARY_BUILDINGS } from "../src/eras/planetary/buildings";
import { STARSEED_BUILDINGS } from "../src/eras/starseed/buildings";
import { composeEraCatalog } from "../src/catalog/compose-era-catalog";
import type { EraContentSlice } from "../src/catalog/era-content-slice";
import { CURRENT_ERA_IDS, CURRENT_ERA_REGISTRY } from "../src/catalog/era-registry";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import {
  CONTENT_CATALOG,
  CURRENT_ERA_CATALOG,
  CURRENT_ERA_CONTENT_SLICES,
  SIMULATION_CONTENT
} from "../src/catalog";
import {
  CURRENT_ERA_TRANSITIONS,
  currentEraTransitionFrom
} from "../src/civilization/current-era-transitions";
import { AUTOMATION_ERA_CONTENT_SLICE } from "../src/eras/automation";
import { PLANETARY_ERA_CONTENT_SLICE } from "../src/eras/planetary";
import { STARSEED_ERA_CONTENT_SLICE } from "../src/eras/starseed";
import { AUTOMATION_ITEMS } from "../src/eras/automation/items";
import { PLANETARY_ITEMS } from "../src/eras/planetary/items";
import { STARSEED_ITEMS } from "../src/eras/starseed/items";
import { AUTOMATION_RECIPES } from "../src/eras/automation/recipes";
import { PLANETARY_RECIPES } from "../src/eras/planetary/recipes";
import { STARSEED_RECIPES } from "../src/eras/starseed/recipes";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../src/resources/material-distribution";
import { AUTOMATION_RESOURCE_NODES } from "../src/eras/automation/resources";
import { PLANETARY_RESOURCE_NODES } from "../src/eras/planetary/resources";
import { STARSEED_RESOURCE_NODES } from "../src/eras/starseed/resources";

const BATCH_B_SLICES = [
  AUTOMATION_ERA_CONTENT_SLICE,
  PLANETARY_ERA_CONTENT_SLICE,
  STARSEED_ERA_CONTENT_SLICE
] as const;

describe("Phase 5 Batch B complete seven-era composition", () => {
  it("composes all seven slices from the current ordered registry", () => {
    expect(CURRENT_ERA_CONTENT_SLICES.map(({ era }) => era.id)).toEqual(
      CURRENT_ERA_IDS
    );
    expect(CURRENT_ERA_CATALOG.registry.orderedEraIds).toEqual(
      CURRENT_ERA_IDS
    );
    expect(CURRENT_ERA_CATALOG.slices).toEqual(CURRENT_ERA_CONTENT_SLICES);
    expect(CURRENT_ERA_CATALOG.registry.entries.every(
      (definition, index) => definition === CURRENT_ERA_REGISTRY.entries[index]
    )).toBe(true);
    expect(composeEraCatalog([
      ...CURRENT_ERA_CONTENT_SLICES.slice().reverse()
    ]).slices).toEqual(CURRENT_ERA_CONTENT_SLICES);
  });

  it("keeps root Catalog and Simulation bytes exactly equivalent", () => {
    expect(hash(CONTENT_CATALOG)).toBe(
      "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07"
    );
    expect(hash(SIMULATION_CONTENT)).toBe(
      "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    );
    expect(hash(CURRENT_ERA_CATALOG)).toBe(
      "d0f70eb99ea44da45d88a200feeeffab3d811416471da7111f9cd29c34406d16"
    );
    expect(CONTENT_CATALOG.items).toBe(CURRENT_ERA_CATALOG.items);
    expect(CONTENT_CATALOG.resourceNodes).toBe(
      CURRENT_ERA_CATALOG.resourceNodes
    );
    expect(CONTENT_CATALOG.buildings).toBe(CURRENT_ERA_CATALOG.buildings);
    expect(CONTENT_CATALOG.recipes).toBe(CURRENT_ERA_CATALOG.recipes);
    expect(CONTENT_CATALOG.buildCatalogGroups).toBe(
      CURRENT_ERA_CATALOG.buildCatalogGroups
    );
    expect(CONTENT_CATALOG.buildCatalogEntries).toBe(
      CURRENT_ERA_CATALOG.buildCatalogEntries
    );
  });

  it("reuses every Batch B authority object with exact component hashes", () => {
    expect(AUTOMATION_ERA_CONTENT_SLICE.items).toBe(AUTOMATION_ITEMS);
    expect(PLANETARY_ERA_CONTENT_SLICE.items).toBe(PLANETARY_ITEMS);
    expect(STARSEED_ERA_CONTENT_SLICE.items).toBe(STARSEED_ITEMS);
    expect(AUTOMATION_ERA_CONTENT_SLICE.resourceNodes).toBe(
      AUTOMATION_RESOURCE_NODES
    );
    expect(PLANETARY_ERA_CONTENT_SLICE.resourceNodes).toBe(
      PLANETARY_RESOURCE_NODES
    );
    expect(STARSEED_ERA_CONTENT_SLICE.resourceNodes).toBe(
      STARSEED_RESOURCE_NODES
    );
    expect(AUTOMATION_ERA_CONTENT_SLICE.buildings).toBe(AUTOMATION_BUILDINGS);
    expect(PLANETARY_ERA_CONTENT_SLICE.buildings).toBe(PLANETARY_BUILDINGS);
    expect(STARSEED_ERA_CONTENT_SLICE.buildings).toBe(STARSEED_BUILDINGS);
    expect(AUTOMATION_ERA_CONTENT_SLICE.recipes).toBe(AUTOMATION_RECIPES);
    expect(PLANETARY_ERA_CONTENT_SLICE.recipes).toBe(PLANETARY_RECIPES);
    expect(STARSEED_ERA_CONTENT_SLICE.recipes).toBe(STARSEED_RECIPES);

    expect(componentHashes(AUTOMATION_ERA_CONTENT_SLICE)).toEqual({
      items: "ee13db3c3405e415de9047429276fbfadd08f65992dc55d732dce19944ce65f3",
      resourceNodes: "d3ac2bb04d791bbe5035f49b457d7b5262345ce09e64451e6be5c085703f756a",
      buildings: "ae9d810f51ed50b4953b0ed63bff79ac14a2a193bd34773bcd3729ab39cdc5c2",
      recipes: "db0f242a472358fc549c91b733cf0fa67a93ea3650690a1f772dadb44805526b"
    });
    expect(componentHashes(PLANETARY_ERA_CONTENT_SLICE)).toEqual({
      items: "80dd5c29910c8c02879a1c64b643069f6bd01f3ab00c0dcdba2e8471d2efad7d",
      resourceNodes: "3d0eae0124c2b4f34a9db746fd01e4d200581d9ba37c3111fb2be888562e1f45",
      buildings: "65a01af507527c09cd48f05eaa6a5dd722b74d2143f29ffaf3df86561a4a0060",
      recipes: "ed8d9d6539123fb1b619bac15b7e8cfa351252a4502f47412fc6055784bcec17"
    });
    expect(componentHashes(STARSEED_ERA_CONTENT_SLICE)).toEqual({
      items: "bda40b01bf67cf7d6b960b958a1f10badf8aad50d9e42d76438bc333cf492450",
      resourceNodes: "eee1c01bdf07c3c6662de152f58be7e715ec9afcc930c802ee888d60f18c9159",
      buildings: "865819cb602bab672d47638c2cebd72036cdf66c731fceac239f69c7d9d373bb",
      recipes: "01f45d67d63d1ea1ee4d00096bbfe191b65a8337a7569602f8c5eb6174807f41"
    });
  });

  it("preserves the exact three build-catalog authorities", () => {
    expect(AUTOMATION_ERA_CONTENT_SLICE.buildCatalog.groups).toBe(
      AUTOMATION_BUILD_CATALOG_GROUPS
    );
    expect(AUTOMATION_ERA_CONTENT_SLICE.buildCatalog.entries).toBe(
      AUTOMATION_BUILD_CATALOG_ENTRIES
    );
    expect(PLANETARY_ERA_CONTENT_SLICE.buildCatalog.groups).toBe(
      PLANETARY_BUILD_CATALOG_GROUPS
    );
    expect(PLANETARY_ERA_CONTENT_SLICE.buildCatalog.entries).toBe(
      PLANETARY_BUILD_CATALOG_ENTRIES
    );
    expect(STARSEED_ERA_CONTENT_SLICE.buildCatalog.groups).toBe(
      STARSEED_BUILD_CATALOG_GROUPS
    );
    expect(STARSEED_ERA_CONTENT_SLICE.buildCatalog.entries).toBe(
      STARSEED_BUILD_CATALOG_ENTRIES
    );
  });

  it("models the final three incoming transitions and terminal Starseed", () => {
    for (let index = 4; index < CURRENT_ERA_CONTENT_SLICES.length; index += 1) {
      expect(CURRENT_ERA_CONTENT_SLICES[index]?.transition?.definition).toBe(
        CURRENT_ERA_TRANSITIONS[index - 1]?.definition
      );
    }
    expect(CURRENT_ERA_CATALOG.transitions).toHaveLength(6);
    expect(STARSEED_ERA_CONTENT_SLICE.era.nextEraId).toBeNull();
    expect(currentEraTransitionFrom("era.starseed")).toBeNull();
  });

  it("validates world slices and CURRENT/ROADMAP/HOLD publication boundaries", () => {
    const tierCounts = [
      [18, 2, 8],
      [18, 0, 10],
      [20, 0, 8]
    ];
    for (const [index, slice] of BATCH_B_SLICES.entries()) {
      expect(validateEraSlice(slice)).toBe(slice);
      expect(slice.referenceManifest.references).toBe(
        slice.externalReferences
      );
      const boundary = slice.technologies.publicationBoundary;
      expect([
        boundary.currentExecutableTechnologyIds.length,
        boundary.roadmapVisibleTechnologyIds.length,
        boundary.holdTechnologyIds.length
      ]).toEqual(tierCounts[index]);
      expect(boundary.runtimePublishedTechnologyIds).toEqual(
        boundary.currentExecutableTechnologyIds
      );

      const nodeIds = new Set(slice.resourceNodes.map(({ id }) => id));
      expect(slice.worldSlice.fixedPlacements).toEqual(
        MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
          ({ resourceNodeId }) => nodeIds.has(resourceNodeId)
        )
      );
    }
  });

  it("keeps withheld definition references out of runtime Content", () => {
    const runtimeIds = {
      itemIds: new Set(CONTENT_CATALOG.items.map(({ id }) => id)),
      buildingIds: new Set(CONTENT_CATALOG.buildings.map(({ id }) => id)),
      recipeIds: new Set(CONTENT_CATALOG.recipes.map(({ id }) => id))
    };
    for (const slice of BATCH_B_SLICES) {
      const deferred = slice.referenceManifest.deferredByPublicationBoundary;
      for (const family of ["itemIds", "buildingIds", "recipeIds"] as const) {
        const knownRuntimeIds: ReadonlySet<string> = runtimeIds[family];
        for (const id of deferred[family]) {
          expect(knownRuntimeIds.has(id)).toBe(false);
        }
      }
      for (const heldId of slice.technologies.publicationBoundary
        .holdTechnologyIds) {
        expect(slice.technologies.pathNodes.find(
          ({ technologyId }) => technologyId === heldId
        )?.runtimePublicationAllowed).toBe(false);
      }
    }
  });

  it("rejects a runtime prerequisite that targets local HOLD technology", () => {
    const currentTechnology =
      AUTOMATION_ERA_CONTENT_SLICE.technologies.pathNodes.find(
        ({ runtimePublicationAllowed }) => runtimePublicationAllowed
      )!;
    const heldTechnologyId =
      AUTOMATION_ERA_CONTENT_SLICE.technologies.publicationBoundary
        .holdTechnologyIds[0]!;
    expect(() => validateEraSlice({
      ...AUTOMATION_ERA_CONTENT_SLICE,
      technologies: {
        ...AUTOMATION_ERA_CONTENT_SLICE.technologies,
        pathNodes: AUTOMATION_ERA_CONTENT_SLICE.technologies.pathNodes.map(
          (node) => node === currentTechnology
            ? { ...node, prerequisiteIds: [heldTechnologyId] }
            : node
        ),
        researchDefinitions:
          AUTOMATION_ERA_CONTENT_SLICE.technologies.researchDefinitions.map(
            (definition) => definition.id === currentTechnology.technologyId
              ? { ...definition, prerequisiteIds: [heldTechnologyId] }
              : definition
          )
      }
    })).toThrow("references non-runtime technology ID");
  });

  it("publishes the new slices through the stable package API", () => {
    expect(publicApi.AUTOMATION_ERA_CONTENT_SLICE).toBe(
      AUTOMATION_ERA_CONTENT_SLICE
    );
    expect(publicApi.PLANETARY_ERA_CONTENT_SLICE).toBe(
      PLANETARY_ERA_CONTENT_SLICE
    );
    expect(publicApi.STARSEED_ERA_CONTENT_SLICE).toBe(
      STARSEED_ERA_CONTENT_SLICE
    );
    expect(publicApi.CURRENT_ERA_CATALOG).toBe(CURRENT_ERA_CATALOG);
  });
});

function componentHashes(slice: EraContentSlice): {
  readonly items: string;
  readonly resourceNodes: string;
  readonly buildings: string;
  readonly recipes: string;
} {
  return {
    items: hash(slice.items),
    resourceNodes: hash(slice.resourceNodes),
    buildings: hash(slice.buildings),
    recipes: hash(slice.recipes)
  };
}

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
