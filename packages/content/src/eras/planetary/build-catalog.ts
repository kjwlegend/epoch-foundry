import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import type {
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "../../build-catalog/build-catalog-model";

export const PLANETARY_BUILD_CATALOG_GROUPS: readonly BuildCatalogGroupDefinition[] = Object.freeze([
  { id: "build-group.gathering.planetary", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.planetary.name", iconAssetId: "asset.building.planetary.biosampler.catalog-thumbnail", order: 400 },
  { id: "build-group.production.planetary", categoryId: "build-category.production", nameKey: "content.build-group.production.planetary.name", iconAssetId: "asset.building.planetary.bioreactor.catalog-thumbnail", order: 410 },
  { id: "build-group.construction.planetary", categoryId: "build-category.production", nameKey: "content.build-group.construction.planetary.name", iconAssetId: "asset.building.planetary.composite-press.catalog-thumbnail", order: 420 },
  { id: "build-group.research.planetary", categoryId: "build-category.facilities", nameKey: "content.build-group.research.planetary.name", iconAssetId: "asset.building.planetary.ecological-institute.catalog-thumbnail", order: 430 }
]);

const GATHERING_IDS = new Set([
  "building.planetary.biosampler",
  "building.planetary.extractor-titanium-sand",
  "building.planetary.extractor-atmospheric-nitrogen",
  "building.planetary.extractor-saline-water",
  "building.planetary.extractor-microbial-culture"
]);
const PRODUCTION_IDS = new Set([
  "building.planetary.bioreactor",
  "building.planetary.titanium-smelter",
  "building.planetary.water-purifier",
  "building.planetary.nutrient-cultivator"
]);
const RESEARCH_IDS = new Set(["building.planetary.ecological-institute"]);

const BUILDING_IDS = [
  "building.planetary.biosampler",
  "building.planetary.bioreactor",
  "building.planetary.titanium-smelter",
  "building.planetary.water-purifier",
  "building.planetary.nutrient-cultivator",
  "building.planetary.composite-press",
  "building.planetary.life-support-assembler",
  "building.planetary.orbital-fabricator",
  "building.planetary.ecological-institute",
  "building.planetary.orbital-yard",
  "building.planetary.extractor-titanium-sand",
  "building.planetary.extractor-atmospheric-nitrogen",
  "building.planetary.extractor-saline-water",
  "building.planetary.extractor-microbial-culture"
] as const;

export const PLANETARY_BUILD_CATALOG_ENTRIES: readonly BuildCatalogEntryDefinition[] =
  Object.freeze(BUILDING_IDS.map((buildingId, index) => ({
    buildingId,
    groupId: (GATHERING_IDS.has(buildingId)
      ? "build-group.gathering.planetary"
      : PRODUCTION_IDS.has(buildingId)
        ? "build-group.production.planetary"
        : RESEARCH_IDS.has(buildingId)
          ? "build-group.research.planetary"
          : "build-group.construction.planetary") as `build-group.${string}`,
    order: 400 + index,
    revealPolicy: "visible" as const
  })));

export const PLANETARY_ERA_BUILD_CATALOG = Object.freeze({
  categories: Object.freeze([]),
  groups: PLANETARY_BUILD_CATALOG_GROUPS,
  entries: PLANETARY_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);
