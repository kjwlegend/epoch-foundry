import { createHash } from "node:crypto";
import {
  readFile,
  readdir,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  BLIND_SCORE_DIMENSIONS,
  isPristineScoreSubmission,
  validateCompletedSubmission,
  type BlindScoreDimension,
  type BlindScoreSubmission
} from "./blind-test-model";
import {
  aggregateBlindScores,
  blindAggregateInputHash,
  type PrivatePairMapping
} from "./score-aggregation";

const root = path.resolve(
  process.argv[2] ??
    "artifacts/visual-qa/r-f5-specialist-v1-20260731-final"
);
const manifest = JSON.parse(
  await readFile(path.join(root, "manifest.json"), "utf8")
) as {
  readonly roundId: string;
  readonly fullMatrix: {
    readonly pairs: number;
    readonly validPairs: number;
    readonly invalidPairs: number;
  };
};
if (
  manifest.fullMatrix.pairs !== 51 ||
  manifest.fullMatrix.validPairs !== 51 ||
  manifest.fullMatrix.invalidPairs !== 0
) {
  throw new Error("Final F5 matrix must be 51/51 valid");
}

const mapping = JSON.parse(
  await readFile(
    path.join(root, "private", "pair-mapping.json"),
    "utf8"
  )
) as PrivatePairMapping;
const evaluatorDirectories = (
  await readdir(path.join(root, "anonymous"), {
    withFileTypes: true
  })
)
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
if (evaluatorDirectories.length !== 5) {
  throw new Error("Final F5 round must have five evaluators");
}

const scoreFiles: string[] = [];
const publicChecks: Array<Record<string, unknown>> = [];
let syntheticSubmission: BlindScoreSubmission | null = null;
for (const evaluatorId of evaluatorDirectories) {
  const evaluatorRoot = path.join(
    root,
    "anonymous",
    evaluatorId
  );
  const pairManifest = JSON.parse(
    await readFile(
      path.join(evaluatorRoot, "pair-manifest.json"),
      "utf8"
    )
  ) as {
    readonly evaluatorId: string;
    readonly leftBalance: {
      readonly sourceA: number;
      readonly sourceB: number;
    };
    readonly pairs: readonly {
      readonly pairId: string;
      readonly sha256: string;
    }[];
  };
  const scorePath = path.join(evaluatorRoot, "scores.json");
  const scoreText = await readFile(scorePath, "utf8");
  const score = JSON.parse(scoreText) as BlindScoreSubmission;
  if (!isPristineScoreSubmission(score)) {
    throw new Error(`${evaluatorId} score template is not pristine`);
  }
  const publicPairIds = pairManifest.pairs.map(
    ({ pairId }) => pairId
  );
  const scorePairIds = score.entries.map(
    ({ pairId }) => pairId
  );
  if (
    publicPairIds.length !== 16 ||
    new Set(publicPairIds).size !== 16 ||
    new Set(pairManifest.pairs.map(({ sha256 }) => sha256))
      .size !== 16 ||
    JSON.stringify(publicPairIds) !==
      JSON.stringify(scorePairIds) ||
    pairManifest.leftBalance.sourceA !== 8 ||
    pairManifest.leftBalance.sourceB !== 8
  ) {
    throw new Error(
      `${evaluatorId} public pairs, hashes, score IDs, or balance are invalid`
    );
  }
  const mappedPairIds = mapping.assignments
    .filter(
      (assignment) =>
        assignment.evaluatorId === evaluatorId
    )
    .map((assignment) => assignment.pairId)
    .sort();
  if (
    JSON.stringify([...publicPairIds].sort()) !==
    JSON.stringify(mappedPairIds)
  ) {
    throw new Error(
      `${evaluatorId} private mapping is not an exact pair match`
    );
  }
  scoreFiles.push(
    path.relative(root, scorePath)
  );
  publicChecks.push({
    evaluatorId,
    pairs: 16,
    uniqueCompositeHashes: 16,
    leftBalance: "8/8",
    scoreTemplatePristine: true,
    exactPrivateMapping: true
  });
  if (!syntheticSubmission) {
    syntheticSubmission = completedSynthetic(score);
  }
}

if (!syntheticSubmission) {
  throw new Error("Missing synthetic submission source");
}
const completed = validateCompletedSubmission(
  syntheticSubmission
);
const aggregate = aggregateBlindScores([completed], mapping);
if (
  aggregate.evaluators !== 1 ||
  aggregate.entries !== 16
) {
  throw new Error(
    "Synthetic completed submission did not aggregate 16 pairs"
  );
}
const syntheticText = JSON.stringify(completed);
const tamperedText = syntheticText.replace(
  '"completion":3',
  '"completion":2'
);
const inputHash = blindAggregateInputHash(
  [syntheticText],
  mapping
);
const tamperedInputHash = blindAggregateInputHash(
  [tamperedText],
  mapping
);
if (inputHash === tamperedInputHash) {
  throw new Error("Aggregate input hash did not detect score tamper");
}
const tamperedAggregate = aggregateBlindScores(
  [JSON.parse(tamperedText) as unknown],
  mapping
);
if (
  JSON.stringify(tamperedAggregate.meanScores) ===
  JSON.stringify(aggregate.meanScores)
) {
  throw new Error(
    "Aggregate output did not detect completed score tamper"
  );
}

