import { createHash } from "node:crypto";
import {
  BLIND_SCORE_DIMENSIONS,
  validateCompletedSubmission,
  type BlindScoreDimension,
  type BlindScoreSubmission
} from "./blind-test-model";

export interface PrivatePairMapping {
  readonly roundId: string;
  readonly assignments: readonly {
    readonly evaluatorId: string;
    readonly pairId: string;
    readonly left: "source-a" | "source-b";
  }[];
}

export interface BlindAggregate {
  readonly roundId: string;
  readonly evaluators: number;
  readonly entries: number;
  readonly preference: {
    readonly sourceA: number;
    readonly sourceB: number;
    readonly tie: number;
    readonly left: number;
    readonly right: number;
  };
  readonly meanScores: Readonly<
    Record<
      "sourceA" | "sourceB",
      Readonly<Record<BlindScoreDimension, number>>
    >
  >;
}

export function aggregateBlindScores(
  submissions: readonly unknown[],
  mapping: PrivatePairMapping
): BlindAggregate {
  const completed = submissions.map(
    validateCompletedSubmission
  );
  if (
    completed.some(
      (submission) => submission.roundId !== mapping.roundId
    )
  ) {
    throw new Error("Blind score round does not match mapping");
  }
  const assignmentByEntry = new Map<
    string,
    PrivatePairMapping["assignments"][number]
  >();
  const expectedPairsByEvaluator = new Map<string, Set<string>>();
  for (const assignment of mapping.assignments) {
    const key = `${assignment.evaluatorId}:${assignment.pairId}`;
    if (assignmentByEntry.has(key)) {
      throw new Error(
        `Duplicate private mapping for ${assignment.evaluatorId}/${assignment.pairId}`
      );
    }
    assignmentByEntry.set(key, assignment);
    const expected =
      expectedPairsByEvaluator.get(assignment.evaluatorId) ??
      new Set<string>();
    expected.add(assignment.pairId);
    expectedPairsByEvaluator.set(
      assignment.evaluatorId,
      expected
    );
  }
  const evaluatorIds = completed.map(
    (submission) => submission.evaluatorId
  );
  if (new Set(evaluatorIds).size !== evaluatorIds.length) {
    throw new Error(
      "Blind score submissions duplicate an evaluator"
    );
  }
  for (const submission of completed) {
    const expected = expectedPairsByEvaluator.get(
      submission.evaluatorId
    );
    if (!expected) {
      throw new Error(
        `Missing private mapping for evaluator ${submission.evaluatorId}`
      );
    }
    const actual = new Set(
      submission.entries.map((entry) => entry.pairId)
    );
    if (
      actual.size !== expected.size ||
      [...actual].some((pairId) => !expected.has(pairId))
    ) {
      throw new Error(
        `Blind score submission ${submission.evaluatorId} must contain exactly the mapped pair IDs`
      );
    }
  }
  const totals = {
    sourceA: emptyTotals(),
    sourceB: emptyTotals()
  };
  const preference = {
    sourceA: 0,
    sourceB: 0,
    tie: 0,
    left: 0,
    right: 0
  };
  let entries = 0;

  for (const submission of completed) {
    for (const entry of submission.entries) {
      const assignment = assignmentByEntry.get(
        `${submission.evaluatorId}:${entry.pairId}`
      );
      if (!assignment) {
        throw new Error(
          `Missing private mapping for ${submission.evaluatorId}/${entry.pairId}`
        );
      }
      const leftIsA = assignment.left === "source-a";
      addScores(
        totals.sourceA,
        leftIsA ? entry.scores.A : entry.scores.B
      );
      addScores(
        totals.sourceB,
        leftIsA ? entry.scores.B : entry.scores.A
      );
      if (entry.preference === "tie") {
        preference.tie += 1;
      } else {
        const preferredLeft = entry.preference === "A";
        if (preferredLeft) preference.left += 1;
        else preference.right += 1;
        const preferredA = preferredLeft === leftIsA;
        if (preferredA) preference.sourceA += 1;
        else preference.sourceB += 1;
      }
      entries += 1;
    }
  }

  return {
    roundId: mapping.roundId,
    evaluators: completed.length,
    entries,
    preference,
    meanScores: {
      sourceA: means(totals.sourceA, entries),
      sourceB: means(totals.sourceB, entries)
    }
  };
}

export function blindAggregateInputHash(
  scoreTexts: readonly string[],
  mapping: PrivatePairMapping
): string {
  return createHash("sha256")
    .update(scoreTexts.join("\n"))
    .update(JSON.stringify(mapping))
    .digest("hex");
}

function emptyTotals(): Record<BlindScoreDimension, number> {
  return Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [dimension, 0])
  ) as Record<BlindScoreDimension, number>;
}

function addScores(
  target: Record<BlindScoreDimension, number>,
  scores: Readonly<Record<BlindScoreDimension, number | null>>
): void {
  for (const dimension of BLIND_SCORE_DIMENSIONS) {
    const score = scores[dimension];
    if (score === null) {
      throw new Error(`Missing completed score ${dimension}`);
    }
    target[dimension] += score;
  }
}

function means(
  totals: Readonly<Record<BlindScoreDimension, number>>,
  count: number
): Record<BlindScoreDimension, number> {
  return Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [
      dimension,
      count === 0 ? 0 : round(totals[dimension] / count)
    ])
  ) as Record<BlindScoreDimension, number>;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

export type { BlindScoreSubmission };
