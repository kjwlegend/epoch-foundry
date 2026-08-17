import { describe, expect, it } from "vitest";
import {
  measuredThresholdStatus,
  percentile,
  sameJson,
  summarizeMvpSamples
} from "../mvp-domain-benchmark-model";
import {
  DOMAIN_REPLAY_CHECKPOINT_IDS,
  FRONTIER_CONTINUITY_CHECKPOINT_IDS,
  MVP_DOMAIN_FIXTURE
} from "../mvp-domain-benchmark-fixture";
import {
  compareDomainCollectionRuns,
  runDomainDeterministicReplay
} from "../mvp-domain-benchmark-deterministic-replay";
import { expectedDomainReplayShape } from "../mvp-domain-benchmark-evaluation";
import { validateSegmentedEventOrder } from "../mvp-domain-benchmark-evaluation";
import { runFrontierContinuityProbe } from "../mvp-domain-benchmark-continuity";
import { runMvpDomainBenchmark } from "../mvp-domain-benchmark-report";

describe("MVP domain benchmark statistics", () => {
  it("reports the required average and tail statistics", () => {
    expect(summarizeMvpSamples([1, 2, 3, 4, 5])).toEqual({
      sampleCount: 5,
      averageMs: 3,
      p50Ms: 3,
      p95Ms: 5,
      p99Ms: 5,
      maxMs: 5
    });
  });

  it("fails closed for empty samples and keeps percentile selection deterministic", () => {
    expect(summarizeMvpSamples([])).toEqual({
      sampleCount: 0,
      averageMs: null,
      p50Ms: null,
      p95Ms: null,
      p99Ms: null,
      maxMs: null
    });
    expect(percentile([1, 2, 3, 4], 0.95)).toBe(4);
  });

  it("does not call a measured threshold PASS before the fixture is accepted", () => {
    expect(measuredThresholdStatus(10, 50, false)).toBe(
      "INSUFFICIENT-EVIDENCE"
    );
    expect(measuredThresholdStatus(10, 50, true)).toBe("PASS");
    expect(measuredThresholdStatus(50, 50, true)).toBe("FAIL");
    expect(measuredThresholdStatus(null, 50, true)).toBe(
      "INSUFFICIENT-EVIDENCE"
    );
  });

  it("compares parity payloads without normalizing away ordering", () => {
    expect(sameJson([{ id: 1 }, { id: 2 }], [{ id: 1 }, { id: 2 }])).toBe(true);
    expect(sameJson([{ id: 1 }, { id: 2 }], [{ id: 2 }, { id: 1 }])).toBe(false);
  });

  it("fails closed on malformed restore-segment boundaries and channel order", () => {
    const event = (eventId: number, tick: number, sequenceInTick: number) => ({
      eventId,
      tick,
      sequenceInTick
    });
    expect(
      validateSegmentedEventOrder(
        [event(7, 10, 0), event(8, 11, 0), event(1, 12, 0), event(2, 13, 0)],
        [0, 2],
        2
      )
    ).toBe(true);
    expect(validateSegmentedEventOrder([event(1, 1, 0)], [0], 2)).toBe(false);
    expect(validateSegmentedEventOrder([event(1, 1, 0), event(2, 2, 0)], [0, 3], 2)).toBe(false);
    expect(validateSegmentedEventOrder([event(1, 1, 0), event(2, 2, 0)], [1, 0], 2)).toBe(false);
    expect(validateSegmentedEventOrder([event(2, 1, 0), event(2, 2, 0)], [0, 2], 2)).toBe(false);
    expect(validateSegmentedEventOrder([event(2, 1, 0), event(1, 2, 0)], [0, 2], 2)).toBe(false);
    expect(validateSegmentedEventOrder([event(1, 1, 1), event(2, 1, 0)], [0, 2], 2)).toBe(false);
    expect(validateSegmentedEventOrder([event(1, 2, 0), event(2, 1, 0)], [0, 2], 2)).toBe(false);
  });

  it("keeps production instrumentation parity IE while reporting the harness self-check", () => {
    const on = runDomainDeterministicReplay(true);
    const off = runDomainDeterministicReplay(false);
    const parity = compareDomainCollectionRuns(on, off);

    expect(parity.harnessSelfCheck).toBe("PASS");
    expect(parity.status).toBe("INSUFFICIENT-EVIDENCE");
    expect(parity.coverage).toBe("harness-self-check-only");
    expect(parity.saveInputScopeOn).toBe(
      "public-combined-Simulation-with-MVP-options"
    );
    expect(parity.productionInstrumentationSwitch).toBe("missing");
    expect(expectedDomainReplayShape(on)).toBe(true);
    expect(on.checkpoints.map(({ commandCountAtCheckpoint }) => commandCountAtCheckpoint)).toEqual(
      [2, 6, 7, 7, 8, 8, 8]
    );
    expect(on.commandSequence.indexOf("route.remove:validator.woodRoute[2..length-2]")).toBeLessThan(
      on.commandSequence.indexOf("route.rebuild:validator.woodRoute[2..length-2]:physical-recovery")
    );
  });

  it("records separate Frontier continuity checkpoints and exact outage recovery", () => {
    const evidence = runFrontierContinuityProbe();
    expect(evidence.status).toBe("PASS");
    expect(evidence.checkpoints.map(({ id }) => id)).toEqual(
      FRONTIER_CONTINUITY_CHECKPOINT_IDS
    );
    expect(evidence.outageGraceTicksObserved).toEqual(
      Array.from({ length: 80 }, (_value, index) => index + 1)
    );
    expect(evidence.outageTick81PausedOrLost).toBe(true);
    expect(evidence.restorePreservedFrontier).toBe(true);
    expect(evidence.restoreEmittedNoEraOrGrantEvents).toBe(true);
    expect(evidence.supplyRecoveredOnlyAfterRecoveryDelivery).toBe(true);
    expect(DOMAIN_REPLAY_CHECKPOINT_IDS).toHaveLength(7);
    expect(MVP_DOMAIN_FIXTURE.acceptanceManifestStatus).toBe("planned");
  });

  it("keeps domain-only Sim diagnostics IE and reports both version dimensions", async () => {
    const report = await runMvpDomainBenchmark();

    expect(report.sim.status).toBe("INSUFFICIENT-EVIDENCE");
    expect(report.sim.diagnosticOnly).toBe(true);
    expect(report.sim.notAcceptanceEvidence).toBe(true);
    expect(report.sim.thresholdEvaluation).toBe(
      "not-evaluated-public-domain-input"
    );
    expect(report.sim.diagnosticThresholdObservation.budgetMs).toBe(50);
    expect(report.environment.workspaceProductionManifestLockDiffScope).toBe(
      "staged-unstaged-untracked-relative-to-head"
    );
    expect(report.environment.workspaceProductionManifestLockDiffPaths).toEqual([]);
    expect(report.environment.workspaceProductionManifestLockDiff).toBe("zero");
    expect(report.environment.toolSourceBaselineProductionManifestLock).toBe("present");
    expect(report.environment.toolSourceBaselineProductionManifestLockScope).toBe(
      "tool-source-baseline-to-candidate-head-tree-diff"
    );
    expect(
      report.environment.toolSourceBaselineProductionManifestLockPaths.length
    ).toBeGreaterThan(0);
    expect(report.status).toBe("INSUFFICIENT-EVIDENCE");
    expect(
      report.fullPlayablePerfGate.blockers.some((reason) =>
        reason.includes("required candidate revision")
      )
    ).toBe(false);
    expect(
      report.ownerRequests.some(({ reason }) => reason.includes("tick p95"))
    ).toBe(false);
    expect(report.fixture.contentVersionEvidence).toEqual({
      publicSimulationContentVersion: "materials.1.4.0-mvp.1",
      mvpDefinitionContentVersion: "materials.1.4.0-mvp.1",
      publicSimulationRulesetVersion: "materials.1.4.0-mvp.1",
      mvpDefinitionRulesetVersion: "materials.1.4.0-mvp.1",
      publicContentVersionCompatible: true,
      publicRulesetVersionCompatible: true,
      publicVersionCompatible: true
    });
  });
});
