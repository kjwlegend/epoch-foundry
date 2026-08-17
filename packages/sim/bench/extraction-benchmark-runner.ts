import { performance } from "node:perf_hooks";
import {
  Simulation
} from "../src";
import { EXTRACTION_BENCHMARK_CONTENT } from "./extraction-benchmark-content";
import type { ExtractionBenchmarkFixture } from "./extraction-benchmark-fixture";
import {
  countReleasedRecoveryExtractors,
  prepareRecoveryRelease,
  resetRecoveryCohort
} from "./extraction-benchmark-recovery";

export const EXTRACTION_MEASURED_TICKS = 1_200;
export const EXTRACTION_WARMUP_TICKS = 40;
export const EXTRACTION_RECOVERY_TICKS = [
  300,
  600,
  900,
  1_170
] as const;

export interface ExtractionScenarioRun {
  readonly simulation: Simulation;
  readonly tickDurationsMs: readonly number[];
  readonly recoveryReloadDurationsMs: readonly number[];
  readonly bufferedEventCount: number;
  readonly bufferedEventsByType: Readonly<Record<string, number>>;
  readonly recoveryTransitions: {
    readonly blockedBeforeRelease: number;
    readonly releasedAfterTick: number;
    readonly emptyAfterReset: number;
  };
  readonly heapUsedStartBytes: number;
  readonly heapUsedEndBytes: number;
  readonly heapUsedPeakBytes: number;
}

export function warmExtractionBenchmark(
  fixture: ExtractionBenchmarkFixture
): void {
  const simulation = Simulation.fromSave(
    fixture.save,
    EXTRACTION_BENCHMARK_CONTENT
  );
  simulation.tickSteps(EXTRACTION_WARMUP_TICKS);
  simulation.drainEvents();
}

export function runExtractionScenario(
  fixture: ExtractionBenchmarkFixture,
  timed: boolean
): ExtractionScenarioRun {
  let simulation = Simulation.fromSave(
    fixture.save,
    EXTRACTION_BENCHMARK_CONTENT
  );
  const tickDurationsMs: number[] = [];
  const recoveryReloadDurationsMs: number[] = [];
  const bufferedEventsByType: Record<string, number> = {};
  let bufferedEventCount = 0;
  let blockedBeforeRelease = 0;
  let releasedAfterTick = 0;
  let emptyAfterReset = 0;
  const heapUsedStartBytes = process.memoryUsage().heapUsed;
  let heapUsedPeakBytes = heapUsedStartBytes;

  for (
    let elapsedTicks = 1;
    elapsedTicks <= EXTRACTION_MEASURED_TICKS;
    elapsedTicks += 1
  ) {
    const isRecoveryTick =
      EXTRACTION_RECOVERY_TICKS.includes(
        elapsedTicks as (typeof EXTRACTION_RECOVERY_TICKS)[number]
      );
    let recoveryOverheadMs = 0;
    if (isRecoveryTick) {
      const recoveryStarted = timed ? performance.now() : 0;
      const prepared = prepareRecoveryRelease(
        simulation,
        fixture.recoveryReceivers
      );
      simulation = prepared.simulation;
      blockedBeforeRelease += prepared.blockedBefore;
      if (timed) {
        recoveryOverheadMs +=
          performance.now() - recoveryStarted;
      }
    }
    const started = timed ? performance.now() : 0;
    simulation.tickSteps(1);
    if (timed) {
      tickDurationsMs.push(performance.now() - started);
    }
    for (const envelope of simulation.drainEvents()) {
      bufferedEventCount += 1;
      increment(bufferedEventsByType, envelope.event.type);
    }
    if (elapsedTicks % 20 === 0) {
      heapUsedPeakBytes = Math.max(
        heapUsedPeakBytes,
        process.memoryUsage().heapUsed
      );
    }
    if (isRecoveryTick) {
      const recoveryStarted = timed ? performance.now() : 0;
      releasedAfterTick += countReleasedRecoveryExtractors(
        simulation,
        fixture.recoveryReceivers
      );
      const reset = resetRecoveryCohort(
        simulation,
        fixture.recoveryReceivers
      );
      simulation = reset.simulation;
      emptyAfterReset += reset.emptyAfterReset;
      if (timed) {
        recoveryOverheadMs +=
          performance.now() - recoveryStarted;
        recoveryReloadDurationsMs.push(recoveryOverheadMs);
      }
    }
  }

  const heapUsedEndBytes = process.memoryUsage().heapUsed;
  return {
    simulation,
    tickDurationsMs,
    recoveryReloadDurationsMs,
    bufferedEventCount,
    bufferedEventsByType,
    recoveryTransitions: {
      blockedBeforeRelease,
      releasedAfterTick,
      emptyAfterReset
    },
    heapUsedStartBytes,
    heapUsedEndBytes,
    heapUsedPeakBytes: Math.max(
      heapUsedPeakBytes,
      heapUsedEndBytes
    )
  };
}

function increment(record: Record<string, number>, key: string): void {
  record[key] = (record[key] ?? 0) + 1;
}
