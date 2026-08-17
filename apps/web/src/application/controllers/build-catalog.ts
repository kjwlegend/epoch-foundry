import {
  CONTENT_CATALOG,
  type BuildingDefinition,
  type ContentCatalog,
  type LocalizationKey
} from "@fluxloom/content";
import type {
  BuildingDefinitionId,
  BuildingRuntimeKind,
  SimulationSummarySnapshot
} from "@fluxloom/sim";
import {
  buildingHotkey,
  buildingShortcutByIndex
} from "./build-catalog-shortcuts";
import {
  DEFAULT_CORE_KEYBINDINGS,
  type CoreKeyBindings
} from "../input/core-keybindings";
import type { ToolSelection } from "./build-tool-model";

export type BuildCategory = "gather" | "build" | "process" | "facility";

export type BuildingCardGlyph =
  | "belt"
  | "extractor-basic"
  | "extractor-forestry"
  | "extractor-river-clay"
  | "extractor-flint"
  | "extractor-moss-gel"
  | "extractor-salt-crystal"
  | "extractor-surface-mine"
  | "frontier-quarry"
  | "extractor-quartz-sand"
  | "extractor-sulfur-clay"
  | "extractor-hardwood"
  | "extractor-mineral-fiber"
  | "material-converter"
  | "fireseed-torch"
  | "fireseed-campfire"
  | "three-phase-splitter"
  | "four-phase-splitter"
  | "frontier-ore-smelter"
  | "frontier-lime-kiln"
  | "frontier-glassworks"
  | "frontier-fiber-loom"
  | "frontier-frame-assembler"
  | "frontier-mechanical-workshop"
  | "frontier-precision-bench"
  | "frontier-laboratory"
  | "frontier-roadworks-yard"
  | "frontier-civic-hall"
  | "frontier-enclosed-lantern"
  | "published-identity";

export type BuildingCardFunction =
  | "transport"
  | "universal-extraction"
  | "renewable-wood"
  | "river-clay-sampling"
  | "flint-quarrying"
  | "moss-gel-extraction"
  | "salt-crystal-extraction"
  | "surface-iron-extraction"
  | "limestone-quarrying"
  | "quartz-sand-extraction"
  | "sulfur-clay-extraction"
  | "hardwood-extraction"
  | "mineral-fiber-extraction"
  | "material-conversion"
  | "presentation-light"
  | "distribution"
  | "ore-smelting"
  | "lime-burning"
  | "glass-forming"
  | "fiber-weaving"
  | "frame-assembly"
  | "mechanical-assembly"
  | "precision-assembly"
  | "frontier-research"
  | "roadworks"
  | "civic-facility"
  | "frontier-lighting"
  | "catalog-defined";

export interface BuildingCardView {
  readonly buildingId: BuildingDefinitionId;
  readonly runtimeKind: BuildingRuntimeKind;
  readonly category: BuildCategory;
  readonly nameKey: LocalizationKey;
  readonly descriptionKey: LocalizationKey;
  readonly glyph: BuildingCardGlyph;
  readonly function: BuildingCardFunction;
  readonly footprintLabel: string;
  readonly unlockObjectiveKey: LocalizationKey | null;
  readonly hotkey: string | null;
  readonly locked: boolean;
}

export const HUB_BUILDING_ID =
  "building.hub" satisfies BuildingDefinitionId;

const PLACEABLE_BUILDINGS =
  placeableBuildings(CONTENT_CATALOG);

export function buildingCards(
  snapshot: SimulationSummarySnapshot,
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): readonly BuildingCardView[] {
  const unlocked = new Set(
    snapshot.progression.unlockedContentIds
  );
  return PLACEABLE_BUILDINGS.map((definition) => ({
    buildingId: definition.id,
    runtimeKind: definition.runtimeKind,
    category: legacyDockCategoryFor(definition.id),
    nameKey: definition.nameKey,
    descriptionKey: definition.descriptionKey,
    glyph: buildingCardGlyphFor(definition.id),
    function: buildingCardFunctionFor(definition.id),
    footprintLabel: footprintLabelFor(definition),
    unlockObjectiveKey: unlockObjectiveKeyFor(definition),
    hotkey: buildingHotkey(definition.id, bindings),
    locked: !unlocked.has(definition.id)
  }));
}

export function buildingDefinition(
  buildingId: BuildingDefinitionId,
  catalog: ContentCatalog = CONTENT_CATALOG
): BuildingDefinition | null {
  return (
    catalog.buildings.find(
      (definition) => definition.id === buildingId
    ) ?? null
  );
}

