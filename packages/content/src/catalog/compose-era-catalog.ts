import type {
  BuildingDefinition,
  ItemDefinition,
  RecipeDefinition,
  ResourceNodeDefinition
} from "../content-model";
import type { TechnologyPathNode } from "../technologies/technology-path-model";
import type { TechnologyResearchDefinition } from "@fluxloom/sim";
import type {
  BuildCatalogCategoryDefinition,
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "../build-catalog/build-catalog-model";
import {
  createEraRegistry,
  type EraRegistry
} from "./era-registry";
import type {
  EraContentSlice,
  EraExternalReferences,
  EraTransitionSlice,
  EraWorldSlice
} from "./era-content-slice";
import { validateEraSlice } from "./validate-era-slice";

export interface ComposedEraCatalog {
  readonly registry: EraRegistry;
  readonly slices: readonly EraContentSlice[];
  readonly transitions: readonly EraTransitionSlice[];
  readonly items: readonly ItemDefinition[];
  readonly resourceNodes: readonly ResourceNodeDefinition[];
  readonly buildings: readonly BuildingDefinition[];
  readonly recipes: readonly RecipeDefinition[];
  readonly technologyPathNodes: readonly TechnologyPathNode[];
  readonly technologyResearchDefinitions:
    readonly TechnologyResearchDefinition[];
  readonly buildCatalogCategories:
    readonly BuildCatalogCategoryDefinition[];
  readonly buildCatalogGroups: readonly BuildCatalogGroupDefinition[];
  readonly buildCatalogEntries: readonly BuildCatalogEntryDefinition[];
  readonly worldSlices: readonly EraWorldSlice[];
}

export function composeEraCatalog(
  slices: readonly EraContentSlice[]
): ComposedEraCatalog {
  for (const slice of slices) validateEraSlice(slice);
  const registry = createEraRegistry(slices.map(({ era }) => era));
  const sliceByEraId = new Map(slices.map((slice) => [slice.era.id, slice]));
  const orderedSlices = Object.freeze(
    registry.orderedEraIds.map((eraId) => {
      const slice = sliceByEraId.get(eraId);
      if (!slice) throw new Error(`Missing era slice ${eraId}`);
      return slice;
    })
  );

  const items = flatten(orderedSlices, ({ items: value }) => value);
  const resourceNodes = flatten(
    orderedSlices,
    ({ resourceNodes: value }) => value
  );
  const buildings = flatten(orderedSlices, ({ buildings: value }) => value);
  const recipes = flatten(orderedSlices, ({ recipes: value }) => value);
  const technologyPathNodes = flatten(
    orderedSlices,
    ({ technologies }) => technologies.pathNodes
  );
  const technologyResearchDefinitions = flatten(
    orderedSlices,
    ({ technologies }) => technologies.researchDefinitions
  );
  const buildCatalogCategories = flatten(
    orderedSlices,
    ({ buildCatalog }) => buildCatalog.categories
  );
  const buildCatalogGroups = flatten(
    orderedSlices,
    ({ buildCatalog }) => buildCatalog.groups
  );
  const buildCatalogEntries = flatten(
    orderedSlices,
    ({ buildCatalog }) => buildCatalog.entries
  );

  rejectDuplicateIds(items, ({ id }) => id, "composed items");
  rejectDuplicateIds(
    resourceNodes,
    ({ id }) => id,
    "composed resource nodes"
  );
  rejectDuplicateIds(buildings, ({ id }) => id, "composed buildings");
  rejectDuplicateIds(recipes, ({ id }) => id, "composed recipes");
  rejectDuplicateIds(
    technologyPathNodes,
    ({ technologyId }) => technologyId,
    "composed technologies"
  );
  rejectDuplicateIds(
    buildCatalogCategories,
    ({ id }) => id,
    "composed build catalog categories"
  );
  rejectDuplicateIds(
    buildCatalogGroups,
    ({ id }) => id,
    "composed build catalog groups"
  );
  rejectDuplicateIds(
    buildCatalogEntries,
    ({ buildingId }) => buildingId,
    "composed build catalog entries"
  );

  if (orderedSlices[0]?.era.previousEraId === null) {
    validateRuntimeReferenceClosure(orderedSlices, {
      itemIds: new Set(items.map(({ id }) => id)),
      resourceNodeIds: new Set(resourceNodes.map(({ id }) => id)),
      buildingIds: new Set(buildings.map(({ id }) => id)),
      recipeIds: new Set(recipes.map(({ id }) => id)),
      technologyIds: new Set(
        orderedSlices.flatMap(
          ({ technologies }) =>
            technologies.publicationBoundary.runtimePublishedTechnologyIds
        )
      ),
      buildCatalogCategoryIds: new Set(
        buildCatalogCategories.map(({ id }) => id)
      ),
      buildCatalogGroupIds: new Set(buildCatalogGroups.map(({ id }) => id))
    });
  }

  return Object.freeze({
    registry,
    slices: orderedSlices,
    transitions: Object.freeze(
      orderedSlices.flatMap(({ transition }) =>
        transition === null ? [] : [transition]
      )
    ),
    items,
    resourceNodes,
    buildings,
    recipes,
    technologyPathNodes,
    technologyResearchDefinitions,
    buildCatalogCategories,
    buildCatalogGroups,
    buildCatalogEntries,
    worldSlices: Object.freeze(
      orderedSlices.map(({ worldSlice }) => worldSlice)
    )
  });
}

function validateRuntimeReferenceClosure(
  slices: readonly EraContentSlice[],
  composed: Readonly<Record<keyof EraExternalReferences, ReadonlySet<string>>>
): void {
  for (const slice of slices) {
    const deferred = slice.referenceManifest.deferredByPublicationBoundary;
    for (const family of Object.keys(
      slice.externalReferences
    ) as (keyof EraExternalReferences)[]) {
      const deferredIds = new Set(deferred[family]);
      for (const id of slice.externalReferences[family]) {
        if (!deferredIds.has(id) && !composed[family].has(id)) {
          throw new Error(
            `${slice.era.id} runtime ${family} reference does not resolve: ${id}`
          );
        }
      }
    }
  }
}

function flatten<Value>(
  slices: readonly EraContentSlice[],
  select: (slice: EraContentSlice) => readonly Value[]
): readonly Value[] {
  const contributingArrays = slices
    .map((slice) => select(slice))
    .filter(({ length }) => length > 0);
  if (contributingArrays.length === 1) {
    return contributingArrays[0]!;
  }
  return Object.freeze(contributingArrays.flatMap((values) => values));
}

function rejectDuplicateIds<Value>(
  values: readonly Value[],
  idOf: (value: Value) => string,
  label: string
): void {
  const ids = new Set<string>();
  for (const value of values) {
    const id = idOf(value);
    if (ids.has(id)) throw new Error(`${label} duplicates ${id}`);
    ids.add(id);
  }
}
