import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";

const definition = currentEraDefinition("era.starseed");
if (!definition) {
  throw new Error("Current era registry is missing era.starseed");
}
export const STARSEED_ERA_DEFINITION: EraDefinition = definition;

const DEFERRED_ITEM_IDS = Object.freeze([
  "item.starseed.civilization-seed",
  "item.starseed.command-spire",
  "item.starseed.founder-memory-lattice",
  "item.starseed.launch-covenant",
  "item.starseed.seed-vault"
] as const);
const DEFERRED_BUILDING_IDS = Object.freeze([
  "building.starseed.seed-vault-complex",
  "building.starseed.starseed-gantry"
] as const);
const DEFERRED_RECIPE_IDS = Object.freeze([
  "recipe.starseed.alternate-ark-keel-module",
  "recipe.starseed.civilization-seed",
  "recipe.starseed.command-spire",
  "recipe.starseed.founder-memory-lattice",
  "recipe.starseed.launch-covenant",
  "recipe.starseed.seed-vault"
] as const);
const DEFERRED_TECHNOLOGY_IDS = Object.freeze([
  "technology.planetary.battle.07-planetary-resilience-protocols"
] as const);

export const STARSEED_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    "item.automation.knowledge-carrier",
    "item.planetary.biosphere-seed-bank",
    "item.planetary.carbon-scrubber",
    "item.planetary.composite-panel",
    "item.planetary.continuity-charter",
    "item.planetary.ecological-substrate",
    "item.planetary.habitat-seal",
    "item.planetary.life-support-medium",
    "item.planetary.planetary-census-core",
    ...DEFERRED_ITEM_IDS
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([
    "building.planetary.orbital-yard",
    ...DEFERRED_BUILDING_IDS
  ]),
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([
    ...DEFERRED_TECHNOLOGY_IDS,
    "technology.planetary.build.02-habitat-sealing",
    "technology.planetary.build.07-planetary-network-engineering",
    "technology.planetary.gather.07-planetary-resource-coordination",
    "technology.planetary.research.07-ecological-systems-integration"
  ]),
  buildCatalogCategoryIds: Object.freeze([
    "build-category.facilities",
    "build-category.gathering",
    "build-category.production"
  ]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

const STARSEED_DEFERRED_REFERENCES = Object.freeze({
  itemIds: DEFERRED_ITEM_IDS,
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: DEFERRED_TECHNOLOGY_IDS,
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const STARSEED_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: STARSEED_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: STARSEED_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
