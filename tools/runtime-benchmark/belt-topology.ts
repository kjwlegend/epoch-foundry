import {
  performance
} from "node:perf_hooks";
import type {
  Direction,
  GridPosition
} from "@fluxloom/sim";
import {
  projectBeltTopology
} from "../../apps/web/src/presentation/renderer/belt-topology";

const WIDTH = 250;
const HEIGHT = 200;
const BUILDINGS = WIDTH * HEIGHT;
const WARMUP_RUNS = 5;
const SAMPLE_RUNS = 30;
const P95_BUDGET_MS = Number(
  process.env.FLUXLOOM_BELT_TOPOLOGY_P95_BUDGET_MS ??
    50
);

interface BenchmarkBelt {
  readonly kind: "belt";
  readonly position: GridPosition;
  readonly direction: Direction;
}

const buildings: BenchmarkBelt[] = [];
for (let y = 0; y < HEIGHT; y += 1) {
  for (let x = 0; x < WIDTH; x += 1) {
    buildings.push({
      kind: "belt",
      position: { x, y },
      direction: 1
    });
  }
}

for (let run = 0; run < WARMUP_RUNS; run += 1) {
  assertComplete(projectBeltTopology(buildings).size);
}

const samples: number[] = [];
for (let run = 0; run < SAMPLE_RUNS; run += 1) {
  const started = performance.now();
  const topology = projectBeltTopology(buildings);
  samples.push(performance.now() - started);
  assertComplete(topology.size);
}
samples.sort((left, right) => left - right);

const result = {
  buildings: BUILDINGS,
  layout: {
    width: WIDTH,
    height: HEIGHT,
    direction: "east"
  },
  warmupRuns: WARMUP_RUNS,
  sampleRuns: SAMPLE_RUNS,
  p50Ms: round(percentile(samples, 0.5)),
  p95Ms: round(percentile(samples, 0.95)),
  maxMs: round(samples.at(-1) ?? 0),
  budget: {
    p95Ms: P95_BUDGET_MS
  },
  passed: percentile(samples, 0.95) <= P95_BUDGET_MS
};

console.log(JSON.stringify(result, null, 2));
if (!result.passed) process.exitCode = 1;

function assertComplete(size: number): void {
  if (size !== BUILDINGS) {
    throw new Error(
      `Belt topology projected ${size} of ${BUILDINGS} belts`
    );
  }
}

function percentile(
  sorted: readonly number[],
  ratio: number
): number {
  const index = Math.max(
    0,
    Math.ceil(sorted.length * ratio) - 1
  );
  return sorted[index] ?? 0;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}
