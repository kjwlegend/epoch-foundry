import { performance } from "node:perf_hooks";
import {
  MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS,
  MVP_SIMULATION_CONTENT,
  MVP_CIVILIZATION_DEFINITION
} from "@fluxloom/content";
import {
  ProtectedV7SaveError,
  Simulation
} from "@fluxloom/sim";
import {
  LOAD_TOTAL_BUDGET_MS,
  MVP_DOMAIN_FIXTURE,
  SAVE_SAMPLE_ITERATIONS,
  SAVE_TOTAL_BUDGET_MS,
  type MvpDomainSaveMeasurements,
  type MvpReplayRun,
  type MvpV7ProtectionEvidence
} from "./mvp-domain-benchmark-fixture";
import { summarizeMvpSamples } from "./mvp-domain-benchmark-model";

export interface MvpSaveStageReport {
  readonly status: "INSUFFICIENT-EVIDENCE" | "FAIL";
  readonly coverage: "domain-only";
  readonly diagnosticOnly: true;
  readonly notAcceptanceEvidence: true;
  readonly thresholdEvaluation: "not-evaluated-public-domain-input";
  readonly iterations: number;
  readonly save: {
    readonly totalDomainP95Ms: number | null;
    readonly encodeP95Ms: number | null;
    readonly validateP95Ms: number | null;
    readonly idbCommitP95Ms: null;
    readonly hardBudgetMs: number;
  };
  readonly load: {
    readonly totalDomainP95Ms: number | null;
    readonly readP95Ms: null;
    readonly decodeP95Ms: number | null;
    readonly validateP95Ms: number | null;
    readonly constructP95Ms: null;
    readonly firstRenderP95Ms: null;
    readonly hardBudgetMs: number;
  };
  readonly reason: string;
}

export function measureDomainSaveStages(run: MvpReplayRun): MvpSaveStageReport {
  const measurements = collectDomainSaveMeasurements(run);
  return {
    status: "INSUFFICIENT-EVIDENCE",
    coverage: "domain-only",
    diagnosticOnly: true,
    notAcceptanceEvidence: true,
    thresholdEvaluation: "not-evaluated-public-domain-input",
    iterations: measurements.iterations,
    save: {
      totalDomainP95Ms: roundNullable(measurements.saveTotalP95Ms),
      encodeP95Ms: roundNullable(measurements.encodeP95Ms),
      validateP95Ms: roundNullable(measurements.validateP95Ms),
      idbCommitP95Ms: null,
      hardBudgetMs: SAVE_TOTAL_BUDGET_MS
    },
    load: {
      totalDomainP95Ms: roundNullable(measurements.loadTotalP95Ms),
      readP95Ms: null,
      decodeP95Ms: roundNullable(measurements.decodeP95Ms),
      validateP95Ms: roundNullable(measurements.loadValidateP95Ms),
      constructP95Ms: null,
      firstRenderP95Ms: null,
      hardBudgetMs: LOAD_TOTAL_BUDGET_MS
    },
    reason:
      "Public combined Simulation V8 encode/restore was measured with the identical MVP content/options. Browser IndexedDB commit/read, construct attribution, first render, Web/Pixi/input, and memory evidence remain unavailable, so these measurements are diagnostic-only and not acceptance evidence."
  };
}

export function measureV7Protection(): MvpV7ProtectionEvidence {
  const serializedV7 = new Simulation(
    MVP_DOMAIN_FIXTURE.seed,
    MVP_SIMULATION_CONTENT,
    MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
  ).serializeSave();
  const rawBytes = JSON.stringify(
    reverseJsonKeys(JSON.parse(serializedV7) as unknown),
    null,
    2
  );
  try {
    Simulation.fromSaveGameV8(
      rawBytes,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    return {
      status: "FAIL",
      inputVariant: "whitespace-and-key-order-variant",
      rawBytesPreserved: false,
      rejectedByV8Boundary: false,
      errorType: null
    };
  } catch (error) {
    const rejectedByV8Boundary = error instanceof ProtectedV7SaveError;
    const rawBytesPreserved =
      rejectedByV8Boundary && error.rawBytes === rawBytes;
    return {
      status: rejectedByV8Boundary && rawBytesPreserved ? "PASS" : "FAIL",
      inputVariant: "whitespace-and-key-order-variant",
      rawBytesPreserved,
      rejectedByV8Boundary,
      errorType: error instanceof Error ? error.name : typeof error
    };
  }
}

function reverseJsonKeys(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(reverseJsonKeys);
  if (value !== null && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value as Record<string, unknown>)
        .reverse()
        .map(([key, nested]) => [key, reverseJsonKeys(nested)])
    );
  }
  return value;
}

function collectDomainSaveMeasurements(
  run: MvpReplayRun
): MvpDomainSaveMeasurements {
  const simulation = run.finalSimulation;
  const serialized = run.finalSerialized;
  const iterations = SAVE_SAMPLE_ITERATIONS;
  const encodeSamples = measureMany(iterations, () => {
    simulation.serializeSaveGameV8();
  });
  const validateSamples = measureMany(iterations, () => {
    Simulation.fromSaveGameV8(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
  });
  const saveTotalSamples = measureMany(iterations, () => {
    const encoded = simulation.serializeSaveGameV8();
    if (!encoded) throw new Error("Public combined Simulation V8 encode failed");
    Simulation.fromSaveGameV8(
      encoded,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
  });
  const decodeSamples = measureMany(iterations, () => {
    Simulation.fromSaveGameV8(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
  });
  const loadValidateSamples = measureMany(iterations, () => {
    Simulation.fromSaveGameV8(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
  });
  const loadTotalSamples = measureMany(iterations, () => {
    const restored = Simulation.fromSaveGameV8(
      serialized,
      MVP_SIMULATION_CONTENT,
      MVP_SIMULATION_CIVILIZATION_BRIDGE_OPTIONS
    );
    restored.snapshot();
    restored.civilizationSnapshot();
  });
  return {
    iterations,
    saveTotalP95Ms: summarizeMvpSamples(saveTotalSamples).p95Ms,
    encodeP95Ms: summarizeMvpSamples(encodeSamples).p95Ms,
    validateP95Ms: summarizeMvpSamples(validateSamples).p95Ms,
    loadTotalP95Ms: summarizeMvpSamples(loadTotalSamples).p95Ms,
    decodeP95Ms: summarizeMvpSamples(decodeSamples).p95Ms,
    loadValidateP95Ms: summarizeMvpSamples(loadValidateSamples).p95Ms,
    constructP95Ms: null
  };
}

function measureMany(iterations: number, operation: () => void): number[] {
  const samples: number[] = [];
  for (let index = 0; index < iterations; index += 1) {
    const startedAt = performance.now();
    operation();
    samples.push(performance.now() - startedAt);
  }
  return samples;
}

function roundNullable(value: number | null): number | null {
  return value === null ? null : Math.round(value * 1000) / 1000;
}
