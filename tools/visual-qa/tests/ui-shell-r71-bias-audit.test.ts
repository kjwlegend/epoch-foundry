import { describe, expect, it } from "vitest";
import { BLIND_SCORE_DIMENSIONS, createScoreEntry } from "../blind-test-model";
import {
  aggregateUiShellR71BlindScores,
  type UiShellR71PrivateMapping
} from "../ui-shell-r71-bias-audit";
import { evaluateUiShellR71BlindGate } from
  "../ui-shell-r71-blind-gate-model";
import { createUiShellR71BlindPairing } from "../ui-shell-r71-blind-pairing";

const SOURCES = Array.from({ length: 12 }, (_, index) => ({
  pairId: `source-${index + 1}`,
  viewport: index < 6 ? "1440x900" : "1920x1080",
  stratum: index % 6 < 4 ? "matched-state" as const : "behavioral-outcome" as const
}));

describe("R7.1 layered blind gate", () => {
  it("passes exact 4x12 input when overall and layered gates pass", () => {
    const { submissions, mapping } = panel(3, 3.5);
    const audit = aggregateUiShellR71BlindScores(submissions, mapping);
    const gate = evaluateUiShellR71BlindGate(audit);
    expect(audit.entries).toBe(48);
    expect(audit.strata["matched-state"].entries).toBe(32);
    expect(Object.values(audit.viewports).map(({ entries }) => entries)).toEqual([24, 24]);
    expect(gate.preferenceRate).toBe(1);
    expect(gate.weightedLift).toBe(0.5);
    expect(gate.agentPreflightPassed).toBe(true);
    expect(gate.humanApproved).toBe(false);
    expect(gate.runtimeApproved).toBe(false);
    expect(gate.aaaCertified).toBe(false);
  });

  it("fails when matched-state regresses despite a passing total", () => {
    const { submissions, mapping } = panel(3, 3.5, {
      matchedCandidateProtected: 2.9,
      behavioralCandidate: 5
    });
    const gate = evaluateUiShellR71BlindGate(
      aggregateUiShellR71BlindScores(submissions, mapping)
    );
    expect(gate.weightedLift).toBeGreaterThanOrEqual(0.3);
    expect(gate.matchedStateNoRegression["hud-clarity"]).toBe(false);
    expect(gate.agentPreflightPassed).toBe(false);
  });

  it("fails when one viewport protected dimension regresses", () => {
    const { submissions, mapping } = panel(3, 3.5, {
      firstViewportCandidateProtected: 2.9,
      secondViewportCandidate: 4.5
    });
    const gate = evaluateUiShellR71BlindGate(
      aggregateUiShellR71BlindScores(submissions, mapping)
    );
    expect(gate.viewportNoRegression["1440x900"]!["composition-scale"]).toBe(false);
    expect(gate.agentPreflightPassed).toBe(false);
  });

  it("rejects fewer than four completed evaluators", () => {
    const { submissions, mapping } = panel(3, 3.5);
    expect(() => aggregateUiShellR71BlindScores(submissions.slice(0, 3), mapping)).toThrow(
      "exactly four completed submissions"
    );
  });
});

function panel(
  baseline: number,
  candidate: number,
  overrides: {
    matchedCandidateProtected?: number;
    behavioralCandidate?: number;
    firstViewportCandidateProtected?: number;
    secondViewportCandidate?: number;
  } = {}
) {
  const pairing = createUiShellR71BlindPairing("r-opaque", SOURCES);
  const mapping: UiShellR71PrivateMapping = {
    roundId: "r-opaque",
    assignments: pairing.assignments.map((assignment) => ({
      evaluatorId: assignment.evaluatorId,
      pairId: assignment.publicPairId,
      left: assignment.left === "candidate" ? "source-b" : "source-a",
      viewport: assignment.pair.viewport,
      stratum: assignment.pair.stratum
    }))
  };
  const submissions = pairing.evaluatorIds.map((evaluatorId) => ({
    schemaVersion: 1 as const,
    roundId: "r-opaque",
    evaluatorId,
    entries: pairing.assignments
      .filter((entry) => entry.evaluatorId === evaluatorId)
      .sort((a, b) => a.order - b.order)
      .map((assignment) => {
        const baselineScores = scores(baseline);
        const candidateScores = scores(
          assignment.pair.stratum === "behavioral-outcome"
            ? overrides.behavioralCandidate ?? candidate
            : assignment.pair.viewport === "1920x1080"
              ? overrides.secondViewportCandidate ?? candidate
              : candidate
        );
        for (const dimension of ["flow-readability", "state-feedback", "composition-scale", "hud-clarity", "long-session-fit"] as const) {
          if (
            assignment.pair.stratum === "matched-state" &&
            overrides.matchedCandidateProtected !== undefined
          ) candidateScores[dimension] = overrides.matchedCandidateProtected;
        }
        for (const dimension of ["composition-scale", "hud-clarity", "long-session-fit"] as const) {
          if (
            assignment.pair.viewport === "1440x900" &&
            overrides.firstViewportCandidateProtected !== undefined
          ) candidateScores[dimension] = overrides.firstViewportCandidateProtected;
        }
        const leftCandidate = assignment.left === "candidate";
        return {
          ...createScoreEntry(assignment.publicPairId),
          scores: leftCandidate
            ? { A: candidateScores, B: baselineScores }
            : { A: baselineScores, B: candidateScores },
          preference: leftCandidate ? "A" as const : "B" as const,
          confidence: 5,
          firstFocus: "filled",
          strongestQuality: "filled",
          largestProblem: "filled",
          evidenceLocation: "filled"
        };
      })
  }));
  return { submissions, mapping };
}

function scores(value: number) {
  return Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [dimension, value])
  ) as Record<(typeof BLIND_SCORE_DIMENSIONS)[number], number>;
}
