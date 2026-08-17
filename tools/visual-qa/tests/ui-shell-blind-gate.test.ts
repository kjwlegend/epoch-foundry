import { describe, expect, it } from "vitest";
import { BLIND_SCORE_DIMENSIONS } from "../blind-test-model";
import { evaluateUiShellBlindGate } from "../ui-shell-blind-gate-model";

describe("UI shell blind gate", () => {
  it("passes only when preference, weighted lift, and no-regression gates pass", () => {
    const baseline = scores(3);
    const candidate = scores(3.4);
    const result = evaluateUiShellBlindGate(
      {
        evaluators: 4,
        entries: 24,
        preference: { sourceA: 5, sourceB: 15, tie: 4 },
        meanScores: { sourceA: baseline, sourceB: candidate }
      },
      "sourceB"
    );
    expect(result.preferenceRate).toBe(0.75);
    expect(result.weightedLift).toBe(0.4);
    expect(result.agentPreflightPassed).toBe(true);
    expect(result.runtimeApproved).toBe(false);
  });

  it("fails when a protected dimension regresses", () => {
    const baseline = scores(3);
    const candidate = {
      ...scores(3.5),
      "hud-clarity": 2.9
    };
    const result = evaluateUiShellBlindGate(
      {
        evaluators: 4,
        entries: 24,
        preference: { sourceA: 4, sourceB: 16, tie: 4 },
        meanScores: { sourceA: baseline, sourceB: candidate }
      },
      "sourceB"
    );
    expect(result.noRegression["hud-clarity"]).toBe(false);
    expect(result.agentPreflightPassed).toBe(false);
  });
});

function scores(value: number) {
  return Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [dimension, value])
  ) as Record<(typeof BLIND_SCORE_DIMENSIONS)[number], number>;
}