export function activeBuildingRuntimeKind(
  definition: BuildingDefinition
): BuildingRuntimeKind | null {
  const runtimeKind = definition.runtimeKind;
  return runtimeKind === "belt" ||
    runtimeKind === "extractor" ||
    runtimeKind === "tuner" ||
    runtimeKind === "splitter" ||
    runtimeKind === "splitter-four-phase" ||
    runtimeKind === "passive"
    ? runtimeKind
    : null;
}

export function buildingSelection(
  buildingId: BuildingDefinitionId
): ToolSelection {
  return { type: "building", buildingId };
}

export function defaultToolSelection(
  _catalog: ContentCatalog = CONTENT_CATALOG
): ToolSelection {
  return { type: "operation", tool: "inspect" };
}

export function buildingShortcut(
  index: number,
  _bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): ToolSelection | null {
  return buildingShortcutByIndex(index);
}

export function isBuildingUnlocked(
  snapshot: SimulationSummarySnapshot,
  buildingId: BuildingDefinitionId,
  catalog: ContentCatalog = CONTENT_CATALOG
): boolean {
  return (
    buildingDefinition(buildingId, catalog) !== null &&
    snapshot.progression.unlockedContentIds.includes(buildingId)
  );
}

function hasBuildCatalogEntry(
  buildingId: BuildingDefinitionId,
  catalog: ContentCatalog = CONTENT_CATALOG
): boolean {
  return catalog.buildCatalogEntries.some(
    (entry) => entry.buildingId === buildingId
  );
}

function placeableBuildings(
  catalog: ContentCatalog
): readonly (
  BuildingDefinition & {
    readonly runtimeKind: BuildingRuntimeKind;
    readonly placeable: true;
  }
)[] {
  return catalog.buildings.filter(
    (
      definition
    ): definition is BuildingDefinition & {
      readonly runtimeKind: BuildingRuntimeKind;
      readonly placeable: true;
    } =>
      definition.placeable &&
      activeBuildingRuntimeKind(definition) !== null &&
      hasBuildCatalogEntry(definition.id, catalog)
  );
}

function legacyDockCategoryFor(
  buildingId: BuildingDefinitionId
): BuildCategory {
  const entry = CONTENT_CATALOG.buildCatalogEntries.find(
    (candidate) => candidate.buildingId === buildingId
  );
  const group = CONTENT_CATALOG.buildCatalogGroups.find(
    (candidate) => candidate.id === entry?.groupId
  );
  if (group?.categoryId === "build-category.gathering") {
    return "gather";
  }
  if (group?.categoryId === "build-category.logistics") {
    return "build";
  }
  if (group?.categoryId === "build-category.production") {
    return "process";
  }
  if (group?.categoryId === "build-category.facilities") {
    return "facility";
  }
  if (group?.categoryId === "build-category.combat") {
    return "facility";
  }
  throw new Error(
    `Current dock cannot project catalog category for ${buildingId}`
  );
}

export function buildingCardGlyphFor(
  buildingId: BuildingDefinitionId
): BuildingCardGlyph {
  switch (buildingId) {
    case "building.belt":
      return "belt";
    case "building.extractor":
      return "extractor-basic";
    case "building.extractor.forestry":
      return "extractor-forestry";
    case "building.fireseed.extractor-river-clay":
      return "extractor-river-clay";
    case "building.fireseed.extractor-flint":
      return "extractor-flint";
    case "building.fireseed.extractor-moss-gel":
      return "extractor-moss-gel";
    case "building.fireseed.extractor-salt-crystal":
      return "extractor-salt-crystal";
    case "building.extractor.surface-mine":
      return "extractor-surface-mine";
    case "building.frontier.frontier-quarry":
      return "frontier-quarry";
    case "building.frontier.extractor-quartz-sand":
      return "extractor-quartz-sand";
    case "building.frontier.extractor-sulfur-clay":
      return "extractor-sulfur-clay";
    case "building.frontier.extractor-hardwood":
      return "extractor-hardwood";
    case "building.frontier.extractor-mineral-fiber":
      return "extractor-mineral-fiber";
    case "building.processor.material-converter":
      return "material-converter";
    case "building.fireseed.torch":
      return "fireseed-torch";
    case "building.fireseed.campfire":
      return "fireseed-campfire";
    case "building.logistics.three-phase-splitter":
      return "three-phase-splitter";
    case "building.logistics.four-phase-splitter":
      return "four-phase-splitter";
    case "building.frontier.ore-smelter":
      return "frontier-ore-smelter";
    case "building.frontier.lime-kiln":
      return "frontier-lime-kiln";
    case "building.frontier.glassworks":
      return "frontier-glassworks";
    case "building.frontier.fiber-loom":
      return "frontier-fiber-loom";
    case "building.frontier.frame-assembler":
      return "frontier-frame-assembler";
    case "building.frontier.mechanical-workshop":
      return "frontier-mechanical-workshop";
    case "building.frontier.precision-bench":
      return "frontier-precision-bench";
    case "building.frontier.frontier-laboratory":
      return "frontier-laboratory";
    case "building.frontier.roadworks-yard":
      return "frontier-roadworks-yard";
    case "building.frontier.frontier-civic-hall":
      return "frontier-civic-hall";
    case "building.frontier.enclosed-lantern":
      return "frontier-enclosed-lantern";
    default:
      if (hasPublishedCardAuthority(buildingId)) {
        return "published-identity";
      }
      throw new Error(
        `Missing building-card glyph for ${buildingId}`
      );
  }
}

