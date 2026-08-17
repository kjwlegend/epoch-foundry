import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import type { Simulation } from "../src";
import {
  durationStatistics,
  round
} from "./benchmark-statistics";
import {
  SPATIAL_BUDGETS,
  SPATIAL_BUILDING_COUNT,
  SPATIAL_BUILDING_ID,
  SPATIAL_FAILED_ROTATION_BATCH_SIZE,
  SPATIAL_FAILED_ROTATION_OPERATIONS,
  SPATIAL_LEGAL_ROTATION_SAMPLES,
  SPATIAL_WIDTH
} from "./spatial-index-config";
import {
  anchorAt,
  failedRotationAnchor,
  samePosition,
  sampleBounds,
  secondaryCell
} from "./spatial-index-fixture";

export function warmUpRotation(
  simulation: Simulation
): void {
  const anchor = anchorAt(0, SPATIAL_WIDTH - 1);
  if (
    !simulation.setDirection(secondaryCell(anchor), 2) ||
    !simulation.setDirection(
      { x: anchor.x, y: anchor.y - 1 },
      0
    )
  ) {
    throw new Error("Legal rotation warmup failed");
  }
  simulation.drainEvents();
}

export function benchmarkLegalRotation(
  simulation: Simulation
) {
  const durations: number[] = [];
  let committed = 0;
  for (
    let sample = 0;
    sample < SPATIAL_LEGAL_ROTATION_SAMPLES;
    sample += 1
  ) {
    const anchor = anchorAt(sample + 1, SPATIAL_WIDTH - 1);
    const occupiedCell = secondaryCell(anchor);
    if (
      !simulation.checkBuildingRotation(occupiedCell, 2).ok
    ) {
      throw new Error(`Legal rotation check ${sample} failed`);
    }
    const started = performance.now();
    const accepted = simulation.setDirection(occupiedCell, 2);
    durations.push(performance.now() - started);
    const resolved = simulation.getBuilding({
      x: anchor.x,
      y: anchor.y - 1
    });
    if (
      accepted &&
      resolved?.direction === 2 &&
      samePosition(resolved.position, anchor) &&
      simulation.getBuilding(occupiedCell) === null
    ) {
      committed += 1;
    }
  }
  const events = simulation.drainEvents();
  const command = durationStatistics(durations);
  const integrityPassed =
    committed === SPATIAL_LEGAL_ROTATION_SAMPLES &&
    events.length === SPATIAL_LEGAL_ROTATION_SAMPLES &&
    events.every(
      ({ event }) =>
        event.type === "building.rotated" &&
        event.buildingId === SPATIAL_BUILDING_ID
    );
  return {
    warmupCommands: 2,
    operations: SPATIAL_LEGAL_ROTATION_SAMPLES,
    command,
    integrityPassed,
    passed:
      integrityPassed &&
      command.p95Ms <= SPATIAL_BUDGETS.legalRotationP95Ms
  };
}

export function benchmarkFailedRotation(
  simulation: Simulation
) {
  const candidate = failedRotationAnchor(0);
  const occupiedCell = secondaryCell(candidate);
  const check = simulation.checkBuildingRotation(
    occupiedCell,
    3
  );
  const conflictCheckPassed =
    !check.ok &&
    check.reason === "occupied" &&
    samePosition(check.details.position, {
      x: candidate.x + 1,
      y: candidate.y
    });
  const unexpectedEventsBefore =
    simulation.drainEvents().length;
  const topologyVersionBefore =
    simulation.worldSnapshot(sampleBounds(0)).topologyVersion;
  const stateDigestBefore = digest(simulation);
  const countBefore =
    simulation.summarySnapshot().buildingCounts[
      SPATIAL_BUILDING_ID
    ] ?? 0;

  const durations: number[] = [];
  let rejected = 0;
  for (
    let batchStart = 0;
    batchStart < SPATIAL_FAILED_ROTATION_OPERATIONS;
    batchStart += SPATIAL_FAILED_ROTATION_BATCH_SIZE
  ) {
    const started = performance.now();
    for (
      let offset = 0;
      offset < SPATIAL_FAILED_ROTATION_BATCH_SIZE;
      offset += 1
    ) {
      const anchor = failedRotationAnchor(
        batchStart + offset
      );
      if (
        !simulation.setDirection(secondaryCell(anchor), 3)
      ) {
        rejected += 1;
      }
    }
    durations.push(performance.now() - started);
  }

  const stateDigestAfter = digest(simulation);
  const topologyVersionAfter =
    simulation.worldSnapshot(sampleBounds(1)).topologyVersion;
  const countAfter =
    simulation.summarySnapshot().buildingCounts[
      SPATIAL_BUILDING_ID
    ] ?? 0;
  const emittedEvents = simulation.drainEvents().length;
  const sampleOccupancyPassed = Array.from(
    { length: 64 },
    (_, index) => failedRotationAnchor(index * 389)
  ).every((anchor) => {
    const building = simulation.getBuilding(
      secondaryCell(anchor)
    );
    return (
      building?.direction === 0 &&
      samePosition(building.position, anchor)
    );
  });
  const batch = durationStatistics(durations);
  const atomicityPassed =
    conflictCheckPassed &&
    unexpectedEventsBefore === 0 &&
    rejected === SPATIAL_FAILED_ROTATION_OPERATIONS &&
    stateDigestBefore === stateDigestAfter &&
    topologyVersionBefore === topologyVersionAfter &&
    countBefore === SPATIAL_BUILDING_COUNT &&
    countAfter === SPATIAL_BUILDING_COUNT &&
    emittedEvents === 0 &&
    sampleOccupancyPassed;
  return {
    operations: SPATIAL_FAILED_ROTATION_OPERATIONS,
    batchSize: SPATIAL_FAILED_ROTATION_BATCH_SIZE,
    averageMicrosecondsPerOperation: perOperationUs(
      durations,
      SPATIAL_FAILED_ROTATION_BATCH_SIZE
    ),
    batch,
    atomicity: {
      conflictReason: check.ok ? null : check.reason,
      stateDigestBefore,
      stateDigestAfter,
      topologyVersionBefore,
      topologyVersionAfter,
      emittedEvents,
      sampleOccupancyPassed
    },
    integrityPassed: atomicityPassed,
    passed:
      atomicityPassed &&
      batch.p95Ms <=
        SPATIAL_BUDGETS.failedRotationP95BatchMs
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

function digest(simulation: Simulation): string {
  return createHash("sha256")
    .update(simulation.serializeSave())
    .digest("hex");
}
