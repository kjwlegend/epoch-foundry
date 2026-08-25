import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import type {
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "../../build-catalog/build-catalog-model";

export const STEAM_BUILD_CATALOG_GROUPS:
  readonly BuildCatalogGroupDefinition[] = Object.freeze([
  { id: "build-group.gathering.steam-heavy-extraction", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.steam-heavy-extraction.name", iconAssetId: "asset.building.steam.heavy-extractor", order: 100 },
  { id: "build-group.production.steam-primary", categoryId: "build-category.production", nameKey: "content.build-group.production.steam-primary.name", iconAssetId: "asset.building.steam.coking-oven", order: 110 },
  { id: "build-group.production.steam-specialized", categoryId: "build-category.production", nameKey: "content.build-group.production.steam-specialized.name", iconAssetId: "asset.building.steam.catalytic-carbonizer", order: 120 },
  { id: "build-group.production.steam-assembly", categoryId: "build-category.production", nameKey: "content.build-group.production.steam-assembly.name", iconAssetId: "asset.building.steam.heavy-press", order: 130 },
  { id: "build-group.production.steam-complex", categoryId: "build-category.production", nameKey: "content.build-group.production.steam-complex.name", iconAssetId: "asset.building.steam.turbine-shop", order: 140 },
  { id: "build-group.research.steam", categoryId: "build-category.facilities", nameKey: "content.build-group.research.steam.name", iconAssetId: "asset.building.steam.thermal-institute", order: 150 },
  { id: "build-group.civilization.era-project", categoryId: "build-category.facilities", nameKey: "content.build-group.civilization.era-project.name", iconAssetId: "asset.building.steam.steam-power-house", order: 160 },
  { id: "build-group.gathering.steam-specialist", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.steam-specialist.name", iconAssetId: "asset.building.steam.extractor-graphite", order: 170 },
]);

export const STEAM_BUILD_CATALOG_ENTRIES:
  readonly BuildCatalogEntryDefinition[] = Object.freeze([
  { buildingId: "building.steam.heavy-extractor", groupId: "build-group.gathering.steam-heavy-extraction", order: 31, revealPolicy: "visible" },
  { buildingId: "building.steam.coking-oven", groupId: "build-group.production.steam-primary", order: 33, revealPolicy: "visible" },
  { buildingId: "building.steam.enzyme-vat", groupId: "build-group.production.steam-primary", order: 34, revealPolicy: "visible" },
  { buildingId: "building.steam.catalytic-carbonizer", groupId: "build-group.production.steam-specialized", order: 35, revealPolicy: "visible" },
  { buildingId: "building.steam.refractory-kiln", groupId: "build-group.production.steam-specialized", order: 36, revealPolicy: "visible" },
  { buildingId: "building.steam.heavy-press", groupId: "build-group.production.steam-assembly", order: 37, revealPolicy: "visible" },
  { buildingId: "building.steam.boiler-works", groupId: "build-group.production.steam-assembly", order: 38, revealPolicy: "visible" },
  { buildingId: "building.steam.turbine-shop", groupId: "build-group.production.steam-complex", order: 39, revealPolicy: "visible" },
  { buildingId: "building.steam.thermal-institute", groupId: "build-group.research.steam", order: 40, revealPolicy: "visible" },
  { buildingId: "building.steam.steam-power-house", groupId: "build-group.civilization.era-project", order: 43, revealPolicy: "visible" },
  { buildingId: "building.steam.extractor-graphite", groupId: "build-group.gathering.steam-specialist", order: 104, revealPolicy: "visible" },
  { buildingId: "building.steam.extractor-sulfur-crystal", groupId: "build-group.gathering.steam-specialist", order: 105, revealPolicy: "visible" },
  { buildingId: "building.steam.extractor-hot-spring-brine", groupId: "build-group.gathering.steam-specialist", order: 106, revealPolicy: "visible" },
  { buildingId: "building.steam.extractor-iron-rich-clay", groupId: "build-group.gathering.steam-specialist", order: 107, revealPolicy: "visible" },
]);

export const STEAM_ERA_BUILD_CATALOG = Object.freeze({
  categories: Object.freeze([]),
  groups: STEAM_BUILD_CATALOG_GROUPS,
  entries: STEAM_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);
