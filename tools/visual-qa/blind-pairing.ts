import { createHmac } from "node:crypto";

export interface PairSource {
  readonly pairId: string;
  readonly sourceA: string;
  readonly sourceB: string;
}

export interface PairAssignment extends PairSource {
  readonly evaluatorId: string;
  readonly leftSource: string;
  readonly rightSource: string;
  readonly leftOriginal: "source-a" | "source-b";
}

export function assignPairs(
  roundId: string,
  evaluatorId: string,
  pairs: readonly PairSource[]
): readonly PairAssignment[] {
  const ranked = pairs
    .map((pair) => ({
      pair,
      rank: digest(roundId, `${evaluatorId}:${pair.pairId}`)
    }))
    .sort((first, second) =>
      first.rank.localeCompare(second.rank)
    );
  const sourceBLeft = new Set(
    ranked
      .slice(0, Math.floor(pairs.length / 2))
      .map(({ pair }) => pair.pairId)
  );

  return pairs.map((pair) => {
    const bLeft = sourceBLeft.has(pair.pairId);
    return {
      ...pair,
      evaluatorId,
      leftSource: bLeft ? pair.sourceB : pair.sourceA,
      rightSource: bLeft ? pair.sourceA : pair.sourceB,
      leftOriginal: bLeft ? "source-b" : "source-a"
    };
  });
}

export function anonymousContentDigest(
  context: {
    readonly roundId: string;
    readonly evaluatorId: string;
    readonly pairId: string;
    readonly side: "A" | "B";
  },
  bytes: Uint8Array
): string {
  return createHmac(
    "sha256",
    [
      context.roundId,
      context.evaluatorId,
      context.pairId,
      context.side
    ].join(":")
  )
    .update(bytes)
    .digest("hex")
    .slice(0, 12);
}

function digest(key: string, value: string): string {
  return createHmac("sha256", key).update(value).digest("hex");
}
