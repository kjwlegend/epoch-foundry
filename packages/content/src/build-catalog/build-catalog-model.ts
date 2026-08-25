import type {
  BuildingDefinitionId
} from "@fluxloom/sim";
import type {
  AssetId,
  LocalizationKey
} from "../catalog/content-definition-model";

export type BuildCatalogCategoryId =
  `build-category.${string}`;
export type BuildCatalogGroupId = `build-group.${string}`;

export interface BuildCatalogCategoryDefinition {
  readonly id: BuildCatalogCategoryId;
  readonly nameKey: LocalizationKey;
  readonly iconAssetId: AssetId;
  readonly order: number;
}

export interface BuildCatalogGroupDefinition {
  readonly id: BuildCatalogGroupId;
  readonly categoryId: BuildCatalogCategoryId;
  readonly nameKey: LocalizationKey;
  readonly iconAssetId: AssetId;
  readonly order: number;
}

export interface BuildCatalogEntryDefinition {
  readonly buildingId: BuildingDefinitionId;
  readonly groupId: BuildCatalogGroupId;
  readonly order: number;
  readonly revealPolicy: "hidden" | "preview" | "visible";
}
