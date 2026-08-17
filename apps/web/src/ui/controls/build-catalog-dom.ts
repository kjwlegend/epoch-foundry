import type {
  BuildCatalogCategoryId,
  BuildCatalogGroupId
} from "@fluxloom/content";
import type { BuildingDefinitionId } from "@fluxloom/sim";

export const BUILD_CATALOG_PANEL_ID = "build-catalog-panel";
export const BUILD_CATALOG_TOGGLE_ID = "build-catalog-toggle";
export const BUILD_CATALOG_BACK_ID = "build-catalog-back";

export function buildCatalogCategoryDomId(
  categoryId: BuildCatalogCategoryId
): string {
  return `build-catalog-category-${categoryId}`;
}

export function buildCatalogGroupDomId(
  groupId: BuildCatalogGroupId
): string {
  return `build-catalog-group-${groupId}`;
}

export function buildCatalogEntryDomId(
  buildingId: BuildingDefinitionId
): string {
  return `build-catalog-entry-${buildingId}`;
}
