import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import type {
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "../../build-catalog/build-catalog-model";

export const STARSEED_BUILD_CATALOG_GROUPS: readonly BuildCatalogGroupDefinition[] = Object.freeze([
  { id: "build-group.gathering.starseed", categoryId: "build-category.gathering", nameKey: "content.build-group.gathering.starseed.name", iconAssetId: "asset.building.starseed.regolith-harvester.catalog-thumbnail", order: 500 },
  { id: "build-group.production.starseed", categoryId: "build-category.production", nameKey: "content.build-group.production.starseed.name", iconAssetId: "asset.building.starseed.superconductor-foundry.catalog-thumbnail", order: 510 },
  { id: "build-group.construction.starseed", categoryId: "build-category.production", nameKey: "content.build-group.construction.starseed.name", iconAssetId: "asset.building.starseed.ark-module-dock.catalog-thumbnail", order: 520 },
  { id: "build-group.research.starseed", categoryId: "build-category.facilities", nameKey: "content.build-group.research.starseed.name", iconAssetId: "asset.building.starseed.navigation-observatory.catalog-thumbnail", order: 530 }
]);

const GATHERING_IDS = new Set([
  "building.starseed.regolith-harvester",
  "building.starseed.extractor-superconductive-ore",
  "building.starseed.extractor-stellar-ice",
  "building.starseed.extractor-vacuum-ceramic-dust",
  "building.starseed.extractor-archive-culture"
]);
const PRODUCTION_IDS = new Set([
  "building.starseed.superconductor-foundry",
  "building.starseed.fusion-pellet-plant",
  "building.starseed.vacuum-ceramic-furnace",
  "building.starseed.genomic-weaver"
]);
const RESEARCH_IDS = new Set(["building.starseed.navigation-observatory"]);

const BUILDING_IDS = [
  "building.starseed.regolith-harvester",
  "building.starseed.superconductor-foundry",
  "building.starseed.fusion-pellet-plant",
  "building.starseed.vacuum-ceramic-furnace",
  "building.starseed.genomic-weaver",
  "building.starseed.ark-module-dock",
  "building.starseed.propulsion-assembly",
  "building.starseed.archive-synthesizer",
  "building.starseed.navigation-observatory",
  "building.starseed.launch-manifold",
  "building.starseed.extractor-superconductive-ore",
  "building.starseed.extractor-stellar-ice",
  "building.starseed.extractor-vacuum-ceramic-dust",
  "building.starseed.extractor-archive-culture"
] as const;

export const STARSEED_BUILD_CATALOG_ENTRIES: readonly BuildCatalogEntryDefinition[] =
  Object.freeze(BUILDING_IDS.map((buildingId, index) => ({
    buildingId,
    groupId: (GATHERING_IDS.has(buildingId)
      ? "build-group.gathering.starseed"
      : PRODUCTION_IDS.has(buildingId)
        ? "build-group.production.starseed"
        : RESEARCH_IDS.has(buildingId)
          ? "build-group.research.starseed"
          : "build-group.construction.starseed") as `build-group.${string}`,
    order: 500 + index,
    revealPolicy: "visible" as const
  })));

export const STARSEED_ERA_BUILD_CATALOG = Object.freeze({
  categories: Object.freeze([]),
  groups: STARSEED_BUILD_CATALOG_GROUPS,
  entries: STARSEED_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);
