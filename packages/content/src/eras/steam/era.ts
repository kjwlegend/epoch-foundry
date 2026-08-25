import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";

const definition = currentEraDefinition("era.steam");
if (!definition) throw new Error("Current era registry is missing era.steam");
export const STEAM_ERA_DEFINITION: EraDefinition = definition;

const DEFERRED_ITEM_IDS = Object.freeze([
  "item.steam.emergency-steam-pack",
  "item.steam.guild-foundry-seal",
  "item.steam.safety-manifold",
  "item.steam.smoke-filter",
  "item.steam.town-heat-certificate"
] as const);
const DEFERRED_BUILDING_IDS = Object.freeze([
  "building.steam.safety-station"
] as const);
const DEFERRED_RECIPE_IDS = Object.freeze([
  "recipe.steam.alternate-boiler-module",
  "recipe.steam.emergency-steam-pack",
  "recipe.steam.guild-foundry-seal",
  "recipe.steam.safety-manifold",
  "recipe.steam.smoke-filter",
  "recipe.steam.town-heat-certificate"
] as const);
const DEFERRED_TECHNOLOGY_IDS = Object.freeze([
  "technology.frontier.battle.07-settlement-resilience"
] as const);

export const STEAM_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    "item.coal",
    "item.frontier.frontier-charter",
    "item.frontier.gear-train",
    "item.frontier.glass-tube",
    "item.frontier.iron-plate",
    "item.frontier.mechanical-part",
    "item.frontier.pressure-seal",
    "item.frontier.pump-core",
    "item.frontier.reinforced-panel",
    "item.frontier.roadbed-slab",
    "item.frontier.settlement-beam",
    "item.frontier.structural-frame",
    ...DEFERRED_ITEM_IDS,
    "item.wood"
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([
    "building.frontier.frontier-civic-hall",
    ...DEFERRED_BUILDING_IDS
  ]),
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([
    ...DEFERRED_TECHNOLOGY_IDS,
    "technology.frontier.build.07-settlement-engineering",
    "technology.frontier.gather.07-frontier-resource-atlas",
    "technology.frontier.research.07-frontier-process-integration"
  ]),
  buildCatalogCategoryIds: Object.freeze([
    "build-category.facilities",
    "build-category.gathering",
    "build-category.production"
  ]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

const STEAM_DEFERRED_REFERENCES = Object.freeze({
  itemIds: DEFERRED_ITEM_IDS,
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: DEFERRED_TECHNOLOGY_IDS,
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const STEAM_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: STEAM_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: STEAM_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
