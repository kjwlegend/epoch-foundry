import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import { composeEraCatalog } from "../src/catalog/compose-era-catalog";
import { validateEraSlice } from "../src/catalog/validate-era-slice";
import { FRONTIER_BUILD_CATALOG_ENTRIES } from "../src/eras/frontier/build-catalog";
import { FRONTIER_BUILDINGS } from "../src/eras/frontier/buildings";
import { CONTENT_CATALOG, SIMULATION_CONTENT } from "../src/catalog";
import { FRONTIER_ERA_CONTENT_SLICE } from "../src/eras/frontier";
import { FRONTIER_ITEMS } from "../src/eras/frontier/items";
import {
  CURRENT_PLAYER_CIVILIZATION_DEFINITION as MVP_CIVILIZATION_DEFINITION
} from "../src/runtime/current-player-content";
import { FRONTIER_RECIPES } from "../src/eras/frontier/recipes";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "../src/resources/material-distribution";
import { FRONTIER_RESOURCE_NODES } from "../src/eras/frontier/resources";
import {
  TECHNOLOGY_PATH_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
} from "../src/technologies/technology-path-catalog";

describe("Frontier era content slice compatibility adapter", () => {
  it("reuses the legacy data objects with exact snapshot bytes", () => {
    expect(hash(CONTENT_CATALOG)).toBe(
      "4e1766188a94588cbba442a64ddbcc1b69b75f52c937258efff7d024d7077c07"
    );
    expect(hash(SIMULATION_CONTENT)).toBe(
      "c97d479ae0f2d417d5f854bbd218bb27555f71fd3eb4a271355f3f94cb407bc6"
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.items).toBe(FRONTIER_ITEMS);
    expect(FRONTIER_ERA_CONTENT_SLICE.resourceNodes).toBe(
      FRONTIER_RESOURCE_NODES
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.buildings).toBe(FRONTIER_BUILDINGS);
    expect(FRONTIER_ERA_CONTENT_SLICE.recipes).toBe(FRONTIER_RECIPES);
    expect(FRONTIER_ERA_CONTENT_SLICE.buildCatalog.entries).toBe(
      FRONTIER_BUILD_CATALOG_ENTRIES
    );
    expect(hash(FRONTIER_ERA_CONTENT_SLICE.items)).toBe(
      "200f72b97f8ffb3108d6a221b59fd021cc588645e7c3dbc95905e5d048cce03b"
    );
    expect(hash(FRONTIER_ERA_CONTENT_SLICE.resourceNodes)).toBe(
      "3335c1972bf426b795192cf0ee0b98414af52b10d9cc4cd02557f08d1bd57e1f"
    );
    expect(hash(FRONTIER_ERA_CONTENT_SLICE.buildings)).toBe(
      "d122caf7f0e963904e4e23559d77913d422cb2864c1625679210e0bc6c16047b"
    );
    expect(hash(FRONTIER_ERA_CONTENT_SLICE.recipes)).toBe(
      "4587af706760e503abb767b41e28ae1575dc9abb53bcedc21e1d1551cedac28a"
    );
    expect(hash(FRONTIER_ERA_CONTENT_SLICE.buildCatalog.entries)).toBe(
      "4421f8b2e5649baeacf6dc44e2efef1a80512b8aa77a3eedb3d39fde7d003d14"
    );
  });

  it("keeps transition and technology semantics identical", () => {
    expect(FRONTIER_ERA_CONTENT_SLICE.transition?.definition).toBe(
      MVP_CIVILIZATION_DEFINITION.transition
    );
    const pathNodes = TECHNOLOGY_PATH_CATALOG.nodes.filter(
      ({ eraId }) => eraId === "era.frontier"
    );
    const researchDefinitions = TECHNOLOGY_RESEARCH_CATALOG.definitions.filter(
      ({ eraId }) => eraId === "era.frontier"
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes).toEqual(pathNodes);
    expect(FRONTIER_ERA_CONTENT_SLICE.technologies.researchDefinitions)
      .toEqual(researchDefinitions);
    expect(
      FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes.every(
        (node, index) => node === pathNodes[index]
      )
    ).toBe(true);
    expect(
      FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes.filter(
        ({ authorityTier }) => authorityTier === "CURRENT-EXECUTABLE"
      )
    ).toHaveLength(21);
    expect(
      FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes.filter(
        ({ authorityTier }) => authorityTier === "HOLD"
      )
    ).toHaveLength(7);
    expect(hash(FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes)).toBe(
      "05fb1e348cb83ec66e905a60bfbc3c07b13a99403f4eeb3ca5e7d0745fd5df92"
    );
  });

  it("extracts the exact deterministic Frontier world slice", () => {
    const resourceNodeIds = new Set(
      FRONTIER_RESOURCE_NODES.map(({ id }) => id)
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.worldSlice.fixedPlacements).toEqual(
      MATERIAL_RESOURCE_DISTRIBUTION.fixedPlacements.filter(
        ({ resourceNodeId }) => resourceNodeIds.has(resourceNodeId)
      )
    );
    expect(FRONTIER_ERA_CONTENT_SLICE.worldSlice.radialBands).toEqual(
      (MATERIAL_RESOURCE_DISTRIBUTION.radialBands ?? []).flatMap((band) => {
        const ids = band.resourceNodeIds.filter((id) => resourceNodeIds.has(id));
        return ids.length === 0 ? [] : [{ ...band, resourceNodeIds: ids }];
      })
    );
  });

  it("validates and composes the minimal slice without changing order", () => {
    expect(validateEraSlice(FRONTIER_ERA_CONTENT_SLICE)).toBe(
      FRONTIER_ERA_CONTENT_SLICE
    );
    const composed = composeEraCatalog([FRONTIER_ERA_CONTENT_SLICE]);
    expect(composed.registry.orderedEraIds).toEqual(["era.frontier"]);
    expect(composed.registry.get("era.frontier")).toBe(
      FRONTIER_ERA_CONTENT_SLICE.era
    );
    expect(composed.items).toEqual(FRONTIER_ITEMS);
    expect(composed.resourceNodes).toEqual(FRONTIER_RESOURCE_NODES);
    expect(composed.buildings).toEqual(FRONTIER_BUILDINGS);
    expect(composed.recipes).toEqual(FRONTIER_RECIPES);
    expect(composed.technologyPathNodes).toEqual(
      FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes
    );
  });

  it("fails closed on duplicate IDs, missing external refs, HOLD publication, and transition drift", () => {
    expect(() => validateEraSlice({
      ...FRONTIER_ERA_CONTENT_SLICE,
      items: [
        FRONTIER_ERA_CONTENT_SLICE.items[0]!,
        FRONTIER_ERA_CONTENT_SLICE.items[0]!
      ]
    })).toThrow("duplicates");

    const incompleteExternalReferences = {
      ...FRONTIER_ERA_CONTENT_SLICE.externalReferences,
      itemIds: FRONTIER_ERA_CONTENT_SLICE.externalReferences.itemIds.filter(
        (id) => id !== "item.wood-plank"
      )
    };
    expect(() => validateEraSlice({
      ...FRONTIER_ERA_CONTENT_SLICE,
      referenceManifest: {
        ...FRONTIER_ERA_CONTENT_SLICE.referenceManifest,
        references: incompleteExternalReferences
      },
      externalReferences: incompleteExternalReferences
    })).toThrow("undeclared itemIds ID item.wood-plank");

    const held = FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes.find(
      ({ authorityTier }) => authorityTier === "HOLD"
    )!;
    expect(() => validateEraSlice({
      ...FRONTIER_ERA_CONTENT_SLICE,
      technologies: {
        ...FRONTIER_ERA_CONTENT_SLICE.technologies,
        pathNodes: FRONTIER_ERA_CONTENT_SLICE.technologies.pathNodes.map(
          (node) => node === held
            ? { ...node, runtimePublicationAllowed: true }
            : node
        ),
        researchDefinitions:
          FRONTIER_ERA_CONTENT_SLICE.technologies.researchDefinitions.map(
            (definition) => definition.id === held.technologyId
              ? { ...definition, runtimePublicationAllowed: true }
              : definition
          )
      }
    })).toThrow("cannot publish from HOLD");

    expect(() => validateEraSlice({
      ...FRONTIER_ERA_CONTENT_SLICE,
      transition: {
        ...FRONTIER_ERA_CONTENT_SLICE.transition!,
        definition: {
          ...FRONTIER_ERA_CONTENT_SLICE.transition!.definition,
          toEraId: "era.steam"
        }
      }
    })).toThrow("incoming transition is inconsistent");
  });
});

function hash(value: unknown): string {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}
