export const BLIND_SCORE_DIMENSIONS = [
  "completion",
  "identity",
  "world-depth",
  "machine-credibility",
  "material-lighting",
  "flow-readability",
  "state-feedback",
  "composition-scale",
  "hud-clarity",
  "long-session-fit"
] as const;

export type BlindScoreDimension =
  (typeof BLIND_SCORE_DIMENSIONS)[number];

export type BlindSide = "A" | "B";
export type BlindPreference = BlindSide | "tie";

export const BLIND_SCORE_CONTRACT = {
  schemaVersion: 1,
  sideMapping: {
    A: "left",
    B: "right"
  },
  dimensionScores: {
    minimum: 0,
    maximum: 5,
    halfStepsAllowed: true,
    anchors: {
      0: "missing-or-unusable",
      3: "release-baseline",
      4: "high-quality",
      5: "benchmark-quality"
    }
  },
  confidence: {
    minimum: 1,
    maximum: 5,
    integerOnly: true
  },
  preferenceValues: ["A", "B", "tie"],
  dimensions: BLIND_SCORE_DIMENSIONS,
  requiredNarrativeFields: [
    "firstFocus",
    "strongestQuality",
    "largestProblem",
    "evidenceLocation"
  ],
  sourceIdentityMustRemainUnknown: true
} as const;

export interface BlindScoreEntry {
  readonly pairId: string;
  readonly scores: Readonly<
    Record<
      BlindSide,
      Readonly<Record<BlindScoreDimension, number | null>>
    >
  >;
  readonly preference: BlindPreference | null;
  readonly confidence: number | null;
  readonly firstFocus: string;
  readonly strongestQuality: string;
  readonly largestProblem: string;
  readonly evidenceLocation: string;
}

export interface BlindScoreSubmission {
  readonly schemaVersion: 1;
  readonly roundId: string;
  readonly evaluatorId: string;
  readonly entries: readonly BlindScoreEntry[];
}

export function createScoreEntry(
  pairId: string
): BlindScoreEntry {
  const empty = Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [
      dimension,
      null
    ])
  ) as Record<BlindScoreDimension, null>;
  return {
    pairId,
    scores: {
      A: { ...empty },
      B: { ...empty }
    },
    preference: null,
    confidence: null,
    firstFocus: "",
    strongestQuality: "",
    largestProblem: "",
    evidenceLocation: ""
  };
}

export function isPristineScoreSubmission(
  value: unknown
): boolean {
  if (
    !isRecord(value) ||
    value.schemaVersion !== 1 ||
    typeof value.roundId !== "string" ||
    typeof value.evaluatorId !== "string" ||
    !Array.isArray(value.entries)
  ) {
    return false;
  }
  return value.entries.every((entry) => {
    if (
      !isRecord(entry) ||
      entry.preference !== null ||
      entry.confidence !== null ||
      !isRecord(entry.scores)
    ) {
      return false;
    }
    const scoresBySide = entry.scores;
    return (["A", "B"] as const).every((side) => {
      const scores = scoresBySide[side];
      return (
        isRecord(scores) &&
        BLIND_SCORE_DIMENSIONS.every(
          (dimension) => scores[dimension] === null
        )
      );
    });
  });
}

export function validateCompletedSubmission(
  value: unknown
): BlindScoreSubmission {
  if (!isRecord(value) || value.schemaVersion !== 1) {
    throw new Error("Unsupported blind score submission");
  }
  if (
    typeof value.roundId !== "string" ||
    typeof value.evaluatorId !== "string" ||
    !Array.isArray(value.entries)
  ) {
    throw new Error("Blind score submission metadata is invalid");
  }
  const entries = value.entries.map((entry) =>
    validateEntry(entry)
  );
  if (new Set(entries.map((entry) => entry.pairId)).size !== entries.length) {
    throw new Error("Blind score submission has duplicate pair IDs");
  }
  return {
    schemaVersion: 1,
    roundId: value.roundId,
    evaluatorId: value.evaluatorId,
    entries
  };
}

function validateEntry(value: unknown): BlindScoreEntry {
  if (
    !isRecord(value) ||
    typeof value.pairId !== "string" ||
    !isRecord(value.scores)
  ) {
    throw new Error("Blind score entry is invalid");
  }
  const scores = {
    A: validateSideScores(value.scores.A),
    B: validateSideScores(value.scores.B)
  };
  if (
    value.preference !== "A" &&
    value.preference !== "B" &&
    value.preference !== "tie"
  ) {
    throw new Error(
      `Blind score ${value.pairId} needs a preference`
    );
  }
  if (
    typeof value.confidence !== "number" ||
    !Number.isInteger(value.confidence) ||
    value.confidence < 1 ||
    value.confidence > 5
  ) {
    throw new Error(
      `Blind score ${value.pairId} confidence must be 1–5`
    );
  }
  return {
    pairId: value.pairId,
    scores,
    preference: value.preference,
    confidence: value.confidence,
    firstFocus: text(value.firstFocus),
    strongestQuality: text(value.strongestQuality),
    largestProblem: text(value.largestProblem),
    evidenceLocation: text(value.evidenceLocation)
  };
}

function validateSideScores(
  value: unknown
): Record<BlindScoreDimension, number> {
  if (!isRecord(value)) {
    throw new Error("Blind side scores are invalid");
  }
  return Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => {
      const score = value[dimension];
      if (
        typeof score !== "number" ||
        !Number.isFinite(score) ||
        score < 0 ||
        score > 5
      ) {
        throw new Error(
          `Blind score ${dimension} must be between 0 and 5`
        );
      }
      return [dimension, score];
    })
  ) as Record<BlindScoreDimension, number>;
}

function text(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function isRecord(
  value: unknown
): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}
