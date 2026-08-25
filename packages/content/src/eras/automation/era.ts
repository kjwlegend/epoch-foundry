import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";

const definition = currentEraDefinition("era.automation");
if (!definition) {
  throw new Error("Current era registry is missing era.automation");
}
export const AUTOMATION_ERA_DEFINITION: EraDefinition = definition;

const DEFERRED_ITEM_IDS = Object.freeze([
  "item.automation.automated-warehouse-pod",
  "item.automation.diagnostic-relay",
  "item.automation.programmable-sorter-core",
  "item.automation.regional-control-key",
  "item.automation.remote-repair-package",
  "item.automation.safety-model-capsule"
] as const);
const DEFERRED_BUILDING_IDS = Object.freeze([
  "building.automation.adaptive-light-mast",
  "building.automation.remote-maintenance-hub"
] as const);
const DEFERRED_RECIPE_IDS = Object.freeze([
  "recipe.automation.alternate-control-cabinet",
  "recipe.automation.automated-warehouse-pod",
  "recipe.automation.diagnostic-relay",
  "recipe.automation.regional-control-key",
  "recipe.automation.remote-repair-package",
  "recipe.automation.safety-model-capsule"
] as const);
const DEFERRED_TECHNOLOGY_IDS = Object.freeze([
  "technology.electric.battle.07-grid-protection-protocols"
] as const);

export const AUTOMATION_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    ...DEFERRED_ITEM_IDS,
    "item.electric.copper-wire",
    "item.electric.electrification-charter",
    "item.electric.motor-stator",
    "item.electric.power-conduit",
    "item.electric.power-unit",
    "item.electric.relay-core",
    "item.electric.substation-busbar",
    "item.gold-ore"
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([
    ...DEFERRED_BUILDING_IDS,
    "building.electric.electrification-hall",
    "building.extractor"
  ]),
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([
    ...DEFERRED_TECHNOLOGY_IDS,
    "technology.electric.build.04-battery-arrays",
    "technology.electric.build.07-regional-electrification",
    "technology.electric.gather.07-electrical-resource-atlas",
    "technology.electric.research.01-wire-drawing",
    "technology.electric.research.07-electrical-science-integration"
  ]),
  buildCatalogCategoryIds: Object.freeze([
    "build-category.facilities",
    "build-category.gathering",
    "build-category.production"
  ]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

const AUTOMATION_DEFERRED_REFERENCES = Object.freeze({
  itemIds: DEFERRED_ITEM_IDS,
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: DEFERRED_TECHNOLOGY_IDS,
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const AUTOMATION_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: AUTOMATION_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: AUTOMATION_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
