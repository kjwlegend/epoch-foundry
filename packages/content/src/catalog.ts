import type { AssetId, ContentCatalog } from "./content-model";
import { composeEraCatalog } from "./catalog/compose-era-catalog";
import type { EraContentSlice } from "./catalog/era-content-slice";
import {
  CURRENT_ERA_IDS,
  type CurrentEraId
} from "./catalog/era-registry";
import { AUTOMATION_ERA_CONTENT_SLICE } from "./eras/automation";
import { ELECTRIC_ERA_CONTENT_SLICE } from "./eras/electric";
import { FIRESEED_ERA_CONTENT_SLICE } from "./eras/fireseed";
import { FRONTIER_ERA_CONTENT_SLICE } from "./eras/frontier";
import { PLANETARY_ERA_CONTENT_SLICE } from "./eras/planetary";
import { STARSEED_ERA_CONTENT_SLICE } from "./eras/starseed";
import { STEAM_ERA_CONTENT_SLICE } from "./eras/steam";
import {
  MATERIAL_RESEARCH_OBJECTIVES,
  MATERIAL_RESEARCH_UNLOCKS
} from "./objectives/material-research";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "./resources/material-distribution";
import { projectSimulationContent } from "./simulation-content-projection";
import { MATERIAL_FIRST_SESSION } from "./tutorials/material-first-session";
import { TECHNOLOGY_RESEARCH_CATALOG } from "./technologies/technology-path-catalog";
import { validateTechnologyContentGrants } from "./validation/technology-content-grants-validation";

const CURRENT_ERA_CONTENT_SLICE_BY_ID = Object.freeze({
  "era.fireseed": FIRESEED_ERA_CONTENT_SLICE,
  "era.frontier": FRONTIER_ERA_CONTENT_SLICE,
  "era.steam": STEAM_ERA_CONTENT_SLICE,
  "era.electric": ELECTRIC_ERA_CONTENT_SLICE,
  "era.automation": AUTOMATION_ERA_CONTENT_SLICE,
  "era.planetary": PLANETARY_ERA_CONTENT_SLICE,
  "era.starseed": STARSEED_ERA_CONTENT_SLICE
} satisfies Readonly<Record<CurrentEraId, EraContentSlice>>);

export const CURRENT_ERA_CONTENT_SLICES = Object.freeze(
  CURRENT_ERA_IDS.map((eraId) => CURRENT_ERA_CONTENT_SLICE_BY_ID[eraId])
);

export const CURRENT_ERA_CATALOG = composeEraCatalog(
  CURRENT_ERA_CONTENT_SLICES
);

const ITEMS = CURRENT_ERA_CATALOG.items;
const RESOURCE_NODES = CURRENT_ERA_CATALOG.resourceNodes;
const BUILDINGS = CURRENT_ERA_CATALOG.buildings;
const RECIPES = CURRENT_ERA_CATALOG.recipes;

const ASSET_IDS: readonly AssetId[] = [
  ...ITEMS.flatMap((item) => [
    item.iconAssetId,
    item.worldAssetId
  ]).filter((id): id is AssetId => id !== null),
  ...RESOURCE_NODES.flatMap((node) => [
    node.assetSetId,
    node.contactShadowAssetId,
    node.compactIconAssetId
  ])
    .filter((id): id is AssetId => id !== null),
  ...BUILDINGS.map((building) => building.assetSetId)
    .filter((id): id is AssetId => id !== null),
  ...CURRENT_ERA_CATALOG.buildCatalogCategories.map(
    (category) => category.iconAssetId
  ),
  ...CURRENT_ERA_CATALOG.buildCatalogGroups.map(
    (group) => group.iconAssetId
  )
];

export const CONTENT_CATALOG: ContentCatalog = Object.freeze({
  contentVersion: "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening",
  items: ITEMS,
  resourceNodes: RESOURCE_NODES,
  resourceDistribution: MATERIAL_RESOURCE_DISTRIBUTION,
  buildings: BUILDINGS,
  buildCatalogCategories: CURRENT_ERA_CATALOG.buildCatalogCategories,
  buildCatalogGroups: CURRENT_ERA_CATALOG.buildCatalogGroups,
  buildCatalogEntries: CURRENT_ERA_CATALOG.buildCatalogEntries,
  recipes: RECIPES,
  objectives: MATERIAL_RESEARCH_OBJECTIVES,
  unlocks: MATERIAL_RESEARCH_UNLOCKS,
  tutorialSteps: MATERIAL_FIRST_SESSION,
  initiallyUnlockedContentIds: [
    "building.belt",
    "building.extractor",
    "building.processor.material-converter",
    "recipe.saw-wood-plank",
    "item.wood",
    "item.wood-plank",
    "item.fireseed.fiber-grass",
  ],
  assetIds: [...new Set(ASSET_IDS)]
});

validateTechnologyContentGrants(
  CONTENT_CATALOG,
  TECHNOLOGY_RESEARCH_CATALOG
);

export const SIMULATION_CONTENT = projectSimulationContent(
  CONTENT_CATALOG,
  "materials.8.4.0-fireseed-frontier-steam-electric-automation-planetary-starseed-headquarters-awakening"
);
