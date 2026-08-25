import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import {
  MATERIAL_BUILD_CATALOG_CATEGORIES,
  MATERIAL_BUILD_CATALOG_GROUPS
} from "../../catalog/build-catalog-taxonomy";
import type { BuildCatalogEntryDefinition } from "../../build-catalog/build-catalog-model";

export const FIRESEED_BUILD_CATALOG_ENTRIES:
  readonly BuildCatalogEntryDefinition[] = [
    entry(
      "building.extractor",
      "build-group.gathering.general",
      10
    ),
    entry("building.fireseed.extractor-river-clay", "build-group.gathering.general", 20),
    entry("building.fireseed.extractor-flint", "build-group.gathering.general", 30),
    entry("building.fireseed.extractor-moss-gel", "build-group.gathering.general", 40),
    entry("building.fireseed.extractor-salt-crystal", "build-group.gathering.general", 50),
    entry(
      "building.extractor.forestry",
      "build-group.gathering.forestry",
      10
    ),
    entry(
      "building.belt",
      "build-group.logistics.transport",
      10
    ),
    entry(
      "building.logistics.three-phase-splitter",
      "build-group.logistics.distribution",
      10
    ),
    entry(
      "building.logistics.four-phase-splitter",
      "build-group.logistics.distribution",
      20
    ),
    entry(
      "building.processor.material-converter",
      "build-group.production.conversion",
      10
    ),
    entry("building.fireseed.torch", "build-group.facilities.lighting", 10),
    entry("building.fireseed.campfire", "build-group.facilities.lighting", 20),
    entry(
      "building.fireseed.scouting-outpost",
      "build-group.combat.perimeter",
      10
    ),
    entry(
      "building.fireseed.palisade-fence",
      "build-group.combat.perimeter",
      20
    )
  ];

export const FIRESEED_ERA_BUILD_CATALOG = Object.freeze({
  categories: MATERIAL_BUILD_CATALOG_CATEGORIES,
  groups: MATERIAL_BUILD_CATALOG_GROUPS,
  entries: FIRESEED_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);

function entry(
  buildingId: BuildCatalogEntryDefinition["buildingId"],
  groupId: BuildCatalogEntryDefinition["groupId"],
  order: number,
  revealPolicy: BuildCatalogEntryDefinition["revealPolicy"] = "visible"
): BuildCatalogEntryDefinition {
  return {
    buildingId,
    groupId,
    order,
    revealPolicy
  };
}
