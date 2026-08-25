import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import type {
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "../../build-catalog/build-catalog-model";

export const ELECTRIC_BUILD_CATALOG_GROUPS:
  readonly BuildCatalogGroupDefinition[] = Object.freeze([
  { id: "build-group.gathering.electric-conductive", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.electric-conductive.name", iconAssetId: "asset.building.electric.conductive-mine", order: 180 },
  { id: "build-group.production.electric-primary", categoryId: "build-category.production", nameKey: "content.build-group.production.electric-primary.name", iconAssetId: "asset.building.electric.wire-mill", order: 190 },
  { id: "build-group.production.electric-specialized", categoryId: "build-category.production", nameKey: "content.build-group.production.electric-specialized.name", iconAssetId: "asset.building.electric.wafer-furnace", order: 200 },
  { id: "build-group.construction.electric-components", categoryId: "build-category.production", nameKey: "content.build-group.construction.electric-components.name", iconAssetId: "asset.building.electric.coil-winder", order: 210 },
  { id: "build-group.construction.electric-complex", categoryId: "build-category.production", nameKey: "content.build-group.construction.electric-complex.name", iconAssetId: "asset.building.electric.switchgear-shop", order: 220 },
  { id: "build-group.research.electric", categoryId: "build-category.facilities", nameKey: "content.build-group.research.electric.name", iconAssetId: "asset.building.electric.electrical-lab", order: 230 },
  { id: "build-group.infrastructure.electric-storage-components", categoryId: "build-category.facilities", nameKey: "content.build-group.infrastructure.electric-storage-components.name", iconAssetId: "asset.building.electric.battery-station", order: 240 },
  { id: "build-group.civilization.electric-era-engineering", categoryId: "build-category.facilities", nameKey: "content.build-group.civilization.electric-era-engineering.name", iconAssetId: "asset.building.electric.electrification-hall", order: 250 },
  { id: "build-group.gathering.electric-selective", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.electric-selective.name", iconAssetId: "asset.building.electric.extractor-nickel-ore", order: 260 },
  { id: "build-group.gathering.electric-crystal", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.electric-crystal.name", iconAssetId: "asset.building.electric.extractor-silver-sand", order: 270 },
]);

export const ELECTRIC_BUILD_CATALOG_ENTRIES:
  readonly BuildCatalogEntryDefinition[] = Object.freeze([
  { buildingId: "building.electric.conductive-mine", groupId: "build-group.gathering.electric-conductive", order: 44, revealPolicy: "visible" },
  { buildingId: "building.electric.wire-mill", groupId: "build-group.production.electric-primary", order: 46, revealPolicy: "visible" },
  { buildingId: "building.electric.electroplating-bath", groupId: "build-group.production.electric-primary", order: 47, revealPolicy: "visible" },
  { buildingId: "building.electric.wafer-furnace", groupId: "build-group.production.electric-specialized", order: 48, revealPolicy: "visible" },
  { buildingId: "building.electric.insulation-press", groupId: "build-group.production.electric-specialized", order: 49, revealPolicy: "visible" },
  { buildingId: "building.electric.coil-winder", groupId: "build-group.construction.electric-components", order: 50, revealPolicy: "visible" },
  { buildingId: "building.electric.power-assembler", groupId: "build-group.construction.electric-components", order: 51, revealPolicy: "visible" },
  { buildingId: "building.electric.switchgear-shop", groupId: "build-group.construction.electric-complex", order: 52, revealPolicy: "visible" },
  { buildingId: "building.electric.electrical-lab", groupId: "build-group.research.electric", order: 53, revealPolicy: "visible" },
  { buildingId: "building.electric.battery-station", groupId: "build-group.infrastructure.electric-storage-components", order: 54, revealPolicy: "visible" },
  { buildingId: "building.electric.electrification-hall", groupId: "build-group.civilization.electric-era-engineering", order: 56, revealPolicy: "visible" },
  { buildingId: "building.electric.extractor-nickel-ore", groupId: "build-group.gathering.electric-selective", order: 108, revealPolicy: "visible" },
  { buildingId: "building.electric.extractor-mica", groupId: "build-group.gathering.electric-selective", order: 109, revealPolicy: "visible" },
  { buildingId: "building.electric.extractor-silver-sand", groupId: "build-group.gathering.electric-crystal", order: 110, revealPolicy: "visible" },
  { buildingId: "building.electric.extractor-quartz-crystal", groupId: "build-group.gathering.electric-crystal", order: 111, revealPolicy: "visible" },
]);

export const ELECTRIC_ERA_BUILD_CATALOG = Object.freeze({
  categories: Object.freeze([]),
  groups: ELECTRIC_BUILD_CATALOG_GROUPS,
  entries: ELECTRIC_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);
