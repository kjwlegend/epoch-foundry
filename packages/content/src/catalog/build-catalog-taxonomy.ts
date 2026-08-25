import type {
  BuildCatalogCategoryDefinition,
  BuildCatalogGroupDefinition
} from "../build-catalog/build-catalog-model";

export const MATERIAL_BUILD_CATALOG_CATEGORIES:
  readonly BuildCatalogCategoryDefinition[] = [
    {
      id: "build-category.gathering",
      nameKey: "content.build-category.gathering.name",
      iconAssetId: "asset.building.extractor.basic",
      order: 10
    },
    {
      id: "build-category.logistics",
      nameKey: "content.build-category.logistics.name",
      iconAssetId: "asset.building.transport-belt",
      order: 20
    },
    {
      id: "build-category.production",
      nameKey: "content.build-category.production.name",
      iconAssetId:
        "asset.building.processor.material-converter",
      order: 30
    },
    {
      id: "build-category.facilities",
      nameKey: "content.build-category.facilities.name",
      iconAssetId: "asset.building.facility.research-core",
      order: 40
    },
    {
      id: "build-category.combat",
      nameKey: "content.build-category.combat.name",
      iconAssetId: "asset.building.fireseed.scouting-outpost",
      order: 50
    }
  ];

export const MATERIAL_BUILD_CATALOG_GROUPS:
  readonly BuildCatalogGroupDefinition[] = [
    group(
      "build-group.facilities.lighting",
      "build-category.facilities",
      "content.build-group.facilities.lighting.name",
      "asset.building.facility.research-core",
      5
    ),
    group(
      "build-group.gathering.general",
      "build-category.gathering",
      "content.build-group.gathering.general.name",
      "asset.building.extractor.basic",
      10
    ),
    group(
      "build-group.gathering.forestry",
      "build-category.gathering",
      "content.build-group.gathering.forestry.name",
      "asset.building.extractor.forestry",
      20
    ),
    group(
      "build-group.gathering.surface-mining",
      "build-category.gathering",
      "content.build-group.gathering.surface-mining.name",
      "asset.building.extractor.surface-mine",
      30
    ),
    group(
      "build-group.logistics.transport",
      "build-category.logistics",
      "content.build-group.logistics.transport.name",
      "asset.building.transport-belt",
      10
    ),
    group(
      "build-group.logistics.distribution",
      "build-category.logistics",
      "content.build-group.logistics.distribution.name",
      "asset.building.transport-belt",
      20
    ),
    group(
      "build-group.logistics.storage",
      "build-category.logistics",
      "content.build-group.logistics.storage.name",
      "asset.building.transport-belt",
      30
    ),
    group(
      "build-group.production.conversion",
      "build-category.production",
      "content.build-group.production.conversion.name",
      "asset.building.processor.material-converter",
      10
    ),
    group(
      "build-group.production.assembly",
      "build-category.production",
      "content.build-group.production.assembly.name",
      "asset.building.processor.material-converter",
      20
    ),
    group(
      "build-group.facilities.region",
      "build-category.facilities",
      "content.build-group.facilities.region.name",
      "asset.building.facility.research-core",
      10
    ),
    group(
      "build-group.facilities.recycling",
      "build-category.facilities",
      "content.build-group.facilities.recycling.name",
      "asset.building.facility.research-core",
      20
    ),
    group(
      "build-group.combat.perimeter",
      "build-category.combat",
      "content.build-group.combat.perimeter.name",
      "asset.building.fireseed.scouting-outpost",
      10
    )
  ];

function group(
  id: BuildCatalogGroupDefinition["id"],
  categoryId: BuildCatalogGroupDefinition["categoryId"],
  nameKey: BuildCatalogGroupDefinition["nameKey"],
  iconAssetId: BuildCatalogGroupDefinition["iconAssetId"],
  order: number
): BuildCatalogGroupDefinition {
  return { id, categoryId, nameKey, iconAssetId, order };
}
