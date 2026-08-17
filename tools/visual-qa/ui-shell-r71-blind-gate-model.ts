import {
  BLIND_SCORE_DIMENSIONS,
  type BlindScoreDimension
} from "./blind-test-model";
import type {
  UiShellR71BiasAudit,
  UiShellR71SegmentAggregate
} from "./ui-shell-r71-bias-audit";
import {
  UI_SHELL_BLIND_WEIGHTS,
  UI_SHELL_NO_REGRESSION_DIMENSIONS
} from "./ui-shell-blind-gate-model";

export const UI_SHELL_R71_VIEWPORT_DIMENSIONS = [
  "composition-scale",
  "hud-clarity",
  "long-session-fit"
] as const satisfies readonly BlindScoreDimension[];

export interface UiShellR71BlindGateResult {
  readonly candidateSource: "sourceB";
  readonly baselineSource: "sourceA";
  readonly forcedChoices: number;
  readonly candidatePreferences: number;
  readonly preferenceRate: number;
  readonly weightedLift: number;
  readonly overallDimensionDeltas: Readonly<Record<BlindScoreDimension, number>>;
  readonly overallNoRegression: Readonly<Record<string, boolean>>;
  readonly matchedStateNoRegression: Readonly<Record<string, boolean>>;
  readonly viewportNoRegression: Readonly<
    Record<string, Readonly<Record<string, boolean>>>
  >;
  readonly exactPanelShape: boolean;
  readonly agentPreflightPassed: boolean;
  readonly eligibleForHumanDecisionRound: boolean;
  readonly humanDecisionSampleCompleted: false;
  readonly humanApproved: false;
  readonly runtimeApproved: false;
  readonly aaaCertified: false;
}

export function evaluateUiShellR71BlindGate(
  audit: UiShellR71BiasAudit
): UiShellR71BlindGateResult {
  const overallDimensionDeltas = deltas(audit.overall);
  const matchedDeltas = deltas(audit.strata["matched-state"]);
  const forcedChoices =
    audit.overall.preference.sourceA + audit.overall.preference.sourceB;
  const preferenceRate =
    forcedChoices === 0
      ? 0
      : audit.overall.preference.sourceB / forcedChoices;
  const weightedLift = round(
    BLIND_SCORE_DIMENSIONS.reduce(
      (sum, dimension) =>
        sum +
        overallDimensionDeltas[dimension] *
          UI_SHELL_BLIND_WEIGHTS[dimension],
      0
    )
  );
  const overallNoRegression = checks(
    overallDimensionDeltas,
    UI_SHELL_NO_REGRESSION_DIMENSIONS
  );
  const matchedStateNoRegression = checks(
    matchedDeltas,
    UI_SHELL_NO_REGRESSION_DIMENSIONS
  );
  const viewportNoRegression = Object.fromEntries(
    Object.entries(audit.viewports).map(([viewport, segment]) => [
      viewport,
      checks(deltas(segment), UI_SHELL_R71_VIEWPORT_DIMENSIONS)
    ])
  );
  const exactPanelShape =
    audit.evaluators === 4 &&
    audit.entries === 48 &&
    audit.strata["matched-state"].entries === 32 &&
    audit.strata["behavioral-outcome"].entries === 16 &&
    Object.keys(audit.viewports).length === 2 &&
    Object.values(audit.viewports).every(({ entries }) => entries === 24);
  const agentPreflightPassed =
    exactPanelShape &&
    preferenceRate >= 0.65 &&
    weightedLift >= 0.3 &&
    Object.values(overallNoRegression).every(Boolean) &&
    Object.values(matchedStateNoRegression).every(Boolean) &&
    Object.values(viewportNoRegression).every((viewport) =>
      Object.values(viewport).every(Boolean)
    );

  return {
    candidateSource: "sourceB",
    baselineSource: "sourceA",
    forcedChoices,
    candidatePreferences: audit.overall.preference.sourceB,
    preferenceRate: round(preferenceRate),
    weightedLift,
    overallDimensionDeltas,
    overallNoRegression,
    matchedStateNoRegression,
    viewportNoRegression,
    exactPanelShape,
    agentPreflightPassed,
    eligibleForHumanDecisionRound: agentPreflightPassed,
    humanDecisionSampleCompleted: false,
    humanApproved: false,
    runtimeApproved: false,
    aaaCertified: false
  };
}

function deltas(
  segment: UiShellR71SegmentAggregate
): Record<BlindScoreDimension, number> {
  return Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [
      dimension,
      round(
        segment.meanScores.sourceB[dimension] -
          segment.meanScores.sourceA[dimension]
      )
    ])
  ) as Record<BlindScoreDimension, number>;
}

function checks(
  values: Readonly<Record<BlindScoreDimension, number>>,
  dimensions: readonly BlindScoreDimension[]
): Record<string, boolean> {
  return Object.fromEntries(
    dimensions.map((dimension) => [dimension, values[dimension] >= 0])
  );
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
