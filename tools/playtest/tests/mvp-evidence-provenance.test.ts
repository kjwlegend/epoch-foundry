import { describe, expect, it } from "vitest";
import { fileURLToPath } from "node:url";
import { inspectMvpBaselineRuntime } from "../mvp-era-transition-baseline";
import { evaluateScenario } from "../mvp-scenario-evaluator";
import type { MvpGateEvidence } from "../mvp-era-transition-contract";
import { runMvpEraTransitionPreflight } from "../mvp-era-transition-preflight";

function scenarioEvidence(
  verification: "candidate-self-report" | "qa-independent-probe",
  scenario: MvpGateEvidence["scenario"]
): MvpGateEvidence {
  const baseline = inspectMvpBaselineRuntime();
  return {
    ...baseline,
    source: "candidate-adapter",
    provenance: {
      verification,
      probeId: verification === "qa-independent-probe" ? "qa-probe-test" : null,
      measuredAtIso: "2026-08-05T00:00:00.000Z",
      measuredRequirements: ["REQ-V5-MVP-001"]
    },
    scenario
  };
}

const passingScenario: MvpGateEvidence["scenario"] = {
  scenarioId: "scenario.mvp.fireseed-frontier-100x100",
  scenarioVersion: 1,
  bounds: { minX: -50, maxX: 49, minY: -50, maxY: 49 },
  cellCount: 10_000,
  hubPosition: { x: 0, y: 0 },
  outpostPosition: { x: 12, y: 8 },
  seed: 123,
  seedFrozen: true,
  validatorPassed: true,
  outOfBoundsRejectedAtomically: true
};

describe("MVP evidence provenance semantics", () => {
  it("downgrades an adapter that self-claims qa-independent provenance", async () => {
    const verdict = await runMvpEraTransitionPreflight({
      adapterPath: fileURLToPath(new URL("./mvp-self-report-adapter.ts", import.meta.url))
    });
    expect(verdict.provenance.verification).toBe("candidate-self-report");
    expect(verdict.provenance.probeId).toBeNull();
    expect(verdict.results.every(({ status }) => status !== "PASS")).toBe(true);
  });

  it("allows a reviewed QA probe injected outside the adapter to pass", async () => {
    const verdict = await runMvpEraTransitionPreflight({
      independentEvidence: scenarioEvidence("qa-independent-probe", passingScenario)
    });
    expect(verdict.provenance.verification).toBe("qa-independent-probe");
    expect(verdict.provenance.probeId).toBe("qa-probe-test");
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-001")?.status).toBe(
      "PASS"
    );
  });

  it.each([
    ["wrong source", (evidence: MvpGateEvidence) => ({ ...evidence, source: "baseline-runtime" as const })],
    [
      "null probe id",
      (evidence: MvpGateEvidence) => ({
        ...evidence,
        provenance: { ...evidence.provenance, probeId: null }
      })
    ],
    [
      "empty measured requirements",
      (evidence: MvpGateEvidence) => ({
        ...evidence,
        provenance: { ...evidence.provenance, measuredRequirements: [] }
      })
    ]
  ])("fails closed for reviewed evidence with invalid %s", async (_label, mutate) => {
    const verdict = await runMvpEraTransitionPreflight({
      independentEvidence: mutate(
        scenarioEvidence("qa-independent-probe", passingScenario)
      )
    });
    expect(verdict.provenance.verification).toBe("candidate-self-report");
    expect(verdict.provenance.probeId).toBeNull();
    expect(verdict.provenance.measuredRequirements).toEqual([]);
    expect(verdict.results.find(({ id }) => id === "REQ-V5-MVP-001")?.status).toBe(
      "INSUFFICIENT-EVIDENCE"
    );
    expect(verdict.aggregateStatus).not.toBe("PASS");
  });

  it("keeps a candidate self-report insufficient even when all fields pass", () => {
    expect(
      evaluateScenario(scenarioEvidence("candidate-self-report", passingScenario)).status
    ).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("allows an independently measured public-probe result to pass", () => {
    expect(
      evaluateScenario(scenarioEvidence("qa-independent-probe", passingScenario)).status
    ).toBe("PASS");
  });

  it("keeps missing measured fields insufficient", () => {
    expect(
      evaluateScenario(
        scenarioEvidence("qa-independent-probe", {
          ...passingScenario,
          seed: null,
          seedFrozen: false
        })
      ).status
    ).toBe("INSUFFICIENT-EVIDENCE");
  });

  it("keeps an independently measured contract violation FAIL", () => {
    expect(
      evaluateScenario(
        scenarioEvidence("qa-independent-probe", {
          ...passingScenario,
          outOfBoundsRejectedAtomically: false
        })
      ).status
    ).toBe("FAIL");
  });
});
