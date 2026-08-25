import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";

const definition = currentEraDefinition("era.electric");
if (!definition) throw new Error("Current era registry is missing era.electric");
export const ELECTRIC_ERA_DEFINITION: EraDefinition = definition;

const DEFERRED_ITEM_IDS = Object.freeze([
  "item.electric.emergency-power-pack",
  "item.electric.grid-permit",
  "item.electric.lighting-module",
  "item.electric.surge-arrestor"
] as const);
const DEFERRED_BUILDING_IDS = Object.freeze([
  "building.electric.searchlight",
  "building.electric.street-lamp",
  "building.electric.substation"
] as const);
const DEFERRED_RECIPE_IDS = Object.freeze([
  "recipe.electric.alternate-power-conduit",
  "recipe.electric.emergency-power-pack",
  "recipe.electric.grid-permit",
  "recipe.electric.lighting-module",
  "recipe.electric.surge-arrestor"
] as const);
const DEFERRED_TECHNOLOGY_IDS = Object.freeze([
  "technology.steam.battle.07-pressure-safety-protocols"
] as const);

export const ELECTRIC_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    "item.copper-ore",
    ...DEFERRED_ITEM_IDS,
    "item.frontier.structural-frame",
    "item.steam.batch-drum",
    "item.steam.boiler-module",
    "item.steam.boiler-tube",
    "item.steam.heat-exchanger",
    "item.steam.insulation-felt",
    "item.steam.piston-ring",
    "item.steam.pressure-vessel",
    "item.steam.refractory-brick",
    "item.steam.steam-engine-core",
    "item.steam.steam-process-manual",
    "item.steam.steam-valve",
    "item.steam.turbine-blade"
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: Object.freeze([
    ...DEFERRED_BUILDING_IDS,
    "building.steam.steam-power-house"
  ]),
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([
    ...DEFERRED_TECHNOLOGY_IDS,
    "technology.steam.build.02-boiler-construction",
    "technology.steam.build.07-town-power-engineering",
    "technology.steam.gather.07-thermal-resource-coordination",
    "technology.steam.research.03-catalytic-carbonization",
    "technology.steam.research.06-steam-mechanisms"
  ]),
  buildCatalogCategoryIds: Object.freeze([
    "build-category.facilities",
    "build-category.gathering",
    "build-category.production"
  ]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

const ELECTRIC_DEFERRED_REFERENCES = Object.freeze({
  itemIds: DEFERRED_ITEM_IDS,
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: DEFERRED_TECHNOLOGY_IDS,
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const ELECTRIC_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: ELECTRIC_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: ELECTRIC_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
