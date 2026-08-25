import type {
  EraCrossEraReferenceManifest,
  EraDefinition,
  EraExternalReferences
} from "../../catalog/era-content-slice";
import { currentEraDefinition } from "../../catalog/era-registry";
import { FRONTIER_ITEM_IDS } from "../frontier/items";

const definition = currentEraDefinition("era.fireseed");
if (!definition) throw new Error("Current era registry is missing era.fireseed");
export const FIRESEED_ERA_DEFINITION: EraDefinition = definition;

const DEFERRED_ITEM_IDS = Object.freeze([
  "item.fireseed.braided-rope",
  "item.fireseed.brine",
  "item.fireseed.camp-frame",
  "item.fireseed.crank-shaft",
  "item.fireseed.feed-tray",
  "item.fireseed.filter-mat",
  "item.fireseed.fire-lining",
  "item.fireseed.fired-ceramic",
  "item.fireseed.fireseed-core-shell",
  "item.fireseed.fireseed-filter",
  "item.fireseed.fireseed-thermal-core",
  "item.fireseed.flint-blade",
  "item.fireseed.memory-shard",
  "item.fireseed.outpost-foundation",
  "item.fireseed.plant-resin",
  "item.fireseed.sample-cassette",
  "item.fireseed.sealing-mud",
  "item.fireseed.settlement-token",
  "item.fireseed.simple-valve",
  "item.fireseed.stone-powder",
  "item.fireseed.timber-beam",
  "item.fireseed.wood-pulp"
] as const);
const DEFERRED_BUILDING_IDS = Object.freeze([
  "building.fireseed.camp-depot",
  "building.fireseed.clay-kiln",
  "building.fireseed.fiber-vat",
  "building.fireseed.research-hearth",
  "building.fireseed.stone-mill",
  "building.fireseed.supply-workbench"
] as const);
const DEFERRED_RECIPE_IDS = Object.freeze([
  "recipe.fireseed.alternate-crank-shaft",
  "recipe.fireseed.alternate-timber-beam",
  "recipe.fireseed.alternate-wood-plank",
  "recipe.fireseed.brine",
  "recipe.fireseed.camp-frame",
  "recipe.fireseed.crank-shaft",
  "recipe.fireseed.feed-tray",
  "recipe.fireseed.filter-mat",
  "recipe.fireseed.fire-lining",
  "recipe.fireseed.fired-ceramic",
  "recipe.fireseed.fireseed-core-shell",
  "recipe.fireseed.fireseed-filter",
  "recipe.fireseed.fireseed-thermal-core",
  "recipe.fireseed.memory-shard",
  "recipe.fireseed.outpost-foundation",
  "recipe.fireseed.plant-resin",
  "recipe.fireseed.sample-cassette",
  "recipe.fireseed.sealing-mud",
  "recipe.fireseed.settlement-token",
  "recipe.fireseed.simple-valve",
  "recipe.fireseed.stone-powder",
  "recipe.fireseed.wood-plank",
  "recipe.fireseed.wood-pulp"
] as const);

export const FIRESEED_ERA_EXTERNAL_REFERENCES = Object.freeze({
  itemIds: Object.freeze([
    ...DEFERRED_ITEM_IDS,
    ...FRONTIER_ITEM_IDS.filter((itemId) => itemId !== "item.iron-ore")
  ]),
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([]),
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

const FIRESEED_DEFERRED_REFERENCES = Object.freeze({
  itemIds: DEFERRED_ITEM_IDS,
  resourceNodeIds: Object.freeze([]),
  buildingIds: DEFERRED_BUILDING_IDS,
  recipeIds: DEFERRED_RECIPE_IDS,
  technologyIds: Object.freeze([]),
  buildCatalogCategoryIds: Object.freeze([]),
  buildCatalogGroupIds: Object.freeze([])
} satisfies EraExternalReferences);

export const FIRESEED_ERA_REFERENCE_MANIFEST = Object.freeze({
  contract: "era-cross-reference-manifest-v1",
  references: FIRESEED_ERA_EXTERNAL_REFERENCES,
  deferredByPublicationBoundary: FIRESEED_DEFERRED_REFERENCES
} satisfies EraCrossEraReferenceManifest);
