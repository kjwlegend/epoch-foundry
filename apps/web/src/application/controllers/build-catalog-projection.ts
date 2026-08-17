import type {
  AssetId,
  BuildingDefinition,
  BuildCatalogCategoryId,
  BuildCatalogEntryDefinition,
  BuildCatalogGroupId,
  ContentCatalog,
  LocalizationKey
} from "@fluxloom/content";
import type {
  BuildingDefinitionId,
  ObjectiveId,
  TechnologyEraId,
  TechnologyResearchDefinition
} from "@fluxloom/sim";
import {
  BUILD_CATALOG_SHORTCUTS,
  type BuildCatalogShortcutDefinition
} from "./build-catalog-shortcuts";
import {
  UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW,
  projectBuildFunding,
  type BuildFundingView,
  type RuntimeHeadquartersStockpileView
} from "../stockpile/headquarters-stockpile-view";

export type BuildCatalogProjectionSource = Pick<
  ContentCatalog,
  | "buildings"
  | "buildCatalogCategories"
  | "buildCatalogGroups"
  | "buildCatalogEntries"
  | "items"
  | "unlocks"
  | "objectives"
  | "initiallyUnlockedContentIds"
>;

export interface BuildCatalogProjectionInput {
  readonly catalog: BuildCatalogProjectionSource;
  readonly unlockedContentIds: readonly string[];
  readonly activeEraId: TechnologyEraId | null;
  readonly eraOrder: readonly TechnologyEraId[];
  readonly technologyDefinitions: readonly Pick<
    TechnologyResearchDefinition,
    "id" | "eraId"
  >[];
  readonly shortcuts?: readonly BuildCatalogShortcutDefinition[];
  readonly headquartersStockpile?: RuntimeHeadquartersStockpileView;
}

export type BuildCatalogEntryAvailability =
  | "preview"
  | "locked"
  | "available";

export interface BuildCatalogUnlockSourceView {
  readonly unlockId: string;
  readonly afterObjectiveId: ObjectiveId | null;
  readonly objectiveTitleKey: LocalizationKey | null;
}

export interface BuildCatalogEntryView {
  readonly buildingId: BuildingDefinitionId;
  readonly groupId: BuildCatalogGroupId;
  readonly order: number;
  readonly revealPolicy: Exclude<
    BuildCatalogEntryDefinition["revealPolicy"],
    "hidden"
  >;
  readonly availability: BuildCatalogEntryAvailability;
  readonly domainUnlocked: boolean;
  readonly selectable: boolean;
  readonly hotkey: string | null;
  readonly nameKey: LocalizationKey;
  readonly descriptionKey: LocalizationKey;
  readonly assetSetId: AssetId | null;
  readonly visualStatus: "ready" | "unavailable";
  readonly runtimeKind: BuildingDefinition["runtimeKind"];
  readonly footprint: BuildingDefinition["footprint"];
  readonly ports: BuildingDefinition["ports"];
  readonly funding: BuildFundingView;
  readonly unlockSource: BuildCatalogUnlockSourceView | null;
}

export interface BuildCatalogGroupView {
  readonly id: BuildCatalogGroupId;
  readonly categoryId: BuildCatalogCategoryId;
  readonly nameKey: LocalizationKey;
  readonly iconAssetId: AssetId;
  readonly order: number;
  readonly empty: boolean;
  readonly entries: readonly BuildCatalogEntryView[];
}

export interface BuildCatalogCategoryView {
  readonly id: BuildCatalogCategoryId;
  readonly nameKey: LocalizationKey;
  readonly iconAssetId: AssetId;
  readonly order: number;
  readonly groups: readonly BuildCatalogGroupView[];
}

export interface BuildCatalogProjection {
  readonly categories: readonly BuildCatalogCategoryView[];
}

/**
 * Ordinary /play presents a category as one flat list of currently buildable
 * entries. Locked/preview content stays in the declarative projection for
 * other shells but is intentionally absent from this direct view.
 */
