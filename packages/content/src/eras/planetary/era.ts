import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";

const definition = currentEraDefinition("era.planetary");
if (!definition) {
  throw new Error("Current era registry is missing era.planetary");
}
export const PLANETARY_ERA_DEFINITION: EraDefinition = definition;

const DEFERRED_ITEM_IDS = Object.freeze([
  "item.planetary.ecological-genome",
  "item.planetary.habitat-module",
  "item.planetary.launch-fuel-tank",
  "item.planetary.orbital-manifest",
  "item.planetary.orbital-truss",
  "item.planetary.planetary-relay",
  "item.planetary.regional-cargo-capsule"
] as const);
const DEFERRED_BUILDING_IDS = Object.freeze([
  "building.planetary.area-light-tower",
  "building.planetary.interregional-terminal",
  "building.planetary.planetary-relay-station"
] as const);
const DEFERRED_RECIPE_IDS = Object.freeze([
  "recipe.planetary.alternate-regional-cargo-capsule",
  "recipe.planetary.ecological-genome",
  "recipe.planetary.habitat-module",
  "recipe.planetary.launch-fuel-tank",
  "recipe.planetary.orbital-manifest",
  "recipe.planetary.orbital-truss",
  "recipe.planetary.planetary-relay",
  "recipe.planetary.regional-cargo-capsule"
] as const);
const DEFERRED_TECHNOLOGY_IDS = Object.freeze([
  "technology.automation.battle.07-autonomous-recovery-protocols"
] as const);

export const PLANETARY_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    "item.automation.control-cabinet",
    "item.automation.control-circuit",
    "item.automation.data-trunk",
    "item.automation.robot-chassis",
    "item.automation.unattended-zone-license",
    "item.electric.power-unit",
    ...DEFERRED_ITEM_IDS,
    "item.steam.enzyme-catalyst"
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([
    "building.automation.autonomy-command",
    ...DEFERRED_BUILDING_IDS
  ]),
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([
    ...DEFERRED_TECHNOLOGY_IDS,
    "technology.automation.build.07-unattended-region-engineering",
    "technology.automation.gather.07-automation-resource-model",
    "technology.automation.research.07-control-science-integration"
  ]),
  buildCatalogCategoryIds: Object.freeze([
    "build-category.facilities",
    "build-category.gathering",
    "build-category.production"
  ]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

const PLANETARY_DEFERRED_REFERENCES = Object.freeze({
  itemIds: DEFERRED_ITEM_IDS,
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: DEFERRED_TECHNOLOGY_IDS,
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const PLANETARY_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: PLANETARY_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: PLANETARY_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
