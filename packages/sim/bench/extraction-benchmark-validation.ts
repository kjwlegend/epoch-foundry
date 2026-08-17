import { createHash } from "node:crypto";
import {
  Simulation,
  compileSimulationContent,
  decodeSave,
  encodeSave,
  requireSimBuildingDefinition,
  type SaveGame
} from "../src";
import {
  durationStatistics,
  round
} from "./benchmark-statistics";
import { EXTRACTION_BENCHMARK_CONTENT } from "./extraction-benchmark-content";
import type {
  ExtractionBenchmarkFixture
} from "./extraction-benchmark-fixture";
import type {
  RecoveryEventProbe
} from "./extraction-benchmark-recovery-probe";
import {
  EXTRACTION_MEASURED_TICKS,
  EXTRACTION_RECOVERY_TICKS,
  type ExtractionScenarioRun
} from "./extraction-benchmark-runner";

export function validateExtractionRun(
  fixture: ExtractionBenchmarkFixture,
  first: ExtractionScenarioRun,
  replay: ExtractionScenarioRun,
  recoveryEventProbe: RecoveryEventProbe
) {
  const serialized = encodeSave(first.simulation.toSave());
  const replaySerialized = encodeSave(replay.simulation.toSave());
  const decoded = decodeSave(
    serialized,
    EXTRACTION_BENCHMARK_CONTENT
  );
  const canonicalSerialized = encodeSave(decoded);
  Simulation.fromSave(decoded, EXTRACTION_BENCHMARK_CONTENT);
  const digest = sha256(serialized);
  const replayDigest = sha256(replaySerialized);
  const finalState = inspectFinalState(decoded);
  const expectedRecoveryTransitions =
    fixture.recoveryReceivers.length *
    EXTRACTION_RECOVERY_TICKS.length;
  const recoveryTransitions = {
    ...first.recoveryTransitions,
    expectedPerMetric: expectedRecoveryTransitions,
    matchesReplay:
      JSON.stringify(first.recoveryTransitions) ===
      JSON.stringify(replay.recoveryTransitions),
    valid:
      first.recoveryTransitions.blockedBeforeRelease ===
        expectedRecoveryTransitions &&
      first.recoveryTransitions.releasedAfterTick ===
        expectedRecoveryTransitions &&
      first.recoveryTransitions.emptyAfterReset ===
        expectedRecoveryTransitions
  };

  return {
    measuredTicks: EXTRACTION_MEASURED_TICKS,
    recoveryTicks: EXTRACTION_RECOVERY_TICKS,
    tick: durationStatistics(first.tickDurationsMs),
    recoveryReload: durationStatistics(
      first.recoveryReloadDurationsMs
    ),
    events: {
      bufferedTotal: first.bufferedEventCount,
      bufferedByType: first.bufferedEventsByType,
      replayBufferedTotal: replay.bufferedEventCount,
      matchesReplay:
        first.bufferedEventCount === replay.bufferedEventCount &&
        JSON.stringify(first.bufferedEventsByType) ===
          JSON.stringify(replay.bufferedEventsByType),
      note:
        "Counts are deterministic drained tails, not total emitted events; each drain retains at most 256 events."
    },
    recoveryEventProbe,
    recoveryTransitions,
    allocation: allocationMetrics(first),
    final: {
      simulationTick: decoded.tick,
      nextItemId: decoded.nextItemId,
      producedItemIdDelta:
        decoded.nextItemId - fixture.save.nextItemId,
      totalBuildings: decoded.buildings.length,
      extractorCount: finalState.extractorCount,
      additionalReceiverCount: finalState.receiverCount,
      sourceBindings: finalState.sourceBindings,
      queuedItems: finalState.queuedItems,
      queueDepths: finalState.queueDepths,
      queueCapacitiesValid: finalState.capacitiesValid,
      encodedBytes: new TextEncoder().encode(serialized).byteLength,
      canonicalRoundTrip: serialized === canonicalSerialized,
      saveValidationPassed: true,
      digest,
      replayDigest,
      deterministic: digest === replayDigest
    },
    fixtureCountsValid: fixtureCountsValid(fixture),
    allocationNote:
      "Heap samples are process-level observations without forced GC; tick timings exclude recovery save reloads."
  };
}

function inspectFinalState(save: SaveGame) {
  const compiledContent = compileSimulationContent(
    EXTRACTION_BENCHMARK_CONTENT
  );
  const queueDepths: Record<string, number> = {};
  let extractorCount = 0;
  let receiverCount = 0;
  let sourceBindings = 0;
  let queuedItems = 0;
  let capacitiesValid = true;
  for (const building of save.buildings) {
    if (building.kind !== "extractor") {
      if (building.kind === "belt") receiverCount += 1;
      continue;
    }
    extractorCount += 1;
    sourceBindings += building.sourceStates.length;
    queuedItems += building.outputQueue.length;
    increment(queueDepths, String(building.outputQueue.length));
    const capacity = requireSimBuildingDefinition(
      compiledContent,
      building.buildingId,
      "extraction-benchmark.final"
    ).stats.outputQueueCapacity;
    capacitiesValid &&=
      capacity !== undefined &&
      building.outputQueue.length <= capacity;
  }
  return {
    extractorCount,
    receiverCount,
    sourceBindings,
    queuedItems,
    queueDepths,
    capacitiesValid
  };
}

function fixtureCountsValid(
  fixture: ExtractionBenchmarkFixture
): boolean {
  const extractorCount = fixture.save.buildings.filter(
    (building) => building.kind === "extractor"
  ).length;
  const receiverCount = fixture.save.buildings.filter(
    (building) => building.kind === "belt"
  ).length;
  return (
    extractorCount === fixture.expected.extractors &&
    receiverCount === fixture.expected.additionalReceivers &&
    fixture.save.buildings.length ===
      fixture.expected.totalBuildings &&
    fixture.recoveryReceivers.length * 2 === receiverCount &&
    fixture.expected.sourceBindings === 11_250 &&
    Object.values(fixture.expected.byBuilding).every(
      (count) => count === 2_500
    ) &&
    fixture.expected.byBehavior["source.continuous"] ===
      2_500 &&
    fixture.expected.byBehavior["source.renewing-batch"] ===
      5_000 &&
    fixture.expected.byBehavior["source.deep"] === 2_500 &&
    Object.values(fixture.expected.byInitialQueueState).every(
      (count) => count === 2_500
    ) &&
    fixture.expected.bySourceCount["1"] === 8_750 &&
    fixture.expected.bySourceCount["2"] === 1_250
  );
}

function allocationMetrics(run: ExtractionScenarioRun) {
  return {
    heapUsedStartMiB: bytesToMiB(run.heapUsedStartBytes),
    heapUsedEndMiB: bytesToMiB(run.heapUsedEndBytes),
    heapUsedPeakMiB: bytesToMiB(run.heapUsedPeakBytes),
    heapDeltaMiB: bytesToMiB(
      run.heapUsedEndBytes - run.heapUsedStartBytes
    ),
    heapPeakDeltaMiB: bytesToMiB(
      run.heapUsedPeakBytes - run.heapUsedStartBytes
    )
  };
}

function increment(record: Record<string, number>, key: string): void {
  record[key] = (record[key] ?? 0) + 1;
}

function sha256(serialized: string): string {
  return createHash("sha256").update(serialized).digest("hex");
}

function bytesToMiB(value: number): number {
  return round(value / (1024 * 1024));
}
