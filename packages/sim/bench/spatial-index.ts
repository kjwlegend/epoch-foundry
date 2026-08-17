import { round } from "./benchmark-statistics";
import {
  SPATIAL_BUDGETS,
  SPATIAL_BUILDING_COUNT,
  SPATIAL_BUILDING_ID
} from "./spatial-index-config";
import {
  createSpatialIndexFixture
} from "./spatial-index-fixture";
import {
  benchmarkBoundsQuery,
  benchmarkSecondaryLookup
} from "./spatial-index-lookup";
import {
  benchmarkFailedRotation,
  benchmarkLegalRotation,
  warmUpRotation
} from "./spatial-index-rotation";

try {
  run();
} catch (error) {
  console.log(
    JSON.stringify(
      {
        benchmark: "multi-cell-spatial-index",
        measuredAt: new Date().toISOString(),
        error:
          error instanceof Error ? error.message : String(error),
        passed: false
      },
      null,
      2
    )
  );
  process.exitCode = 1;
}

function run(): void {
  const fixture = createSpatialIndexFixture();
  const secondaryLookup = benchmarkSecondaryLookup(
    fixture.simulation
  );
  const boundsQuery = benchmarkBoundsQuery(fixture.simulation);
  warmUpRotation(fixture.simulation);
  const legalRotation = benchmarkLegalRotation(
    fixture.simulation
  );
  const failedRotation = benchmarkFailedRotation(
    fixture.simulation
  );
  const passed =
    fixture.placementPassed &&
    secondaryLookup.passed &&
    boundsQuery.passed &&
    legalRotation.passed &&
    failedRotation.passed;

  console.log(
    JSON.stringify(
      {
        benchmark: "multi-cell-spatial-index",
        measuredAt: new Date().toISOString(),
        note:
          "Fixed-seed development-machine regression sample using locally derived 1x2 belt content.",
        seed: "0x500000",
        fixture: {
          buildingId: SPATIAL_BUILDING_ID,
          buildings: SPATIAL_BUILDING_COUNT,
          occupiedCells: SPATIAL_BUILDING_COUNT * 2,
          footprint: "1x2",
          runtimeKind: "belt"
        },
        budgets: SPATIAL_BUDGETS,
        placement: {
          requested: SPATIAL_BUILDING_COUNT,
          placed: fixture.placed,
          elapsedMs: round(fixture.placementMs),
          integrityPassed: fixture.placementIntegrity,
          passed: fixture.placementPassed
        },
        secondaryLookup,
        boundsQuery,
        legalRotation,
        failedRotation,
        heapUsedMiB: round(
          process.memoryUsage().heapUsed / (1024 * 1024)
        ),
        passed
      },
      null,
      2
    )
  );
  if (!passed) process.exitCode = 1;
}
