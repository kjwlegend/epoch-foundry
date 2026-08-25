import { createHash } from "node:crypto";
import { performance } from "node:perf_hooks";
import { SIMULATION_CONTENT } from "@fluxloom/content";
import { encodeSave, Simulation } from "../src";
import {
  durationStatistics,
  round
} from "./benchmark-statistics";
import { createScaleScenarioFixtures } from "./scale-scenario-fixtures";

const WARMUP_TICKS = 5;
const SAMPLE_TICKS = 60;
const GENERAL_P95_TICK_BUDGET_MS = 50;
const CELL_SCENARIO_AVERAGE_BUDGET_MS = 10;
const CELL_SCENARIO_P95_BUDGET_MS = 16;

const results = createScaleScenarioFixtures().map((fixture) => {
  const loadStarted = performance.now();
  const simulation = Simulation.fromSave(
    fixture.save,
    SIMULATION_CONTENT
  );
  const loadMs = performance.now() - loadStarted;

  simulation.tickSteps(WARMUP_TICKS);
  const samples: number[] = [];
  for (let index = 0; index < SAMPLE_TICKS; index += 1) {
    const started = performance.now();
    simulation.tickSteps(1);
    samples.push(performance.now() - started);
  }

  const snapshotStarted = performance.now();
  const snapshot = simulation.snapshot();
  const snapshotMs = performance.now() - snapshotStarted;
  const encodeStarted = performance.now();
  const serialized = encodeSave(simulation.toSave());
  const encodeMs = performance.now() - encodeStarted;
  const itemCount = snapshot.buildings.filter(
    (building) =>
      building.kind === "extractor"
        ? building.outputQueue.length > 0
        : building.kind === "splitter-four-phase"
          ? building.inputLeftItem !== null ||
            building.inputRightItem !== null
          : building.item !== null
  ).length;
  const durations = durationStatistics(samples);
  const accountedItems = itemCount + snapshot.delivered;
  const integrityPassed =
    snapshot.buildings.length === fixture.expectedBuildings &&
    accountedItems === fixture.expectedItems;
  const averageBudgetMs =
    fixture.id === "sim-50k-cells"
      ? CELL_SCENARIO_AVERAGE_BUDGET_MS
      : null;
  const p95BudgetMs =
    fixture.id === "sim-50k-cells"
      ? CELL_SCENARIO_P95_BUDGET_MS
      : GENERAL_P95_TICK_BUDGET_MS;

  return {
    scenario: fixture.id,
    seed: `0x${simulation.seed.toString(16)}`,
    warmupTicks: WARMUP_TICKS,
    sampleTicks: SAMPLE_TICKS,
    buildings: snapshot.buildings.length,
    items: itemCount,
    deliveredItems: snapshot.delivered,
    accountedItems,
    loadAndValidateMs: round(loadMs),
    tick: durations,
    snapshotMs: round(snapshotMs),
    encodeMs: round(encodeMs),
    encodedBytes: new TextEncoder().encode(serialized).byteLength,
    heapUsedMiB: round(
      process.memoryUsage().heapUsed / (1024 * 1024)
    ),
    digest: createHash("sha256")
      .update(serialized)
      .digest("hex"),
    averageBudgetMs,
    p95BudgetMs,
    integrityPassed,
    passed:
      integrityPassed &&
      (averageBudgetMs === null ||
        durations.averageMs <= averageBudgetMs) &&
      durations.p95Ms < p95BudgetMs
  };
});

const passed = results.every((result) => result.passed);
console.log(
  JSON.stringify(
    {
      measuredAt: new Date().toISOString(),
      note:
        "Single development-machine samples; fixed scenarios are for regression comparison.",
      results,
      passed
    },
    null,
    2
  )
);
if (!passed) process.exitCode = 1;