export function buildingCardFunctionFor(
  buildingId: BuildingDefinitionId
): BuildingCardFunction {
  switch (buildingId) {
    case "building.belt":
      return "transport";
    case "building.extractor":
      return "universal-extraction";
    case "building.extractor.forestry":
      return "renewable-wood";
    case "building.fireseed.extractor-river-clay":
      return "river-clay-sampling";
    case "building.fireseed.extractor-flint":
      return "flint-quarrying";
    case "building.fireseed.extractor-moss-gel":
      return "moss-gel-extraction";
    case "building.fireseed.extractor-salt-crystal":
      return "salt-crystal-extraction";
    case "building.extractor.surface-mine":
      return "surface-iron-extraction";
    case "building.frontier.frontier-quarry":
      return "limestone-quarrying";
    case "building.frontier.extractor-quartz-sand":
      return "quartz-sand-extraction";
    case "building.frontier.extractor-sulfur-clay":
      return "sulfur-clay-extraction";
    case "building.frontier.extractor-hardwood":
      return "hardwood-extraction";
    case "building.frontier.extractor-mineral-fiber":
      return "mineral-fiber-extraction";
    case "building.processor.material-converter":
      return "material-conversion";
    case "building.fireseed.torch":
    case "building.fireseed.campfire":
      return "presentation-light";
    case "building.logistics.three-phase-splitter":
    case "building.logistics.four-phase-splitter":
      return "distribution";
    case "building.frontier.ore-smelter":
      return "ore-smelting";
    case "building.frontier.lime-kiln":
      return "lime-burning";
    case "building.frontier.glassworks":
      return "glass-forming";
    case "building.frontier.fiber-loom":
      return "fiber-weaving";
    case "building.frontier.frame-assembler":
      return "frame-assembly";
    case "building.frontier.mechanical-workshop":
      return "mechanical-assembly";
    case "building.frontier.precision-bench":
      return "precision-assembly";
    case "building.frontier.frontier-laboratory":
      return "frontier-research";
    case "building.frontier.roadworks-yard":
      return "roadworks";
    case "building.frontier.frontier-civic-hall":
      return "civic-facility";
    case "building.frontier.enclosed-lantern":
      return "frontier-lighting";
    default:
      if (hasPublishedCardAuthority(buildingId)) {
        return "catalog-defined";
      }
      throw new Error(
        `Missing building-card function for ${buildingId}`
      );
  }
}

function hasPublishedCardAuthority(
  buildingId: BuildingDefinitionId
): boolean {
  const definition = buildingDefinition(buildingId);
  return definition?.placeable === true &&
    typeof definition.assetSetId === "string" &&
    hasBuildCatalogEntry(buildingId);
}

function footprintLabelFor(
  definition: BuildingDefinition
): string {
  const rights = definition.footprint.map(
    (offset) => offset.right
  );
  const backs = definition.footprint.map(
    (offset) => offset.back
  );
  const width =
    Math.max(...rights) - Math.min(...rights) + 1;
  const height =
    Math.max(...backs) - Math.min(...backs) + 1;
  return `${width}×${height}`;
}

function unlockObjectiveKeyFor(
  definition: BuildingDefinition
): LocalizationKey | null {
  if (!definition.unlockId) return null;
  const unlock = CONTENT_CATALOG.unlocks.find(
    (candidate) => candidate.id === definition.unlockId
  );
  if (!unlock) return null;
  return (
    CONTENT_CATALOG.objectives.find(
      (objective) => objective.id === unlock.afterObjectiveId
    )?.titleKey ?? null
  );
}