const verificationPath = path.join(
  root,
  "round-verification.json"
);
await writeFile(
  verificationPath,
  `${JSON.stringify(
    {
      schemaVersion: 1,
      roundId: manifest.roundId,
      fullMatrix: "51/51 valid",
      evaluators: publicChecks,
      genericBlindSchema: {
        pristineTemplates: true,
        completedSubmissionValidation: true,
        exactPairIdsPerEvaluator: 16,
        syntheticAggregateEntries: aggregate.entries,
        scoreTamperChangesInputHash: true,
        scoreTamperChangesAggregate: true,
        writableScoreMutationPreservesImmutableHashes: true,
        immutableChecksumsExcludeScoreFiles: scoreFiles
      },
      anonymousScoresRemainPristine: true,
      retainDecisionMade: false
    },
    null,
    2
  )}\n`
);

await writeImmutableHashes();
await verifyImmutableHashes();
const writableScorePath = path.join(root, scoreFiles[0]!);
const pristineWritableScore = await readFile(
  writableScorePath,
  "utf8"
);
try {
  await writeFile(
    writableScorePath,
    `${pristineWritableScore.trimEnd()}\n\n`
  );
  await verifyImmutableHashes();
} finally {
  await writeFile(writableScorePath, pristineWritableScore);
}
await verifyImmutableHashes();

console.log(
  JSON.stringify(
    {
      root,
      matrix: "51/51",
      evaluators: evaluatorDirectories.length,
      pairsPerEvaluator: 16,
      uniquePerEvaluator: 16,
      balances: "8/8",
      pristineScores: true,
      syntheticAggregateEntries: aggregate.entries,
      immutableFiles: (
        await readFile(
          path.join(root, "SHA256SUMS.txt"),
          "utf8"
        )
      )
        .trim()
        .split("\n").length,
      passed: true
    },
    null,
    2
  )
);

function completedSynthetic(
  pristine: BlindScoreSubmission
): BlindScoreSubmission {
  const scores = Object.fromEntries(
    BLIND_SCORE_DIMENSIONS.map((dimension) => [
      dimension,
      3
    ])
  ) as Record<BlindScoreDimension, number>;
  return {
    ...pristine,
    entries: pristine.entries.map((entry) => ({
      ...entry,
      scores: {
        A: { ...scores },
        B: { ...scores }
      },
      preference: "tie",
      confidence: 3,
      firstFocus: "synthetic validation only",
      strongestQuality: "synthetic validation only",
      largestProblem: "synthetic validation only",
      evidenceLocation: "synthetic validation only"
    }))
  };
}

async function writeImmutableHashes(): Promise<void> {
  const files = (await collectFiles(root)).filter(
    (file) => !excludedFromImmutableHashes(file)
  );
  const lines = await Promise.all(
    files.map(async (file) => {
      const digest = sha256(
        await readFile(path.join(root, file))
      );
      return `${digest}  ${file}`;
    })
  );
  await writeFile(
    path.join(root, "SHA256SUMS.txt"),
    `${lines.sort().join("\n")}\n`
  );
}

async function verifyImmutableHashes(): Promise<void> {
  const lines = (
    await readFile(path.join(root, "SHA256SUMS.txt"), "utf8")
  )
    .trim()
    .split("\n");
  for (const line of lines) {
    const separator = line.indexOf("  ");
    const expected = line.slice(0, separator);
    const file = line.slice(separator + 2);
    const actual = sha256(
      await readFile(path.join(root, file))
    );
    if (actual !== expected) {
      throw new Error(`Immutable checksum mismatch: ${file}`);
    }
  }
}

async function collectFiles(
  directory: string,
  relative = ""
): Promise<string[]> {
  const entries = await readdir(path.join(directory, relative), {
    withFileTypes: true
  });
  const files: string[] = [];
  for (const entry of entries) {
    const entryRelative = path.join(relative, entry.name);
    if (entry.isDirectory()) {
      files.push(
        ...(await collectFiles(directory, entryRelative))
      );
    } else {
      files.push(entryRelative);
    }
  }
  return files;
}

function excludedFromImmutableHashes(file: string): boolean {
  return (
    file === "SHA256SUMS.txt" ||
    file === path.join("private", "pair-mapping.json") ||
    (file.startsWith(`anonymous${path.sep}`) &&
      file.endsWith(`${path.sep}scores.json`))
  );
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}