export function buildableEntriesInCategory(
  category: BuildCatalogCategoryView
): readonly BuildCatalogEntryView[] {
  return category.groups
    .flatMap((group) => group.entries)
    .filter((entry) => entry.selectable)
    .sort((first, second) => first.order - second.order);
}

/**
 * Builds the two-level catalog for the active era and every earlier era.
 * Technology-locked entries remain visible, while future-era and hidden
 * entries (and groups left empty by that filter) are omitted.
 */
export function projectBuildCatalog({
  catalog,
  unlockedContentIds,
  activeEraId,
  eraOrder,
  technologyDefinitions,
  shortcuts = BUILD_CATALOG_SHORTCUTS,
  headquartersStockpile = UNAVAILABLE_HEADQUARTERS_STOCKPILE_VIEW
}: BuildCatalogProjectionInput): BuildCatalogProjection {
  const buildings = new Map(
    catalog.buildings.map((definition) => [
      definition.id,
      definition
    ])
  );
  const unlocked = new Set(unlockedContentIds);
  const hotkeys = shortcutHotkeys(shortcuts);
  const entriesByGroup = visibleEntriesByGroup(
    catalog,
    buildings,
    unlocked,
    hotkeys,
    headquartersStockpile,
    activeEraId,
    eraOrder,
    technologyDefinitions
  );

  const categories = stableOrder(
    catalog.buildCatalogCategories
  ).map((category) => {
    const groups = stableOrder(
      catalog.buildCatalogGroups.filter(
        (group) => group.categoryId === category.id
      )
    ).map((group): BuildCatalogGroupView => {
      const entries = entriesByGroup.get(group.id) ?? [];
      return {
        id: group.id,
        categoryId: group.categoryId,
        nameKey: group.nameKey,
        iconAssetId: group.iconAssetId,
        order: group.order,
        empty: entries.length === 0,
        entries
      };
    }).filter((group) => !group.empty);
    return {
      id: category.id,
      nameKey: category.nameKey,
      iconAssetId: category.iconAssetId,
      order: category.order,
      groups
    };
  }).filter((category) => category.groups.length > 0);

  return { categories };
}

export function resolveBuildCatalogShortcut(
  projection: BuildCatalogProjection,
  key: string
): BuildCatalogEntryView | null {
  for (const category of projection.categories) {
    for (const group of category.groups) {
      const entry = group.entries.find(
        (candidate) =>
          candidate.hotkey === key && candidate.selectable
      );
      if (entry) return entry;
    }
  }
  return null;
}

function visibleEntriesByGroup(
  catalog: BuildCatalogProjectionSource,
  buildings: ReadonlyMap<BuildingDefinitionId, BuildingDefinition>,
  unlocked: ReadonlySet<string>,
  hotkeys: ReadonlyMap<BuildingDefinitionId, string>,
  headquartersStockpile: RuntimeHeadquartersStockpileView,
  activeEraId: TechnologyEraId | null,
  eraOrder: readonly TechnologyEraId[],
  technologyDefinitions: readonly Pick<
    TechnologyResearchDefinition,
    "id" | "eraId"
  >[]
): ReadonlyMap<BuildCatalogGroupId, readonly BuildCatalogEntryView[]> {
  const entries = new Map<
    BuildCatalogGroupId,
    BuildCatalogEntryView[]
  >();
  const visibleDefinitions = stableOrder(
    catalog.buildCatalogEntries.filter(isRenderedEntry)
  );
  const activeEraIndex = activeEraId === null
    ? -1
    : eraOrder.indexOf(activeEraId);
  const technologyEraById = new Map(
    technologyDefinitions.map((definition) => [
      definition.id,
      definition.eraId
    ])
  );

  for (const entry of visibleDefinitions) {
    const definition = buildings.get(entry.buildingId);
    if (!definition || !definition.placeable) {
      throw new Error(
        `Cannot project build catalog entry ${entry.buildingId}: missing placeable building definition`
      );
    }
    const entryEraId = resolveBuildCatalogEntryEra(
      definition,
      catalog,
      eraOrder,
      technologyEraById
    );
    const entryEraIndex = eraOrder.indexOf(entryEraId);
    if (
      activeEraIndex < 0 ||
      entryEraIndex < 0 ||
      entryEraIndex > activeEraIndex
    ) {
      continue;
    }
    const domainUnlocked = unlocked.has(entry.buildingId);
    const availability =
      entry.revealPolicy === "preview"
        ? "preview"
        : domainUnlocked
          ? "available"
          : "locked";
    const current = entries.get(entry.groupId) ?? [];
    current.push({
      buildingId: entry.buildingId,
      groupId: entry.groupId,
      order: entry.order,
      revealPolicy: entry.revealPolicy,
      availability,
      domainUnlocked,
      selectable: availability === "available" && definition.assetSetId !== null,
      hotkey: hotkeys.get(entry.buildingId) ?? null,
      nameKey: definition.nameKey,
      descriptionKey: definition.descriptionKey,
      assetSetId: definition.assetSetId,
      visualStatus: definition.assetSetId === null ? "unavailable" : "ready",
      runtimeKind: definition.runtimeKind,
      footprint: definition.footprint,
      ports: definition.ports,
      funding: projectBuildFunding(
        definition,
        domainUnlocked,
        catalog,
        headquartersStockpile
      ),
      unlockSource: unlockSource(definition, catalog)
    });
    entries.set(entry.groupId, current);
  }

  return entries;
}

