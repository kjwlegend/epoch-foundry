import { createHash } from "node:crypto";
import {
  BLIND_SCORE_DIMENSIONS,
  validateCompletedSubmission,
  type BlindScoreDimension,
  type BlindScoreSubmission
} from "./blind-test-model";

export type UiShellR71SceneStratum =
  | "matched-state"
  | "behavioral-outcome";

export interface UiShellR71PrivateMapping {
  readonly roundId: string;
  readonly assignments: readonly {
    readonly evaluatorId: string;
    readonly pairId: string;
    readonly left: "source-a" | "source-b";
    readonly viewport: string;
    readonly stratum: UiShellR71SceneStratum;
  }[];
}

export interface UiShellR71SegmentAggregate {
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

export interface UiShellR71BiasAudit {
  readonly schemaVersion: 1;
  readonly roundId: string;
  readonly evaluators: 4;
  readonly entries: 48;
  readonly overall: UiShellR71SegmentAggregate;
  readonly strata: Readonly<
    Record<UiShellR71SceneStratum, UiShellR71SegmentAggregate>
  >;
  readonly viewports: Readonly<Record<string, UiShellR71SegmentAggregate>>;
  readonly pairingBalance: {
    readonly candidateLeftPerEvaluator: 6;
    readonly candidateRightPerEvaluator: 6;
    readonly candidateLeftPerPair: 2;
    readonly candidateRightPerPair: 2;
  };
}

export function aggregateUiShellR71BlindScores(
  submissions: readonly unknown[],
  mapping: UiShellR71PrivateMapping
): UiShellR71BiasAudit {
  const completed = submissions.map(validateCompletedSubmission);
  const evaluatorIds = [...new Set(mapping.assignments.map(({ evaluatorId }) => evaluatorId))].sort();
  invariant(evaluatorIds.length === 4, "R7.1 requires exactly four mapped evaluators");
  invariant(mapping.assignments.length === 48, "R7.1 requires exactly 48 mapped entries");
  invariant(completed.length === 4, "R7.1 requires exactly four completed submissions");
  invariant(
    new Set(completed.map(({ evaluatorId }) => evaluatorId)).size === 4,
    "R7.1 submissions must come from four unique evaluators"
  );
  invariant(
    completed.every(({ roundId }) => roundId === mapping.roundId),
    "R7.1 score round does not match private mapping"
  );

  const assignmentByEntry = new Map<string, UiShellR71PrivateMapping["assignments"][number]>();
  for (const assignment of mapping.assignments) {
    const key = `${assignment.evaluatorId}:${assignment.pairId}`;
    invariant(!assignmentByEntry.has(key), `duplicate R7.1 mapping ${key}`);
    assignmentByEntry.set(key, assignment);
  }
  assertLockedPairingShape(mapping, evaluatorIds);

  const rows: ScoreRow[] = [];
  for (const submission of completed) {
    const expected = mapping.assignments.filter(
      ({ evaluatorId }) => evaluatorId === submission.evaluatorId
    );
    invariant(expected.length === 12, `${submission.evaluatorId}: expected 12 mapped pairs`);
    invariant(submission.entries.length === 12, `${submission.evaluatorId}: expected 12 scores`);
    const expectedIds = new Set(expected.map(({ pairId }) => pairId));
    invariant(
      submission.entries.every(({ pairId }) => expectedIds.has(pairId)),
      `${submission.evaluatorId}: score pair IDs differ from mapping`
    );
    for (const entry of submission.entries) {
      const assignment = assignmentByEntry.get(`${submission.evaluatorId}:${entry.pairId}`);
      invariant(assignment, `${submission.evaluatorId}/${entry.pairId}: mapping missing`);
      rows.push(toRow(entry, assignment));
    }
  }
  invariant(rows.length === 48, "R7.1 aggregation requires exactly 48 score rows");

  const viewportIds = [...new Set(rows.map(({ viewport }) => viewport))].sort();
  invariant(viewportIds.length === 2, "R7.1 aggregation requires two viewports");
  const result: UiShellR71BiasAudit = {
    schemaVersion: 1,
    roundId: mapping.roundId,
    evaluators: 4,
    entries: 48,
    overall: aggregateRows(rows),
    strata: {
      "matched-state": aggregateRows(rows.filter(({ stratum }) => stratum === "matched-state")),
      "behavioral-outcome": aggregateRows(
        rows.filter(({ stratum }) => stratum === "behavioral-outcome")
      )
    },
    viewports: Object.fromEntries(
      viewportIds.map((viewport) => [
        viewport,
        aggregateRows(rows.filter((row) => row.viewport === viewport))
      ])
    ),
    pairingBalance: {
      candidateLeftPerEvaluator: 6,
      candidateRightPerEvaluator: 6,
      candidateLeftPerPair: 2,
      candidateRightPerPair: 2
    }
  };
  invariant(result.strata["matched-state"].entries === 32, "matched-state must have 32 entries");
  invariant(result.strata["behavioral-outcome"].entries === 16, "behavioral-outcome must have 16 entries");
  invariant(
    Object.values(result.viewports).every(({ entries }) => entries === 24),
    "each viewport must have 24 entries"
  );
  return result;
}

export function uiShellR71AggregateInputHash(
  scoreTexts: readonly string[],
  mappingText: string
): string {
  return createHash("sha256").update(scoreTexts.join("\n")).update(mappingText).digest("hex");
}

interface ScoreRow {
  readonly viewport: string;
  readonly stratum: UiShellR71SceneStratum;
  readonly scores: Readonly<Record<"sourceA" | "sourceB", Readonly<Record<BlindScoreDimension, number>>>>;
  readonly preference: "sourceA" | "sourceB" | "tie";
  readonly sidePreference: "left" | "right" | "tie";
}

function toRow(
  entry: BlindScoreSubmission["entries"][number],
  assignment: UiShellR71PrivateMapping["assignments"][number]
): ScoreRow {
  const sourceALeft = assignment.left === "source-a";
  const preference =
    entry.preference === "tie"
      ? "tie"
      : (entry.preference === "A") === sourceALeft
        ? "sourceA"
        : "sourceB";
  return {
    viewport: assignment.viewport,
    stratum: assignment.stratum,
    scores: {
      sourceA: (sourceALeft ? entry.scores.A : entry.scores.B) as Record<BlindScoreDimension, number>,
      sourceB: (sourceALeft ? entry.scores.B : entry.scores.A) as Record<BlindScoreDimension, number>
    },
    preference,
    sidePreference: entry.preference === "tie" ? "tie" : entry.preference === "A" ? "left" : "right"
  };
}

function aggregateRows(rows: readonly ScoreRow[]): UiShellR71SegmentAggregate {
  const preference = { sourceA: 0, sourceB: 0, tie: 0, left: 0, right: 0 };
  const totals = { sourceA: emptyScores(), sourceB: emptyScores() };
  for (const row of rows) {
    preference[row.preference] += 1;
    if (row.sidePreference !== "tie") preference[row.sidePreference] += 1;
    for (const dimension of BLIND_SCORE_DIMENSIONS) {
      totals.sourceA[dimension] += row.scores.sourceA[dimension];
      totals.sourceB[dimension] += row.scores.sourceB[dimension];
    }
  }
  return {
    entries: rows.length,
    preference,
    meanScores: {
      sourceA: means(totals.sourceA, rows.length),
      sourceB: means(totals.sourceB, rows.length)
    }
  };
}

function assertLockedPairingShape(mapping: UiShellR71PrivateMapping, evaluatorIds: readonly string[]): void {
  const pairIds = [...new Set(mapping.assignments.map(({ pairId }) => pairId))];
  invariant(pairIds.length === 12, "R7.1 mapping requires 12 unique pairs");
  for (const evaluatorId of evaluatorIds) {
    const rows = mapping.assignments.filter((row) => row.evaluatorId === evaluatorId);
    invariant(rows.length === 12, `${evaluatorId}: mapping requires 12 entries`);
    invariant(rows.filter(({ left }) => left === "source-b").length === 6, `${evaluatorId}: candidate left/right must be 6/6`);
  }
  for (const pairId of pairIds) {
    const rows = mapping.assignments.filter((row) => row.pairId === pairId);
    invariant(rows.length === 4, `${pairId}: mapping requires four entries`);
    invariant(rows.filter(({ left }) => left === "source-b").length === 2, `${pairId}: candidate left/right must be 2/2`);
  }
}

function emptyScores(): Record<BlindScoreDimension, number> {
  return Object.fromEntries(BLIND_SCORE_DIMENSIONS.map((dimension) => [dimension, 0])) as Record<BlindScoreDimension, number>;
}

function means(values: Readonly<Record<BlindScoreDimension, number>>, count: number): Record<BlindScoreDimension, number> {
  return Object.fromEntries(BLIND_SCORE_DIMENSIONS.map((dimension) => [dimension, count === 0 ? 0 : round(values[dimension] / count)])) as Record<BlindScoreDimension, number>;
}

function round(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
