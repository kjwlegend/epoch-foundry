import type { BuildingDefinitionId } from "../src";

export const SPATIAL_WIDTH = 250;
export const SPATIAL_HEIGHT = 200;
export const SPATIAL_BUILDING_COUNT =
  SPATIAL_WIDTH * SPATIAL_HEIGHT;
export const SPATIAL_BUILDING_ID: BuildingDefinitionId =
  "building.benchmark-spatial-carrier";

export const SPATIAL_LOOKUP_BATCH_SIZE = 5_000;
export const SPATIAL_LOOKUP_OPERATIONS = 100_000;
export const SPATIAL_BOUNDS_SAMPLES = 200;
export const SPATIAL_LEGAL_ROTATION_SAMPLES = 20;
export const SPATIAL_FAILED_ROTATION_BATCH_SIZE = 5_000;
export const SPATIAL_FAILED_ROTATION_OPERATIONS = 100_000;

export const SPATIAL_BUDGETS = {
  placementMs: 15_000,
  secondaryLookupP95BatchMs: 25,
  boundsQueryP95Ms: 25,
  legalRotationP95Ms: 100,
  failedRotationP95BatchMs: 25
} as const;
