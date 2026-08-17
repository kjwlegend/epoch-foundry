import {
  FIVE_RESOURCE_EXTRACTION_COMPATIBILITY_BROKEN_CATALOGS
} from "./five-resource-extraction-compatibility-broken-catalogs";
import {
  FIVE_RESOURCE_EXTRACTION_REFERENCE_BROKEN_CATALOGS
} from "./five-resource-extraction-references-broken-catalogs";
import {
  FIVE_RESOURCE_EXTRACTION_SPATIAL_BROKEN_CATALOGS
} from "./five-resource-extraction-spatial-broken-catalogs";
import type {
  BrokenCatalogFixture
} from "./five-resource-extraction-broken-fixture-support";

export type {
  BrokenCatalogFixture
} from "./five-resource-extraction-broken-fixture-support";

export const FIVE_RESOURCE_EXTRACTION_BROKEN_CATALOGS:
  readonly BrokenCatalogFixture[] = [
    ...FIVE_RESOURCE_EXTRACTION_SPATIAL_BROKEN_CATALOGS,
    ...FIVE_RESOURCE_EXTRACTION_COMPATIBILITY_BROKEN_CATALOGS,
    ...FIVE_RESOURCE_EXTRACTION_REFERENCE_BROKEN_CATALOGS
  ];
