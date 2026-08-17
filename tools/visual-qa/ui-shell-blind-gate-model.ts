import type { BlindScoreDimension } from "./blind-test-model";

export const UI_SHELL_BLIND_WEIGHTS: Readonly<
  Record<BlindScoreDimension, number>
> = {
  completion: 0.15,
  identity: 0.12,
  "world-depth": 0.05,
  "machine-credibility": 0.03,
  "material-lighting": 0.1,
  "flow-readability": 0.1,
  "state-feedback": 0.1,
  "composition-scale": 0.1,
  "hud-clarity": 0.15,
  "long-session-fit": 0.1
};

export const UI_SHELL_NO_REGRESSION_DIMENSIONS = [
  "flow-readability",
  "state-feedback",
  "composition-scale",
  "hud-clarity",
  "long-session-fit"
] as const satisfies readonly BlindScoreDimension[];

export interface UiShellBlindAggregateInput {
  readonly evaluators: number;
  readonly entries: number;
  readonly preference: {
    readonly sourceA: number;
    readonly sourceB: number;
    readonly tie: number;
  };
  readonly meanScores: Readonly<
    Record<
      "sourceA" | "sourceB",
      Readonly<Record<BlindScoreDimension, number>>
    >
  >;
}

export interface UiShellBlindGateResult {
  readonly candidateSource: "sourceA" | "sourceB";
  readonly baselineSource: "sourceA" | "sourceB";
  readonly forcedChoices: number;
  readonly candidatePreferences: number;
  readonly preferenceRate: number;
  readonly weightedLift: number;
  readonly dimensionDeltas: Readonly<Record<BlindScoreDimension, number>>;
  readonly noRegression: Readonly<Record<
    (typeof UI_SHELL_NO_REGRESSION_DIMENSIONS)[number],
    boolean
  >>;
  readonly thresholds: {
    readonly preferenceRateMinimum: 0.65;
    readonly weightedLiftMinimum: 0.3;
  };
  readonly agentPreflightPassed: boolean;
  readonly eligibleForHumanDecisionRound: boolean;
  readonly runtimeApproved: false;
  readonly aaaCertified: false;
}

export function evaluateUiShellBlindGate(
  aggregate: UiShellBlindAggregateInput,
  candidateSource: "sourceA" | "sourceB"
): UiShellBlindGateResult {
  const baselineSource = candidateSource === "sourceA" ? "sourceB" : "sourceA";
  const forcedChoices =
    aggregate.preference.sourceA + aggregate.preference.sourceB;
  const candidatePreferences = aggregate.preference[candidateSource];
  const preferenceRate =
    forcedChoices === 0 ? 0 : candidatePreferences / forcedChoices;
  const dimensions = Object.keys(UI_SHELL_BLIND_WEIGHTS) as BlindScoreDimension[];
  const dimensionDeltas = Object.fromEntries(
    dimensions.map((dimension) => [
      dimension,
      round(
        aggregate.meanScores[candidateSource][dimension] -
          aggregate.meanScores[baselineSource][dimension]
      )
    ])
  ) as Record<BlindScoreDimension, number>;
  const weightedLift = round(
    dimensions.reduce(
      (total, dimension) =>
        total + dimensionDeltas[dimension] * UI_SHELL_BLIND_WEIGHTS[dimension],
      0
    )
  );
  const noRegression = Object.fromEntries(
    UI_SHELL_NO_REGRESSION_DIMENSIONS.map((dimension) => [
      dimension,
      dimensionDeltas[dimension] >= 0
    ])
  ) as Record<(typeof UI_SHELL_NO_REGRESSION_DIMENSIONS)[number], boolean>;
  const agentPreflightPassed =
    aggregate.evaluators >= 4 &&
    aggregate.entries >= 24 &&
    preferenceRate >= 0.65 &&
    weightedLift >= 0.3 &&
    Object.values(noRegression).every(Boolean);

  return {
    candidateSource,
    baselineSource,
    forcedChoices,
    candidatePreferences,
    preferenceRate: round(preferenceRate),
    weightedLift,
    dimensionDeltas,
    noRegression,
    thresholds: {
      preferenceRateMinimum: 0.65,
      weightedLiftMinimum: 0.3
    },
    agentPreflightPassed,
    eligibleForHumanDecisionRound: agentPreflightPassed,
    runtimeApproved: false,
    aaaCertified: false
  };
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}
