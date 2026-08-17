import {
  copyFile,
  mkdir,
  readFile,
  rm,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  anonymousContentDigest,
  assignPairs,
  type PairSource
} from "./blind-pairing";
import {
  BLIND_SCORE_CONTRACT,
  createScoreEntry,
  type BlindScoreSubmission
} from "./blind-test-model";
import {
  createBlindCompositeRenderer
} from "./blind-composite-renderer";
import { writeBlindPackageHashes } from "./blind-package-hashes";
import {
  assertBlindSourcesEligible,
  flipBlindPairAssignment,
  matchedBlindPngFiles,
  parseBlindRoundConfig
} from "./blind-round-input";

const {
  sourceADir,
  sourceBDir,
  roundId,
  participants,
  variant,
  outputRoot,
  sourceAMeaning,
  sourceBMeaning
} = parseBlindRoundConfig(process.argv.slice(2));
const anonymousRoot = path.join(outputRoot, "anonymous");
const privateRoot = path.join(outputRoot, "private");

await assertBlindSourcesEligible(sourceADir, sourceBDir);
const sourceFiles = await matchedBlindPngFiles(
  sourceADir,
  sourceBDir,
  variant
);
if (sourceFiles.length === 0) {
  throw new Error(
    `No matching PNG captures found for variant ${variant}`
  );
}

await rm(outputRoot, { recursive: true, force: true });
await mkdir(anonymousRoot, { recursive: true });
await mkdir(privateRoot, { recursive: true });

const pairs: PairSource[] = sourceFiles.map((filename, index) => ({
  pairId: `pair-${String(index + 1).padStart(2, "0")}`,
  sourceA: path.resolve(sourceADir, filename),
  sourceB: path.resolve(sourceBDir, filename)
}));

const privateAssignments: Array<{
  readonly evaluatorId: string;
  readonly pairId: string;
  readonly left: "source-a" | "source-b";
  readonly sourceA: string;
  readonly sourceB: string;
}> = [];

const compositeRenderer = await createBlindCompositeRenderer();
try {
  for (let participant = 1; participant <= participants; participant += 1) {
    const evaluatorId = `evaluator-${String(participant).padStart(
      3,
      "0"
    )}`;
    const evaluatorRoot = path.join(anonymousRoot, evaluatorId);
    await mkdir(evaluatorRoot, { recursive: true });
    const baseAssignments = assignPairs(
      roundId,
      evaluatorId,
      pairs
    );
    const assignments =
      participant % 2 === 0
        ? baseAssignments.map(flipBlindPairAssignment)
        : baseAssignments;
    const publicPairs = [];

    for (const assignment of assignments) {
      const leftBytes = await readFile(assignment.leftSource);
      const rightBytes = await readFile(assignment.rightSource);
      const leftName = `${assignment.pairId}-A-${anonymousContentDigest(
        {
          roundId,
          evaluatorId,
          pairId: assignment.pairId,
          side: "A"
        },
        leftBytes
      )}.png`;
      const rightName = `${assignment.pairId}-B-${anonymousContentDigest(
        {
          roundId,
          evaluatorId,
          pairId: assignment.pairId,
          side: "B"
        },
        rightBytes
      )}.png`;
      const compositeName = `${assignment.pairId}-side-by-side.png`;
      await copyFile(
        assignment.leftSource,
        path.join(evaluatorRoot, leftName)
      );
      await copyFile(
        assignment.rightSource,
        path.join(evaluatorRoot, rightName)
      );
      await compositeRenderer.render(
        leftBytes,
        rightBytes,
        path.join(evaluatorRoot, compositeName)
      );
      publicPairs.push({
        pairId: assignment.pairId,
        A: leftName,
        B: rightName,
        composite: compositeName
      });
      privateAssignments.push({
        evaluatorId,
        pairId: assignment.pairId,
        left: assignment.leftOriginal,
        sourceA: assignment.sourceA,
        sourceB: assignment.sourceB
      });
    }

    const publicManifest = {
      schemaVersion: 1,
      roundId,
      evaluatorId,
      variant,
      scoreContract: BLIND_SCORE_CONTRACT,
      pairs: publicPairs
    };
    const scoreTemplate: BlindScoreSubmission = {
      schemaVersion: 1,
      roundId,
      evaluatorId,
      entries: publicPairs.map(({ pairId }) =>
        createScoreEntry(pairId)
      )
    };
    await writeFile(
      path.join(evaluatorRoot, "manifest.json"),
      `${JSON.stringify(publicManifest, null, 2)}\n`
    );
    await writeFile(
      path.join(evaluatorRoot, "scores.json"),
      `${JSON.stringify(scoreTemplate, null, 2)}\n`
    );
  }
} finally {
  await compositeRenderer.close();
}

const privateManifest = {
  schemaVersion: 1,
  roundId,
  variant,
  sourceA: path.resolve(sourceADir),
  sourceB: path.resolve(sourceBDir),
  sourceMeaning:
    sourceAMeaning && sourceBMeaning
      ? {
          sourceA: sourceAMeaning,
          sourceB: sourceBMeaning
        }
      : null,
  participants,
  assignments: privateAssignments
};
await writeFile(
  path.join(privateRoot, "pair-mapping.json"),
  `${JSON.stringify(privateManifest, null, 2)}\n`
);
const packageHashes = await writeBlindPackageHashes(outputRoot);

console.log(
  JSON.stringify(
    {
      roundId,
      output: outputRoot,
      participants,
      pairsPerParticipant: pairs.length,
      variant,
      privateMapping:
        path.join(privateRoot, "pair-mapping.json"),
      packageHashes
    },
    null,
    2
  )
);
