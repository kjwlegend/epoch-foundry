import { MATERIAL_BUILDINGS } from "./buildings/material-buildings";
import { FRONTIER_BUILDINGS } from "./buildings/frontier-buildings";
import { STEAM_BUILDINGS } from "./buildings/steam-buildings";
import { ELECTRIC_BUILDINGS } from "./buildings/electric-buildings";
import { AUTOMATION_BUILDINGS } from "./buildings/automation-buildings";
import { PLANETARY_BUILDINGS } from "./buildings/planetary-buildings";
import { STARSEED_BUILDINGS } from "./buildings/starseed-buildings";
import {
  MATERIAL_BUILD_CATALOG_CATEGORIES,
  MATERIAL_BUILD_CATALOG_ENTRIES,
  MATERIAL_BUILD_CATALOG_GROUPS
} from "./build-catalog/material-build-catalog";
import { FRONTIER_BUILD_CATALOG_ENTRIES } from "./build-catalog/frontier-build-catalog";
import {
  STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES,
  STEAM_ELECTRIC_BUILD_CATALOG_GROUPS
} from "./build-catalog/steam-electric-build-catalog";
import {
  AUTOMATION_BUILD_CATALOG_ENTRIES,
  AUTOMATION_BUILD_CATALOG_GROUPS
} from "./build-catalog/automation-build-catalog";
import {
  PLANETARY_BUILD_CATALOG_ENTRIES,
  PLANETARY_BUILD_CATALOG_GROUPS
} from "./build-catalog/planetary-build-catalog";
import {
  STARSEED_BUILD_CATALOG_ENTRIES,
  STARSEED_BUILD_CATALOG_GROUPS
} from "./build-catalog/starseed-build-catalog";
import type { AssetId, ContentCatalog } from "./content-model";
import { FIVE_RESOURCE_ITEMS } from "./items/materials";
import { FRONTIER_ITEMS } from "./items/frontier-materials";
import { STEAM_ITEMS } from "./items/steam-materials";
import { ELECTRIC_ITEMS } from "./items/electric-materials";
import { AUTOMATION_ITEMS } from "./items/automation-materials";
import { PLANETARY_ITEMS } from "./items/planetary-materials";
import { STARSEED_ITEMS } from "./items/starseed-materials";
import {
  MATERIAL_RESEARCH_OBJECTIVES,
  MATERIAL_RESEARCH_UNLOCKS
} from "./objectives/material-research";
import { MATERIAL_RECIPES } from "./recipes/material-recipes";
import { FRONTIER_RECIPES } from "./recipes/frontier-recipes";
import { STEAM_RECIPES } from "./recipes/steam-recipes";
import { ELECTRIC_RECIPES } from "./recipes/electric-recipes";
import { AUTOMATION_RECIPES } from "./recipes/automation-recipes";
import { PLANETARY_RECIPES } from "./recipes/planetary-recipes";
import { STARSEED_RECIPES } from "./recipes/starseed-recipes";
import { MATERIAL_RESOURCE_DISTRIBUTION } from "./resources/material-distribution";
import { FIVE_RESOURCE_NODES } from "./resources/material-nodes";
import { FRONTIER_RESOURCE_NODES } from "./resources/frontier-nodes";
import { STEAM_RESOURCE_NODES } from "./resources/steam-nodes";
import { ELECTRIC_RESOURCE_NODES } from "./resources/electric-nodes";
import { AUTOMATION_RESOURCE_NODES } from "./resources/automation-nodes";
import { PLANETARY_RESOURCE_NODES } from "./resources/planetary-nodes";
import { STARSEED_RESOURCE_NODES } from "./resources/starseed-nodes";
import { projectSimulationContent } from "./simulation-content-projection";
import { MATERIAL_FIRST_SESSION } from "./tutorials/material-first-session";
import { TECHNOLOGY_RESEARCH_CATALOG } from "./technologies/technology-path-catalog";
import { validateTechnologyContentGrants } from "./validation/technology-content-grants-validation";

