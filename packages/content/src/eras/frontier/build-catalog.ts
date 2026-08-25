import type { EraBuildCatalogSlice } from "../../catalog/era-content-slice";
import type { BuildCatalogEntryDefinition } from "../../build-catalog/build-catalog-model";

export const FRONTIER_BUILD_CATALOG_ENTRIES:
  readonly BuildCatalogEntryDefinition[] = Object.freeze([
    entry("building.extractor.surface-mine", "build-group.gathering.surface-mining", 10),
    entry("building.frontier.frontier-quarry", "build-group.gathering.surface-mining", 20),
    entry("building.frontier.extractor-quartz-sand", "build-group.gathering.surface-mining", 30),
    entry("building.frontier.extractor-sulfur-clay", "build-group.gathering.surface-mining", 40),
    entry("building.frontier.extractor-hardwood", "build-group.gathering.surface-mining", 50),
    entry("building.frontier.extractor-mineral-fiber", "build-group.gathering.surface-mining", 60),
    entry("building.frontier.ore-smelter", "build-group.production.conversion", 20),
    entry("building.frontier.lime-kiln", "build-group.production.conversion", 30),
    entry("building.frontier.glassworks", "build-group.production.conversion", 40),
    entry("building.frontier.fiber-loom", "build-group.production.conversion", 50),
    entry("building.frontier.frame-assembler", "build-group.production.assembly", 10),
    entry("building.frontier.mechanical-workshop", "build-group.production.assembly", 20),
    entry("building.frontier.precision-bench", "build-group.production.assembly", 30),
    entry("building.frontier.roadworks-yard", "build-group.production.assembly", 40),
    entry("building.frontier.frontier-laboratory", "build-group.facilities.region", 20),
    entry("building.frontier.frontier-civic-hall", "build-group.facilities.region", 30),
    entry("building.frontier.enclosed-lantern", "build-group.facilities.lighting", 30)
  ]);

function entry(
  buildingId: BuildCatalogEntryDefinition["buildingId"],
  groupId: BuildCatalogEntryDefinition["groupId"],
  order: number
): BuildCatalogEntryDefinition {
  return { buildingId, groupId, order, revealPolicy: "visible" };
}

export const FRONTIER_ERA_BUILD_CATALOG = Object.freeze({
  categories: Object.freeze([]),
  groups: Object.freeze([]),
  entries: FRONTIER_BUILD_CATALOG_ENTRIES
} satisfies EraBuildCatalogSlice);
