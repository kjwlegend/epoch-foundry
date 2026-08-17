import type {
  BuildCatalogCategoryDefinition,
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "../build-catalog/build-catalog-model";
import type {
  AssetId,
  BuildingDefinition,
  ContentCatalog
} from "../content-model";

const CATEGORY_ID =
  /^build-category\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;
const GROUP_ID =
  /^build-group\.[a-z0-9]+(?:[.-][a-z0-9]+)*$/;

interface BuildCatalogDefinitionSet {
  readonly categories:
    readonly BuildCatalogCategoryDefinition[];
  readonly groups: readonly BuildCatalogGroupDefinition[];
  readonly entries: readonly BuildCatalogEntryDefinition[];
  readonly buildings: readonly BuildingDefinition[];
  readonly assetIds: ReadonlySet<AssetId>;
}

export function validateBuildCatalog(
  catalog: ContentCatalog
): void {
  validateBuildCatalogDefinitions({
    categories: catalog.buildCatalogCategories,
    groups: catalog.buildCatalogGroups,
    entries: catalog.buildCatalogEntries,
    buildings: catalog.buildings,
    assetIds: new Set(catalog.assetIds)
  });
}

export function validateBuildCatalogDefinitions(
  definitions: BuildCatalogDefinitionSet
): void {
  const categoryIds = new Set<string>();
  const categoryOrders = new Set<number>();
  for (const [index, category] of
    definitions.categories.entries()) {
    const path = `buildCatalogCategories[${index}](${category.id})`;
    validateId(category.id, CATEGORY_ID, `${path}.id`);
    rejectDuplicate(
      categoryIds,
      category.id,
      "buildCatalogCategories"
    );
    validateOrder(category.order, `${path}.order`);
    rejectDuplicateOrder(
      categoryOrders,
      category.order,
      "buildCatalogCategories"
    );
    requireAsset(
      definitions.assetIds,
      category.iconAssetId,
      `${path}.iconAssetId`
    );
  }
  if (categoryIds.size === 0) {
    throw new Error("buildCatalogCategories must not be empty");
  }

  const groupIds = new Set<string>();
  const groupOrdersByCategory = new Map<string, Set<number>>();
  for (const [index, group] of definitions.groups.entries()) {
    const path = `buildCatalogGroups[${index}](${group.id})`;
    validateId(group.id, GROUP_ID, `${path}.id`);
    rejectDuplicate(groupIds, group.id, "buildCatalogGroups");
    if (!categoryIds.has(group.categoryId)) {
      throw new Error(
        `${path}.categoryId references unknown category ${group.categoryId}`
      );
    }
    validateOrder(group.order, `${path}.order`);
    const siblingOrders =
      groupOrdersByCategory.get(group.categoryId) ??
      new Set<number>();
    rejectDuplicateOrder(
      siblingOrders,
      group.order,
      `buildCatalogGroups in ${group.categoryId}`
    );
    groupOrdersByCategory.set(group.categoryId, siblingOrders);
    requireAsset(
      definitions.assetIds,
      group.iconAssetId,
      `${path}.iconAssetId`
    );
  }
  for (const categoryId of categoryIds) {
    if (!definitions.groups.some(
      (group) => group.categoryId === categoryId
    )) {
      throw new Error(`${categoryId} has no build catalog groups`);
    }
  }

  const buildingById = new Map(
    definitions.buildings.map((building) => [
      building.id,
      building
    ])
  );
  const entryBuildingIds = new Set<string>();
  const entryOrdersByGroup = new Map<string, Set<number>>();
  for (const [index, entry] of definitions.entries.entries()) {
    const path =
      `buildCatalogEntries[${index}](${entry.buildingId})`;
    const building = buildingById.get(entry.buildingId);
    if (!building) {
      throw new Error(
        `${path}.buildingId references unknown building ${entry.buildingId}`
      );
    }
    if (!building.placeable) {
      throw new Error(
        `${path}.buildingId references non-placeable ${entry.buildingId}`
      );
    }
    rejectDuplicate(
      entryBuildingIds,
      entry.buildingId,
      "buildCatalogEntries"
    );
    if (!groupIds.has(entry.groupId)) {
      throw new Error(
        `${path}.groupId references unknown group ${entry.groupId}`
      );
    }
    validateOrder(entry.order, `${path}.order`);
    const siblingOrders =
      entryOrdersByGroup.get(entry.groupId) ??
      new Set<number>();
    rejectDuplicateOrder(
      siblingOrders,
      entry.order,
      `buildCatalogEntries in ${entry.groupId}`
    );
    entryOrdersByGroup.set(entry.groupId, siblingOrders);
    if (
      entry.revealPolicy !== "hidden" &&
      entry.revealPolicy !== "preview" &&
      entry.revealPolicy !== "visible"
    ) {
      throw new Error(`${path}.revealPolicy is invalid`);
    }
  }

  for (const building of definitions.buildings) {
    if (
      building.placeable &&
      !entryBuildingIds.has(building.id)
    ) {
      throw new Error(
        `${building.id} has no build catalog entry`
      );
    }
  }
}

function validateId(
  id: string,
  pattern: RegExp,
  path: string
): void {
  if (!pattern.test(id)) {
    throw new Error(`${path} has invalid ID ${id}`);
  }
}

function validateOrder(value: number, path: string): void {
  if (!Number.isSafeInteger(value) || value < 0) {
    throw new Error(`${path} must be a non-negative integer`);
  }
}

function rejectDuplicate(
  ids: Set<string>,
  id: string,
  owner: string
): void {
  if (ids.has(id)) {
    throw new Error(`${owner} duplicates ${id}`);
  }
  ids.add(id);
}

function rejectDuplicateOrder(
  orders: Set<number>,
  order: number,
  owner: string
): void {
  if (orders.has(order)) {
    throw new Error(`${owner} duplicates order ${order}`);
  }
  orders.add(order);
}

function requireAsset(
  assetIds: ReadonlySet<AssetId>,
  assetId: AssetId,
  path: string
): void {
  if (!assetIds.has(assetId)) {
    throw new Error(`${path} references unknown asset ${assetId}`);
  }
}
