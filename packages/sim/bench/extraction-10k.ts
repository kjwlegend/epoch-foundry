import { performance } from "node:perf_hooks";
import { round } from "./benchmark-statistics";
import {
  EXTRACTION_BENCHMARK_SEED
} from "./extraction-benchmark-content";
import {
  createExtractionBenchmarkFixture
} from "./extraction-benchmark-fixture";
import {
  EXTRACTION_WARMUP_TICKS,
  runExtractionScenario,
  warmExtractionBenchmark
} from "./extraction-benchmark-runner";
import {
  runRecoveryEventProbe
} from "./extraction-benchmark-recovery-probe";
import {
  validateExtractionRun
} from "./extraction-benchmark-validation";

const AVERAGE_BUDGET_MS = 10;
const P95_BUDGET_MS = 16;
const HARD_MAX_BUDGET_MS = 50;

try {
  const fixtureStarted = performance.now();
  const fixture = createExtractionBenchmarkFixture();
  const fixtureMs = performance.now() - fixtureStarted;
  warmExtractionBenchmark(fixture);
  const recoveryEventProbe =
    runRecoveryEventProbe(fixture);
  const first = runExtractionScenario(fixture, true);
  const replay = runExtractionScenario(fixture, false);
  const validation = validateExtractionRun(
    fixture,
    first,
    replay,
    recoveryEventProbe
  );
  const passed =
    validation.fixtureCountsValid &&
    validation.events.matchesReplay &&
    validation.recoveryEventProbe.passed &&
    validation.recoveryTransitions.valid &&
    validation.recoveryTransitions.matchesReplay &&
    validation.final.extractorCount ===
      fixture.expected.extractors &&
    validation.final.additionalReceiverCount ===
      fixture.expected.additionalReceivers &&
    validation.final.totalBuildings ===
      fixture.expected.totalBuildings &&
    validation.final.sourceBindings ===
      fixture.expected.sourceBindings &&
    validation.final.producedItemIdDelta > 0 &&
    validation.final.queueCapacitiesValid &&
    validation.final.canonicalRoundTrip &&
    validation.final.saveValidationPassed &&
    validation.final.deterministic &&
    validation.tick.averageMs <= AVERAGE_BUDGET_MS &&
    validation.tick.p95Ms <= P95_BUDGET_MS &&
    validation.tick.maxMs < HARD_MAX_BUDGET_MS;

  console.log(
    JSON.stringify(
      {
        scenario: "sim-extraction-10k",
        seed: `0x${EXTRACTION_BENCHMARK_SEED.toString(16)}`,
        fixtureBuildMs: round(fixtureMs),
        warmupTicks: EXTRACTION_WARMUP_TICKS,
        extractors: fixture.expected.extractors,
        additionalReceivers:
          fixture.expected.additionalReceivers,
        totalBuildings: fixture.expected.totalBuildings,
        sourceBindings: fixture.expected.sourceBindings,
        fixture: {
          byBuilding: fixture.expected.byBuilding,
          byBehavior: fixture.expected.byBehavior,
          bySourceCount: fixture.expected.bySourceCount,
          byInitialQueueState:
            fixture.expected.byInitialQueueState
        },
        ...validation,
        budgets: {
          averageMs: AVERAGE_BUDGET_MS,
          p95Ms: P95_BUDGET_MS,
          hardMaxMsExclusive: HARD_MAX_BUDGET_MS
        },
        passed
      },
      null,
      2
    )
  );
  if (!passed) process.exitCode = 1;
} catch (error) {
  console.error(
    JSON.stringify(
      {
        scenario: "sim-extraction-10k",
        passed: false,
        error:
          error instanceof Error ? error.message : String(error)
      },
      null,
      2
    )
  );
  process.exitCode = 1;
}
