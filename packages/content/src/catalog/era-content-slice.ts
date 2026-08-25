import type {
  BuildingDefinitionId,
  CivilizationAdvancedEraTransitionDefinition,
  CivilizationDefinitionPort,
  CivilizationEraTransitionDefinition,
  FarFieldResourceDistributionDefinition,
  ItemId,
  RecipeId,
  ResourceDistributionDefinition,
  ResourceDistributionBand,
  ResourceNodeId,
  ResourceNodePlacement,
  TechnologyId,
  TechnologyResearchDefinition
} from "@fluxloom/sim";
import type {
  BuildCatalogCategoryDefinition,
  BuildCatalogCategoryId,
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition,
  BuildCatalogGroupId
} from "../build-catalog/build-catalog-model";
import type {
  BuildingDefinition,
  ItemDefinition,
  RecipeDefinition,
  ResourceNodeDefinition
} from "../content-model";
import type { TechnologyPathNode } from "../technologies/technology-path-model";

export type EraId = CivilizationDefinitionPort["initialEraId"];

export interface EraDefinition {
  readonly id: EraId;
  readonly order: number;
  readonly previousEraId: EraId | null;
  readonly nextEraId: EraId | null;
}

export type EraTransitionSlice =
  | {
      readonly contract: "civilization-primary";
      readonly definition: CivilizationEraTransitionDefinition;
    }
  | {
      readonly contract: "civilization-advanced";
      readonly definition: CivilizationAdvancedEraTransitionDefinition;
    };

/**
 * References intentionally owned outside this era slice. The validator
 * requires every entry to be used, so this cannot become a generic dumping
 * ground for unresolved IDs.
 */
export interface EraExternalReferences {
  readonly itemIds: readonly ItemId[];
  readonly resourceNodeIds: readonly ResourceNodeId[];
  readonly buildingIds: readonly BuildingDefinitionId[];
  readonly recipeIds: readonly RecipeId[];
  readonly technologyIds: readonly TechnologyId[];
  readonly buildCatalogCategoryIds: readonly BuildCatalogCategoryId[];
  readonly buildCatalogGroupIds: readonly BuildCatalogGroupId[];
}

/**
 * Explicit cross-era reference authority. References deferred by the
 * publication boundary may only be used by non-runtime technology nodes.
 */
export interface EraCrossEraReferenceManifest {
  readonly contract: "era-cross-reference-manifest-v1";
  readonly references: EraExternalReferences;
  readonly deferredByPublicationBoundary: EraExternalReferences;
}

export interface EraTechnologyPublicationBoundary {
  readonly contract: "technology-current-hold-v1";
  readonly currentExecutableTechnologyIds: readonly TechnologyId[];
  readonly roadmapVisibleTechnologyIds: readonly TechnologyId[];
  readonly holdTechnologyIds: readonly TechnologyId[];
  readonly runtimePublishedTechnologyIds: readonly TechnologyId[];
  readonly runtimeWithheldTechnologyIds: readonly TechnologyId[];
}

export interface EraTechnologySlice {
  readonly pathNodes: readonly TechnologyPathNode[];
  readonly researchDefinitions: readonly TechnologyResearchDefinition[];
  readonly publicationBoundary: EraTechnologyPublicationBoundary;
}

export interface EraBuildCatalogSlice {
  readonly categories: readonly BuildCatalogCategoryDefinition[];
  readonly groups: readonly BuildCatalogGroupDefinition[];
  readonly entries: readonly BuildCatalogEntryDefinition[];
}

export interface EraWorldSlice {
  readonly resourceNodeIds: readonly ResourceNodeId[];
  readonly fixedPlacements: readonly ResourceNodePlacement[];
  readonly generatedResourceNodeIds: readonly ResourceNodeId[];
  readonly radialBands: readonly ResourceDistributionBand[];
  readonly farField: FarFieldResourceDistributionDefinition | null;
}

/**
 * Declarative era-owned content. Common simulation mechanisms deliberately do
 * not appear here; they remain in @fluxloom/sim.
 */
export interface EraContentSlice {
  readonly era: EraDefinition;
  readonly transition: EraTransitionSlice | null;
  readonly items: readonly ItemDefinition[];
  readonly resourceNodes: readonly ResourceNodeDefinition[];
  readonly buildings: readonly BuildingDefinition[];
  readonly recipes: readonly RecipeDefinition[];
  readonly technologies: EraTechnologySlice;
  readonly buildCatalog: EraBuildCatalogSlice;
  readonly worldSlice: EraWorldSlice;
  readonly referenceManifest: EraCrossEraReferenceManifest;
  /** Compatibility projection of `referenceManifest.references`. */
  readonly externalReferences: EraExternalReferences;
}

/** Deterministically projects the global world authority into one era. */
export function projectEraWorldSlice(
  resourceNodes: readonly ResourceNodeDefinition[],
  distribution: ResourceDistributionDefinition
): EraWorldSlice {
  const resourceNodeIds = Object.freeze(resourceNodes.map(({ id }) => id));
  const resourceNodeIdSet = new Set(resourceNodeIds);
  return Object.freeze({
    resourceNodeIds,
    fixedPlacements: Object.freeze(
      distribution.fixedPlacements.filter(({ resourceNodeId }) =>
        resourceNodeIdSet.has(resourceNodeId)
      )
    ),
    generatedResourceNodeIds: Object.freeze(
      distribution.generatedResourceNodeIds.filter((resourceNodeId) =>
        resourceNodeIdSet.has(resourceNodeId)
      )
    ),
    radialBands: Object.freeze(
      (distribution.radialBands ?? []).flatMap((band) => {
        const bandResourceNodeIds = band.resourceNodeIds.filter(
          (resourceNodeId) => resourceNodeIdSet.has(resourceNodeId)
        );
        return bandResourceNodeIds.length === 0
          ? []
          : [Object.freeze({
              ...band,
              resourceNodeIds: Object.freeze(bandResourceNodeIds)
            })];
      })
    ),
    farField: distribution.farField
      ? Object.freeze({
          ...distribution.farField,
          resourceNodeIds: Object.freeze(
            distribution.farField.resourceNodeIds.filter((resourceNodeId) =>
              resourceNodeIdSet.has(resourceNodeId)
            )
          )
        })
      : null
  });
}
