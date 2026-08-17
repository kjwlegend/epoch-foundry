import { createHmac } from "node:crypto";

export const UI_SHELL_R71_EVALUATOR_IDS = [
  "evaluator-001",
  "evaluator-002",
  "evaluator-003",
  "evaluator-004"
] as const;

export interface UiShellR71BlindPairSource {
  readonly pairId: string;
  readonly viewport: string;
}

export interface UiShellR71BlindAssignment<
  Pair extends UiShellR71BlindPairSource = UiShellR71BlindPairSource
> {
  readonly evaluatorId: string;
  readonly order: number;
  readonly publicPairId: string;
  readonly pair: Pair;
  readonly left: "baseline" | "candidate";
  readonly candidateSide: "A" | "B";
}

export interface UiShellR71BlindPairing<
  Pair extends UiShellR71BlindPairSource = UiShellR71BlindPairSource
> {
  readonly roundId: string;
  readonly evaluatorIds: readonly string[];
  readonly assignments: readonly UiShellR71BlindAssignment<Pair>[];
}

/**
 * Builds the locked R7.1 12 x 4 panel. Public pair IDs are deliberately
 * unrelated to capture IDs. Every evaluator sees six candidate-left and six
 * candidate-right pairs; every pair is candidate-left for exactly two of the
 * four evaluators.
 */
export function createUiShellR71BlindPairing<
  Pair extends UiShellR71BlindPairSource
>(
  roundId: string,
  pairs: readonly Pair[],
  evaluatorIds: readonly string[] = UI_SHELL_R71_EVALUATOR_IDS
): UiShellR71BlindPairing<Pair> {
  invariant(roundId.length > 0, "R7.1 blind round ID is required");
  invariant(pairs.length === 12, "R7.1 blind round requires exactly 12 pairs");
  invariant(
    evaluatorIds.length === 4 && new Set(evaluatorIds).size === 4,
    "R7.1 blind round requires exactly four unique evaluators"
  );
  invariant(
    new Set(pairs.map(({ pairId }) => pairId)).size === 12,
    "R7.1 blind source pair IDs must be unique"
  );

  const viewports = [...new Set(pairs.map(({ viewport }) => viewport))].sort();
  invariant(viewports.length === 2, "R7.1 requires exactly two viewports");
  for (const viewport of viewports) {
    invariant(
      pairs.filter((pair) => pair.viewport === viewport).length === 6,
      `R7.1 viewport ${viewport} must contain exactly six pairs`
    );
  }

  const publicPairs = seededRank(roundId, "public-pair-ids", pairs).map(
    (pair, index) => ({
      pair,
      publicPairId: `pair-${String(index + 1).padStart(2, "0")}`,
      matrixIndex: index
    })
  );
  const assignments: UiShellR71BlindAssignment<Pair>[] = [];

  evaluatorIds.forEach((evaluatorId, evaluatorIndex) => {
    const byViewport = viewports.map((viewport) =>
      seededRank(
        roundId,
        `${evaluatorId}:order:${viewport}`,
        publicPairs.filter(({ pair }) => pair.viewport === viewport)
      )
    );
    const firstViewport =
      digest(roundId, `${evaluatorId}:first-viewport`).charCodeAt(0) % 2;
    const ordered = Array.from({ length: 12 }, (_, order) => {
      const viewportIndex = (firstViewport + order) % 2;
      const indexWithinViewport = Math.floor(order / 2);
      return byViewport[viewportIndex]![indexWithinViewport]!;
    });

    for (const [order, entry] of ordered.entries()) {
      const candidateLeft =
        (entry.matrixIndex + evaluatorIndex) % evaluatorIds.length < 2;
      assignments.push({
        evaluatorId,
        order,
        publicPairId: entry.publicPairId,
        pair: entry.pair,
        left: candidateLeft ? "candidate" : "baseline",
        candidateSide: candidateLeft ? "A" : "B"
      });
    }
  });

  const result = { roundId, evaluatorIds: [...evaluatorIds], assignments };
  assertUiShellR71BlindPairing(result);
  return result;
}

export function assertUiShellR71BlindPairing<
  Pair extends UiShellR71BlindPairSource
>(pairing: UiShellR71BlindPairing<Pair>): void {
  invariant(pairing.evaluatorIds.length === 4, "expected four evaluators");
  invariant(pairing.assignments.length === 48, "expected 48 assignments");

  for (const evaluatorId of pairing.evaluatorIds) {
    const assignments = pairing.assignments
      .filter((entry) => entry.evaluatorId === evaluatorId)
      .sort((first, second) => first.order - second.order);
    invariant(assignments.length === 12, `${evaluatorId}: expected 12 pairs`);
    invariant(
      assignments.filter(({ left }) => left === "candidate").length === 6,
      `${evaluatorId}: candidate left/right must be 6/6`
    );
    invariant(
      assignments.every(
        (entry, index) =>
          index === 0 ||
          entry.pair.viewport !== assignments[index - 1]!.pair.viewport
      ),
      `${evaluatorId}: viewport order must alternate`
    );
  }

  const publicPairIds = [
    ...new Set(pairing.assignments.map(({ publicPairId }) => publicPairId))
  ];
  invariant(publicPairIds.length === 12, "expected 12 public pair IDs");
  for (const publicPairId of publicPairIds) {
    const assignments = pairing.assignments.filter(
      (entry) => entry.publicPairId === publicPairId
    );
    invariant(assignments.length === 4, `${publicPairId}: expected four placements`);
    invariant(
      assignments.filter(({ left }) => left === "candidate").length === 2,
      `${publicPairId}: candidate placement must be 2/2`
    );
  }
}

export const assignUiShellR71BlindPairs = createUiShellR71BlindPairing;

function seededRank<T>(
  roundId: string,
  scope: string,
  values: readonly T[]
): T[] {
  return values
    .map((value, index) => ({
      value,
      rank: digest(
        roundId,
        `${scope}:${pairIdentity(value, index)}`
      )
    }))
    .sort((first, second) => first.rank.localeCompare(second.rank))
    .map(({ value }) => value);
}

function pairIdentity(value: unknown, fallback: number): string {
  if (
    typeof value === "object" &&
    value !== null &&
    "pair" in value &&
    typeof value.pair === "object" &&
    value.pair !== null &&
    "pairId" in value.pair &&
    typeof value.pair.pairId === "string"
  ) {
    return value.pair.pairId;
  }
  if (
    typeof value === "object" &&
    value !== null &&
    "pairId" in value &&
    typeof value.pairId === "string"
  ) {
    return value.pairId;
  }
  return String(fallback);
}

function digest(key: string, value: string): string {
  return createHmac("sha256", key).update(value).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