const ITEMS = Object.freeze([
  ...FIVE_RESOURCE_ITEMS,
  ...FRONTIER_ITEMS,
  ...STEAM_ITEMS,
  ...ELECTRIC_ITEMS,
  ...AUTOMATION_ITEMS,
  ...PLANETARY_ITEMS,
  ...STARSEED_ITEMS
]);
const RESOURCE_NODES = Object.freeze([
  ...FIVE_RESOURCE_NODES,
  ...FRONTIER_RESOURCE_NODES,
  ...STEAM_RESOURCE_NODES,
  ...ELECTRIC_RESOURCE_NODES,
  ...AUTOMATION_RESOURCE_NODES,
  ...PLANETARY_RESOURCE_NODES,
  ...STARSEED_RESOURCE_NODES
]);
const BUILDINGS = Object.freeze([
  ...MATERIAL_BUILDINGS,
  ...FRONTIER_BUILDINGS,
  ...STEAM_BUILDINGS,
  ...ELECTRIC_BUILDINGS,
  ...AUTOMATION_BUILDINGS,
  ...PLANETARY_BUILDINGS,
  ...STARSEED_BUILDINGS
]);
const RECIPES = Object.freeze([
  ...MATERIAL_RECIPES,
  ...FRONTIER_RECIPES,
  ...STEAM_RECIPES,
  ...ELECTRIC_RECIPES,
  ...AUTOMATION_RECIPES,
  ...PLANETARY_RECIPES,
  ...STARSEED_RECIPES
]);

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
  ...MATERIAL_BUILD_CATALOG_CATEGORIES.map(
    (category) => category.iconAssetId
  ),
  ...MATERIAL_BUILD_CATALOG_GROUPS.map(
    (group) => group.iconAssetId
  ),
  ...STEAM_ELECTRIC_BUILD_CATALOG_GROUPS.map(
    (group) => group.iconAssetId
  ),
  ...AUTOMATION_BUILD_CATALOG_GROUPS.map(
    (group) => group.iconAssetId
  ),
  ...PLANETARY_BUILD_CATALOG_GROUPS.map(
    (group) => group.iconAssetId
  ),
  ...STARSEED_BUILD_CATALOG_GROUPS.map(
    (group) => group.iconAssetId
  )
];

export const CONTENT_CATALOG: ContentCatalog = Object.freeze({
  contentVersion: "materials.8.3.0-fireseed-frontier-steam-electric-automation-planetary-starseed-fireseed-tech-costs",
  items: ITEMS,
  resourceNodes: RESOURCE_NODES,
  resourceDistribution: MATERIAL_RESOURCE_DISTRIBUTION,
  buildings: BUILDINGS,
  buildCatalogCategories: MATERIAL_BUILD_CATALOG_CATEGORIES,
  buildCatalogGroups: Object.freeze([
    ...MATERIAL_BUILD_CATALOG_GROUPS,
    ...STEAM_ELECTRIC_BUILD_CATALOG_GROUPS,
    ...AUTOMATION_BUILD_CATALOG_GROUPS,
    ...PLANETARY_BUILD_CATALOG_GROUPS,
    ...STARSEED_BUILD_CATALOG_GROUPS
  ]),
  buildCatalogEntries: Object.freeze([
    ...MATERIAL_BUILD_CATALOG_ENTRIES,
    ...FRONTIER_BUILD_CATALOG_ENTRIES,
    ...STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES,
    ...AUTOMATION_BUILD_CATALOG_ENTRIES,
    ...PLANETARY_BUILD_CATALOG_ENTRIES,
    ...STARSEED_BUILD_CATALOG_ENTRIES
  ]),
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
  "materials.8.3.0-fireseed-frontier-steam-electric-automation-planetary-starseed-fireseed-tech-costs"
);
