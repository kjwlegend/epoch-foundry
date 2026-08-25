import type {
  BuildCatalogEntryDefinition,
  BuildCatalogGroupDefinition
} from "./build-catalog-model";
import {
  ELECTRIC_BUILD_CATALOG_ENTRIES,
  ELECTRIC_BUILD_CATALOG_GROUPS
} from "../eras/electric/build-catalog";
import {
  STEAM_BUILD_CATALOG_ENTRIES,
  STEAM_BUILD_CATALOG_GROUPS
} from "../eras/steam/build-catalog";

export const STEAM_ELECTRIC_BUILD_CATALOG_GROUPS:
  readonly BuildCatalogGroupDefinition[] = Object.freeze([
    ...STEAM_BUILD_CATALOG_GROUPS,
    ...ELECTRIC_BUILD_CATALOG_GROUPS
  ]);

export const STEAM_ELECTRIC_BUILD_CATALOG_ENTRIES:
  readonly BuildCatalogEntryDefinition[] = Object.freeze([
    ...STEAM_BUILD_CATALOG_ENTRIES,
    ...ELECTRIC_BUILD_CATALOG_ENTRIES
  ]);
