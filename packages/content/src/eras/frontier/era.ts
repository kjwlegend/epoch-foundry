import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";
import { FIRESEED_CURRENT_TECHNOLOGY_IDS } from "../fireseed/technology-current-executable";

const frontierEraDefinition = currentEraDefinition("era.frontier");
if (!frontierEraDefinition) {
  throw new Error("Current era registry is missing era.frontier");
}
export const FRONTIER_ERA_DEFINITION: EraDefinition =
  frontierEraDefinition;

export const FRONTIER_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    "item.fireseed.fiber-grass",
    "item.fireseed.flint",
    "item.fireseed.moss-gel",
    "item.fireseed.river-clay",
    "item.fireseed.salt-crystal",
    "item.iron-ore",
    "item.wood-plank"
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([]),
  recipeIds: Object.freeze([]),
  technologyIds: Object.freeze([
    ...FIRESEED_CURRENT_TECHNOLOGY_IDS,
    "technology.fireseed.build.07-headquarters-engineering",
    "technology.fireseed.research.07-fireseed-knowledge-compilation"
  ]),
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([
    "build-group.facilities.lighting",
    "build-group.facilities.region",
    "build-group.gathering.surface-mining",
    "build-group.production.assembly",
    "build-group.production.conversion"
  ])
} satisfies EraExternalReferences);

const FRONTIER_DEFERRED_REFERENCES = Object.freeze({
  itemIds: Object.freeze([]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([]),
  recipeIds: Object.freeze([]),
  technologyIds: Object.freeze([
    "technology.fireseed.build.07-headquarters-engineering",
    "technology.fireseed.research.07-fireseed-knowledge-compilation"
  ]),
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const FRONTIER_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: FRONTIER_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: FRONTIER_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
