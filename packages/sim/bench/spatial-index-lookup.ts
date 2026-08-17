import { performance } from "node:perf_hooks";
import type { Simulation } from "../src";
import {
  durationStatistics,
  round
} from "./benchmark-statistics";
import {
  SPATIAL_BOUNDS_SAMPLES,
  SPATIAL_BUDGETS,
  SPATIAL_BUILDING_COUNT,
  SPATIAL_BUILDING_ID,
  SPATIAL_LOOKUP_BATCH_SIZE,
  SPATIAL_LOOKUP_OPERATIONS,
  SPATIAL_WIDTH
} from "./spatial-index-config";
import {
  anchorAt,
  samePosition,
  sampleBounds,
  secondaryCell
} from "./spatial-index-fixture";

export function benchmarkSecondaryLookup(
  simulation: Simulation
) {
  const durations: number[] = [];
  let matches = 0;
  for (
    let batchStart = 0;
    batchStart < SPATIAL_LOOKUP_OPERATIONS;
    batchStart += SPATIAL_LOOKUP_BATCH_SIZE
  ) {
    const started = performance.now();
    for (
      let offset = 0;
      offset < SPATIAL_LOOKUP_BATCH_SIZE;
      offset += 1
    ) {
      const index =
        ((batchStart + offset) * 37) %
        SPATIAL_BUILDING_COUNT;
      const anchor = anchorAt(
        Math.floor(index / SPATIAL_WIDTH),
        index % SPATIAL_WIDTH
      );
      const building = simulation.getBuilding(
        secondaryCell(anchor)
      );
      if (
        building?.buildingId === SPATIAL_BUILDING_ID &&
        samePosition(building.position, anchor)
      ) {
        matches += 1;
      }
    }
    durations.push(performance.now() - started);
  }
  const batch = durationStatistics(durations);
  const integrityPassed =
    matches === SPATIAL_LOOKUP_OPERATIONS;
  return {
    operations: SPATIAL_LOOKUP_OPERATIONS,
    batchSize: SPATIAL_LOOKUP_BATCH_SIZE,
    averageMicrosecondsPerOperation: perOperationUs(
      durations,
      SPATIAL_LOOKUP_BATCH_SIZE
    ),
    batch,
    integrityPassed,
    passed:
      integrityPassed &&
      batch.p95Ms <=
        SPATIAL_BUDGETS.secondaryLookupP95BatchMs
  };
}

export function benchmarkBoundsQuery(
  simulation: Simulation
) {
  const durations: number[] = [];
  let validQueries = 0;
  const expectedPerQuery = 32 * 10;
  for (
    let sample = 0;
    sample < SPATIAL_BOUNDS_SAMPLES;
    sample += 1
  ) {
    const started = performance.now();
    const snapshot = simulation.worldSnapshot(
      sampleBounds(sample)
    );
    durations.push(performance.now() - started);
    const uniqueAnchors = new Set(
      snapshot.buildings.map(
        (building) =>
          `${building.position.x},${building.position.y}`
      )
    );
    if (
      snapshot.buildings.length === expectedPerQuery &&
      uniqueAnchors.size === expectedPerQuery &&
      snapshot.buildings.every(
        (building) =>
          building.buildingId === SPATIAL_BUILDING_ID
      )
    ) {
      validQueries += 1;
    }
  }
  const query = durationStatistics(durations);
  const integrityPassed =
    validQueries === SPATIAL_BOUNDS_SAMPLES;
  return {
    samples: SPATIAL_BOUNDS_SAMPLES,
    expectedBuildingsPerQuery: expectedPerQuery,
    query,
    integrityPassed,
    passed:
      integrityPassed &&
      query.p95Ms <= SPATIAL_BUDGETS.boundsQueryP95Ms
  };
}

function perOperationUs(
  durations: readonly number[],
  batchSize: number
): number {
  const total = durations.reduce(
    (sum, value) => sum + value,
    0
  );
  return round(
    (total / (durations.length * batchSize)) * 1_000
  );
}
