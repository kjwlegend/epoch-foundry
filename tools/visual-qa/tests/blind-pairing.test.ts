import { describe, expect, it } from "vitest";
import {
  anonymousContentDigest,
  assignPairs
} from "../blind-pairing";
import {
  aggregateBlindScores,
  blindAggregateInputHash
} from "../score-aggregation";
import {
  BLIND_SCORE_CONTRACT,
  BLIND_SCORE_DIMENSIONS,
  createScoreEntry,
  isPristineScoreSubmission
} from "../blind-test-model";

const PAIRS = Array.from({ length: 6 }, (_, index) => ({
  pairId: `pair-${index}`,
  sourceA: `/a/${index}.png`,
  sourceB: `/b/${index}.png`
}));

describe("blind visual pairing", () => {
  it("publishes the complete anonymous scoring contract", () => {
    expect(BLIND_SCORE_CONTRACT).toMatchObject({
      sideMapping: { A: "left", B: "right" },
      dimensionScores: {
        minimum: 0,
        maximum: 5,
        halfStepsAllowed: true
      },
      confidence: {
        minimum: 1,
        maximum: 5,
        integerOnly: true
      },
      preferenceValues: ["A", "B", "tie"],
      dimensions: BLIND_SCORE_DIMENSIONS,
      sourceIdentityMustRemainUnknown: true
    });
    expect(BLIND_SCORE_CONTRACT.requiredNarrativeFields).toEqual([
      "firstFocus",
      "strongestQuality",
      "largestProblem",
      "evidenceLocation"
    ]);
  });

  it("only skips completely untouched score templates", () => {
    const pristine = {
      schemaVersion: 1,
      roundId: "round-x",
      evaluatorId: "evaluator-001",
      entries: [createScoreEntry("pair-01")]
    };
    expect(isPristineScoreSubmission(pristine)).toBe(true);
    expect(
      isPristineScoreSubmission({
        ...pristine,
        entries: [
          {
            ...createScoreEntry("pair-01"),
            preference: "tie"
          }
        ]
      })
    ).toBe(false);
  });

  it("is deterministic and balances left position", () => {
    const first = assignPairs("round-x", "evaluator-001", PAIRS);
    const second = assignPairs("round-x", "evaluator-001", PAIRS);
    expect(first).toEqual(second);
    expect(
      first.filter(
        (assignment) =>
          assignment.leftOriginal === "source-a"
      )
    ).toHaveLength(3);
  });

  it("keeps odd scene counts balanced within one placement", () => {
    const oddPairs = [
      ...PAIRS,
      {
        pairId: "pair-odd",
        sourceA: "/a/odd.png",
        sourceB: "/b/odd.png"
      }
    ];
    const assignments = assignPairs(
      "round-odd",
      "evaluator-001",
      oddPairs
    );
    const sourceALeft = assignments.filter(
      ({ leftOriginal }) => leftOriginal === "source-a"
    ).length;
    const sourceBLeft = assignments.length - sourceALeft;
    expect(Math.abs(sourceALeft - sourceBLeft)).toBe(1);
  });

  it("aggregates scores after applying the private mapping", () => {
    const assignments = assignPairs(
      "round-x",
      "evaluator-001",
      PAIRS.slice(0, 2)
    );
    const entries = assignments.map((assignment) => {
      const template = createScoreEntry(assignment.pairId);
      const scoreA = Object.fromEntries(
        BLIND_SCORE_DIMENSIONS.map((dimension) => [
          dimension,
          assignment.leftOriginal === "source-a" ? 5 : 1
        ])
      );
      const scoreB = Object.fromEntries(
        BLIND_SCORE_DIMENSIONS.map((dimension) => [
          dimension,
          assignment.leftOriginal === "source-a" ? 1 : 5
        ])
      );
      return {
        ...template,
        scores: { A: scoreA, B: scoreB },
        preference:
          assignment.leftOriginal === "source-a" ? "A" : "B",
        confidence: 5
      };
    });
    const result = aggregateBlindScores(
      [
        {
          schemaVersion: 1,
          roundId: "round-x",
          evaluatorId: "evaluator-001",
          entries
        }
      ],
      {
        roundId: "round-x",
        assignments: assignments.map((assignment) => ({
          evaluatorId: assignment.evaluatorId,
          pairId: assignment.pairId,
          left: assignment.leftOriginal
        }))
      }
    );

    expect(result.preference.sourceA).toBe(2);
    expect(result.meanScores.sourceA.completion).toBe(5);
    expect(result.meanScores.sourceB.completion).toBe(1);
  });

  it("rejects partial completed submissions", () => {
    const assignments = assignPairs(
      "round-x",
      "evaluator-001",
      PAIRS.slice(0, 2)
    );
    const completeScores = Object.fromEntries(
      BLIND_SCORE_DIMENSIONS.map((dimension) => [
        dimension,
        3
      ])
    );
    const entry = {
      ...createScoreEntry(assignments[0]!.pairId),
      scores: {
        A: completeScores,
        B: completeScores
      },
      preference: "tie" as const,
      confidence: 3
    };

    expect(() =>
      aggregateBlindScores(
        [
          {
            schemaVersion: 1,
            roundId: "round-x",
            evaluatorId: "evaluator-001",
            entries: [entry]
          }
        ],
        {
          roundId: "round-x",
          assignments: assignments.map((assignment) => ({
            evaluatorId: assignment.evaluatorId,
            pairId: assignment.pairId,
            left: assignment.leftOriginal
          }))
        }
      )
    ).toThrow("exactly the mapped pair IDs");
  });

  it("locks aggregate input to score text and mapping", () => {
    const mapping = {
      roundId: "round-x",
      assignments: [
        {
          evaluatorId: "evaluator-001",
          pairId: "pair-01",
          left: "source-a" as const
        }
      ]
    };
    const first = blindAggregateInputHash(
      ['{"score":3}'],
      mapping
    );
    expect(
      blindAggregateInputHash(['{"score":4}'], mapping)
    ).not.toBe(first);
    expect(
      blindAggregateInputHash(['{"score":3}'], {
        ...mapping,
        assignments: [
          {
            ...mapping.assignments[0]!,
            left: "source-b"
          }
        ]
      })
    ).not.toBe(first);
  });

  it("salts anonymous filenames by round, evaluator, pair and side", () => {
    const bytes = new TextEncoder().encode("same capture");
    const base = {
      roundId: "r-a1b2c3d4",
      evaluatorId: "evaluator-001",
      pairId: "pair-01",
      side: "A" as const
    };
    const first = anonymousContentDigest(base, bytes);

    expect(anonymousContentDigest(base, bytes)).toBe(first);
    expect(
      anonymousContentDigest(
        { ...base, roundId: "r-e5f6a7b8" },
        bytes
      )
    ).not.toBe(first);
    expect(
      anonymousContentDigest(
        { ...base, evaluatorId: "evaluator-002" },
        bytes
      )
    ).not.toBe(first);
    expect(
      anonymousContentDigest(
        { ...base, pairId: "pair-02" },
        bytes
      )
    ).not.toBe(first);
    expect(
      anonymousContentDigest(
        { ...base, side: "B" },
        bytes
      )
    ).not.toBe(first);
  });
});