function resolveBuildCatalogEntryEra(
  definition: BuildingDefinition,
  catalog: BuildCatalogProjectionSource,
  eraOrder: readonly TechnologyEraId[],
  technologyEraById: ReadonlyMap<string, TechnologyEraId>
): TechnologyEraId {
  const eraId = definition.unlockEraId ?? (
    definition.unlockTechnologyId
      ? technologyEraById.get(definition.unlockTechnologyId)
      : undefined
  ) ?? (
    catalog.initiallyUnlockedContentIds.includes(definition.id)
      ? eraOrder[0]
      : undefined
  );
  if (!eraId) {
    throw new Error(
      `Cannot project build catalog entry ${definition.id}: missing era authority`
    );
  }
  if (!eraOrder.includes(eraId)) {
    throw new Error(
      `Cannot project build catalog entry ${definition.id}: unknown era ${eraId}`
    );
  }
  return eraId;
}

function isRenderedEntry(
  entry: BuildCatalogEntryDefinition
): entry is BuildCatalogEntryDefinition & {
  readonly revealPolicy: "preview" | "visible";
} {
  return entry.revealPolicy !== "hidden";
}

function shortcutHotkeys(
  shortcuts: readonly BuildCatalogShortcutDefinition[]
): ReadonlyMap<BuildingDefinitionId, string> {
  const hotkeys = new Map<BuildingDefinitionId, string>();
  for (const shortcut of shortcuts) {
    if (!hotkeys.has(shortcut.buildingId)) {
      hotkeys.set(shortcut.buildingId, shortcut.key);
    }
  }
  return hotkeys;
}

function unlockSource(
  definition: BuildingDefinition,
  catalog: BuildCatalogProjectionSource
): BuildCatalogUnlockSourceView | null {
  if (definition.unlockId === null) return null;
  const unlock =
    catalog.unlocks.find(
      (candidate) => candidate.id === definition.unlockId
    ) ?? null;
  const objective =
    unlock === null
      ? null
      : (catalog.objectives.find(
          (candidate) =>
            candidate.id === unlock.afterObjectiveId
        ) ?? null);
  return {
    unlockId: definition.unlockId,
    afterObjectiveId: unlock?.afterObjectiveId ?? null,
    objectiveTitleKey: objective?.titleKey ?? null
  };
}

function stableOrder<T extends { readonly order: number }>(
  definitions: readonly T[]
): readonly T[] {
  return definitions
    .map((definition, sourceIndex) => ({
      definition,
      sourceIndex
    }))
    .sort(
      (left, right) =>
        left.definition.order - right.definition.order ||
        left.sourceIndex - right.sourceIndex
    )
    .map(({ definition }) => definition);
}
