import { describe, expect, it } from "vitest";
import { inspectMvpBaselineRuntime } from "../mvp-era-transition-baseline";
import { evaluateDeterminism } from "../mvp-determinism-evaluator";
import { newObservation } from "../mvp-evidence-assertions";
import { evaluatePerformance } from "../mvp-performance-evaluator";
import type {
  MvpEventEvidence,
  MvpGateEvidence,
  MvpPerformanceEvidence
} from "../mvp-era-transition-contract";

const DOMAIN_EVENTS: MvpEventEvidence[] = [
  { type: "era.transition-authorized", eventId: "event-1", tick: 100, sequenceInTick: 4 },
  { type: "era.activated", eventId: "event-2", tick: 100, sequenceInTick: 5 },
  { type: "content.unlocked", eventId: "event-3", tick: 100, sequenceInTick: 6 }
];

describe("MVP performance evaluator", () => {
  it("reports missing Pixi and parity evidence as insufficient", () => {
    const evidence = inspectMvpBaselineRuntime();
    const observation = newObservation();
    evaluatePerformance(observation, evidence);

    expect(observation.violations).toEqual([]);
    expect(observation.missing).toEqual(
      expect.arrayContaining([
        "Pixi presentation update/render, draw calls, visible objects, texture pages/load and GPU memory evidence",
        "instrumentation on/off same-seed command parity evidence"
      ])
    );
    expect(evaluateDeterminism(evidence).status).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("reports one-sided parity as missing", () => {
    const performance = completePerformance();
    const evidence = withPerformance({
      ...performance,
      instrumentationParity: {
        ...performance.instrumentationParity,
        eventsOff: null
      }
    });
    const observation = newObservation();
    evaluatePerformance(observation, evidence);

    expect(observation.missing).toContain("instrumentation-off domain events");
    expect(observation.violations).toEqual([]);
  });

  it("fails on invalid Pixi values without inventing resource thresholds", () => {
    const performance = completePerformance();
    const evidence = withPerformance({
      ...performance,
      pixi: {
        ...performance.pixi,
        updateP95Ms: Number.NaN,
        estimatedGpuMemoryBytesP95: -1
      }
    });
    const observation = newObservation();
    evaluatePerformance(observation, evidence);

    expect(observation.violations).toEqual(
      expect.arrayContaining([
        "Pixi update p95 must be finite and non-negative",
        "estimated GPU memory p95 must be finite and non-negative"
      ])
    );
    expect(evaluateDeterminism(evidence).status).toBe("FAIL");
  });

  it.each(PARITY_MISMATCHES)(
    "fails when instrumentation parity has a %s mismatch",
    (_label, mutate, expectedViolation) => {
      const performance = completePerformance();
      const evidence = withPerformance({
        ...performance,
        instrumentationParity: mutate(performance.instrumentationParity)
      });
      const observation = newObservation();
      evaluatePerformance(observation, evidence);

      expect(observation.violations).toContain(expectedViolation);
      expect(evaluateDeterminism(evidence).status).toBe("FAIL");
    }
  );

  it("passes complete finite Pixi and authoritative-only parity without extra thresholds", () => {
    const evidence = withPerformance(completePerformance());
    const observation = newObservation();
    evaluatePerformance(observation, evidence);

    expect(observation.missing).toEqual([]);
    expect(observation.violations).toEqual([]);
  });
});

type ParityEvidence = MvpPerformanceEvidence["instrumentationParity"];

const PARITY_MISMATCHES: readonly [
  string,
  (parity: ParityEvidence) => ParityEvidence,
  string
][] = [
  ["seed", (parity) => ({ ...parity, seedOff: 999 }), "instrumentation changed the replay seed"],
  [
    "command sequence",
    (parity) => ({ ...parity, commandSequenceOff: "commands-different" }),
    "instrumentation changed the command sequence"
  ],
  ["state hash", (parity) => ({ ...parity, stateHashOff: "different-hash" }), "instrumentation changed the authoritative state hash"],
  ["domain events", (parity) => ({ ...parity, eventsOff: mismatchedEvents() }), "instrumentation changed authoritative domain events"],
  [
    "hash input scope",
    (parity) => ({ ...parity, hashInputScopeOff: "includes-presentation" }),
    "instrumentation-off hash input scope includes presentation/instrumentation data"
  ],
  [
    "save input scope",
    (parity) => ({ ...parity, saveInputScopeOff: "includes-presentation" }),
    "instrumentation-off save input scope includes presentation/instrumentation data"
  ]
];

function mismatchedEvents(): MvpEventEvidence[] {
  return [
    DOMAIN_EVENTS[0]!,
    DOMAIN_EVENTS[1]!,
    { ...DOMAIN_EVENTS[2]!, eventId: "different-event" }
  ];
}

function withPerformance(
  performance: MvpPerformanceEvidence
): MvpGateEvidence {
  const baseline = inspectMvpBaselineRuntime();
  return {
    ...baseline,
    web: {
      ...baseline.web,
      environment: {
        browser: "Chrome",
        browserVersion: "150.0.0",
        headed: true,
        gpu: "test GPU",
        angle: "Metal",
        webgl: "WebGL2",
        compositing: "hardware",
        viewport: { width: 1920, height: 1080 },
        deviceScaleFactor: 2,
        refreshRateHz: 75,
        buildCommit: "test-commit"
      }
    },
    performance
  };
}

function completePerformance(): MvpPerformanceEvidence {
  return {
    sim: {
      coverage: "measured",
      simUps: 20,
      simTickAvgMs: 1,
      simTickP50Ms: 1,
      simTickP95Ms: 2,
      simTickP99Ms: 3,
      simTickMaxMs: 4,
      simWarmupSamples: 10,
      simSamples: 100,
      commandCount: 10,
      eventCount: 20
    },
    browser: {
      coverage: "measured",
      frameP95Ms: 10,
      repeatedFrameOver50Ms: 0,
      longTaskOver100Ms: 0,
      longTaskCausalLayer: null,
      inputLatencyP95ByPath: inputLatencies(),
      inputLatencyMaxByPath: inputLatencies()
    },
    pixi: {
      coverage: "measured",
      sampleCount: 100,
      provenance: "qa-owned-pixi-probe",
      updateP95Ms: 1,
      renderP95Ms: 2,
      drawCallsP95: 1_000_000,
      visibleObjectsP95: 1_000_000,
      texturePagesP95: 1_000_000,
      textureLoadTimeP95Ms: 1_000_000,
      estimatedGpuMemoryBytesP95: 1_000_000_000_000
    },
    instrumentationParity: {
      coverage: "measured",
      sampleCount: 100,
      provenance: "qa-owned-parity-probe",
      seedOn: 123,
      seedOff: 123,
      commandSequenceOn: "commands-v1",
      commandSequenceOff: "commands-v1",
      stateHashOn: "hash-v1",
      stateHashOff: "hash-v1",
      eventsOn: DOMAIN_EVENTS,
      eventsOff: DOMAIN_EVENTS,
      hashInputScopeOn: "authoritative-domain-only",
      hashInputScopeOff: "authoritative-domain-only",
      saveInputScopeOn: "authoritative-domain-only",
      saveInputScopeOff: "authoritative-domain-only"
    },
    memory: {
      coverage: "measured",
      soakDurationMinutes: 10,
      heapBaselineBytes: 100,
      heapPeakBytes: 200,
      heapEndBytes: 110,
      gcObserved: true,
      pixiPoolObserved: true,
      textureCountObserved: true,
      domNodeTrendObserved: true,
      listenerTrendObserved: true,
      noContinuousLinearGrowth: true
    },
    proxyOnly: false
  };
}

function inputLatencies(): Readonly<Record<string, number>> {
  return {
    "out-of-bounds": 10,
    inspect: 10,
    confirm: 10,
    skip: 10,
    "reduced-motion": 10
  };
}
