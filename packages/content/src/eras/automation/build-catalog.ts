import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import type { BuildCatalogEntryDefinition, BuildCatalogGroupDefinition } from "../../build-catalog/build-catalog-model";

export const AUTOMATION_BUILD_CATALOG_GROUPS: readonly BuildCatalogGroupDefinition[] = Object.freeze([
  { id: "build-group.gathering.automation", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.automation.name", iconAssetId: "asset.building.extractor.deep-mine", order: 300 },
  { id: "build-group.production.automation", categoryId: "build-category.production", nameKey: "content.build-group.production.automation.name", iconAssetId: "asset.building.automation.precision-refiner", order: 310 },
  { id: "build-group.construction.automation", categoryId: "build-category.production", nameKey: "content.build-group.construction.automation.name", iconAssetId: "asset.building.automation.circuit-assembler", order: 320 },
  { id: "build-group.research.automation", categoryId: "build-category.facilities", nameKey: "content.build-group.research.automation.name", iconAssetId: "asset.building.automation.control-center", order: 330 },
]);

export const AUTOMATION_BUILD_CATALOG_ENTRIES: readonly BuildCatalogEntryDefinition[] = Object.freeze([
  { buildingId: "building.extractor.deep-mine", groupId: "build-group.gathering.automation", order: 300, revealPolicy: "visible" },
  { buildingId: "building.automation.precision-refiner", groupId: "build-group.production.automation", order: 301, revealPolicy: "visible" },
  { buildingId: "building.automation.magnet-sinterer", groupId: "build-group.production.automation", order: 302, revealPolicy: "visible" },
  { buildingId: "building.automation.cell-plant", groupId: "build-group.production.automation", order: 303, revealPolicy: "visible" },
  { buildingId: "building.automation.polymer-reactor", groupId: "build-group.production.automation", order: 304, revealPolicy: "visible" },
  { buildingId: "building.automation.circuit-assembler", groupId: "build-group.construction.automation", order: 305, revealPolicy: "visible" },
  { buildingId: "building.automation.mechatronics-bay", groupId: "build-group.construction.automation", order: 306, revealPolicy: "visible" },
  { buildingId: "building.automation.knowledge-compiler", groupId: "build-group.construction.automation", order: 307, revealPolicy: "visible" },
  { buildingId: "building.automation.control-center", groupId: "build-group.research.automation", order: 308, revealPolicy: "visible" },
  { buildingId: "building.automation.automated-depot", groupId: "build-group.construction.automation", order: 309, revealPolicy: "visible" },
  { buildingId: "building.automation.autonomy-command", groupId: "build-group.construction.automation", order: 310, revealPolicy: "visible" },
  { buildingId: "building.automation.extractor-cobalt-ore", groupId: "build-group.gathering.automation", order: 311, revealPolicy: "visible" },
  { buildingId: "building.automation.extractor-lithium-brine", groupId: "build-group.gathering.automation", order: 312, revealPolicy: "visible" },
  { buildingId: "building.automation.extractor-optical-crystal", groupId: "build-group.gathering.automation", order: 313, revealPolicy: "visible" },
  { buildingId: "building.automation.extractor-polymer-feedstock", groupId: "build-group.gathering.automation", order: 314, revealPolicy: "visible" },
]);

export const AUTOMATION_ERA_BUILD_CATALOG = Object.freeze({
  categories: Object.freeze([]),
  groups: AUTOMATION_BUILD_CATALOG_GROUPS,
  entries: AUTOMATION_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);
