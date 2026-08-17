import { createHash } from "node:crypto";
import {
  chmod,
  mkdir,
  readFile,
  rename,
  rm,
  stat,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  verifyBlindPackageHashes,
  writeBlindPackageHashes
} from "./blind-package-hashes";
import { createBlindCompositeRenderer } from "./blind-composite-renderer";
import {
  matchR10CaptureSources,
  readR10CaptureSource
} from "./r10-world-machine-capture-input";
import {
  R10_BLIND_SCORE_CONTRACT,
  R10_REQUIRED_EVALUATORS,
  applicableR10Dimensions,
  assertR10EvaluatorCount,
  assertOpaqueR10RoundId,
  createR10BlindAssignments,
  createR10ScoreEntry,
  r10AnonymousMediaDigest,
  r10EvaluatorCode,
  r10EvaluatorInstructions,
  r10NotApplicableDimensions,
  type R10PublicPair
} from "./r10-world-machine-blind-contract";
import { scanAnonymousLeaks } from "./shapez-clean-room-leak-scan";

const args = parseArguments(process.argv.slice(2));
const firstRoot = requiredArgument(args, "first");
const secondRoot = requiredArgument(args, "second");
const roundId = assertOpaqueR10RoundId(
  requiredEnvironment("FLUXLOOM_R10_BLIND_ROUND")
);
const seed = requiredEnvironment("FLUXLOOM_R10_BLIND_SEED");
if (seed.length < 8) {
  throw new Error("FLUXLOOM_R10_BLIND_SEED must contain at least 8 characters");
}
const key = Buffer.from(
  requiredEnvironment("FLUXLOOM_R10_BLIND_KEY"),
  "utf8"
);
if (key.byteLength < 32) {
  throw new Error("FLUXLOOM_R10_BLIND_KEY must contain at least 32 bytes");
}
const evaluatorCount = assertR10EvaluatorCount(
  positiveInteger(
    process.env.FLUXLOOM_R10_EVALUATORS ??
      String(R10_REQUIRED_EVALUATORS),
    "FLUXLOOM_R10_EVALUATORS"
  )
);

const outputRoot = path.resolve("artifacts", "visual-qa", roundId);
const stagingRoot = `${outputRoot}.staging-${process.pid}`;
const anonymousRoot = path.join(stagingRoot, "anonymous");
const privateRoot = path.join(stagingRoot, "private");

await assertAbsent(outputRoot);
await rm(stagingRoot, { recursive: true, force: true });

let published = false;
try {
  const [first, second] = await Promise.all([
    readR10CaptureSource(firstRoot),
    readR10CaptureSource(secondRoot)
  ]);
  const pairs = matchR10CaptureSources(first, second);
  await mkdir(anonymousRoot, { recursive: true });
  await mkdir(privateRoot, { recursive: true, mode: 0o700 });

  const privateAssignments: Array<Record<string, unknown>> = [];
  const evaluatorCodes: string[] = [];
  const renderer = await createBlindCompositeRenderer();
  try {
    for (let index = 1; index <= evaluatorCount; index += 1) {
      const evaluatorCode = r10EvaluatorCode(roundId, index, key);
      evaluatorCodes.push(evaluatorCode);
      const evaluatorRoot = path.join(anonymousRoot, evaluatorCode);
      const mediaRoot = path.join(evaluatorRoot, "media");
      await mkdir(mediaRoot, { recursive: true });
      const assignmentList = createR10BlindAssignments(pairs, {
        roundId,
        evaluatorCode,
        seed,
        key
      });
      const publicPairs: R10PublicPair[] = [];

      for (const assignment of assignmentList) {
        const pair = pairs.find(
          ({ pairKey }) => pairKey === assignment.pairKey
        );
        if (!pair) {
          throw new Error(`Missing input for ${assignment.pairKey}`);
        }
        const left = assignment.secondSourceIsLeft
          ? pair.second
          : pair.first;
        const right = assignment.secondSourceIsLeft
          ? pair.first
          : pair.second;
        const [leftBytes, rightBytes] = await Promise.all([
          readFile(left.absolutePath),
          readFile(right.absolutePath)
        ]);
        const leftName = `${assignment.pairCode}-A-${r10AnonymousMediaDigest(
          key,
          {
            roundId,
            evaluatorCode,
            pairCode: assignment.pairCode,
            side: "A"
          },
          leftBytes
        )}.png`;
        const rightName = `${assignment.pairCode}-B-${r10AnonymousMediaDigest(
          key,
          {
            roundId,
            evaluatorCode,
            pairCode: assignment.pairCode,
            side: "B"
          },
          rightBytes
        )}.png`;
        const compositeName = `${assignment.pairCode}-side-by-side.png`;
        await Promise.all([
          writeFile(path.join(mediaRoot, leftName), leftBytes),
          writeFile(path.join(mediaRoot, rightName), rightBytes)
        ]);
        await renderer.render(
          leftBytes,
          rightBytes,
          path.join(mediaRoot, compositeName)
        );

        const applicableDimensions = applicableR10Dimensions(pair.plan);
        const notApplicable = r10NotApplicableDimensions(
          applicableDimensions
        );
        publicPairs.push({
          pairCode: assignment.pairCode,
          task: pair.playerTask,
          A: `media/${leftName}`,
          B: `media/${rightName}`,
          composite: `media/${compositeName}`,
          applicableDimensions,
          notApplicable
        });
        privateAssignments.push({
          evaluatorCode,
          pairCode: assignment.pairCode,
          pairKey: pair.pairKey,
          leftOriginal: assignment.secondSourceIsLeft
            ? "second-source"
            : "first-source",
          firstPath: pair.first.absolutePath,
          secondPath: pair.second.absolutePath,
          firstSha256: pair.first.capture.sha256,
          secondSha256: pair.second.capture.sha256,
          publicA: path.posix.join(
            "anonymous",
            evaluatorCode,
            "media",
            leftName
          ),
          publicB: path.posix.join(
            "anonymous",
            evaluatorCode,
            "media",
            rightName
          )
        });
      }

      await writeFile(
        path.join(evaluatorRoot, "manifest.json"),
        `${JSON.stringify(
          {
            schemaVersion: 1,
            roundCode: roundId,
            evaluatorCode,
            status: "awaiting-independent-evaluation",
            scoreContract: R10_BLIND_SCORE_CONTRACT,
            pairs: publicPairs
          },
          null,
          2
        )}\n`
      );
      await writeFile(
        path.join(evaluatorRoot, "scores.json"),
        `${JSON.stringify(
          {
            schemaVersion: 1,
            roundCode: roundId,
            evaluatorCode,
            status: "awaiting-independent-evaluation",
            entries: publicPairs.map(createR10ScoreEntry)
          },
          null,
          2
        )}\n`
      );
      await writeFile(
        path.join(evaluatorRoot, "instructions.md"),
        r10EvaluatorInstructions(publicPairs.length)
      );
    }
  } finally {
    await renderer.close();
  }

  await writePrivateJson(path.join(privateRoot, "pair-mapping.json"), {
    schemaVersion: 1,
    roundId,
    status: "awaiting-independent-evaluation",
    evaluatorCount,
    evaluatorCodes,
    pairCountPerEvaluator: pairs.length,
    sideBalancePerEvaluator: {
      firstSourceLeft: pairs.length / 2,
      secondSourceLeft: pairs.length / 2
    },
    seedSha256: sha256(Buffer.from(seed, "utf8")),
    hmacKeySha256: sha256(key),
    hmacKeySerialized: false,
    sourceMappingVisibility: "private-only",
    firstSource: {
      root: first.root,
      roundId: first.roundId,
      manifestSha256: first.manifestSha256,
      entrypointSha256: first.entrypointSha256,
      distSha256: first.distSha256
    },
    secondSource: {
      root: second.root,
      roundId: second.roundId,
      manifestSha256: second.manifestSha256,
      entrypointSha256: second.entrypointSha256,
      distSha256: second.distSha256
    },
    assignments: privateAssignments
  });

  const leakReport = await scanAnonymousLeaks(anonymousRoot, [
    first.root,
    second.root,
    first.roundId,
    second.roundId,
    path.basename(first.root),
    path.basename(second.root)
  ]);
  await writePrivateJson(
    path.join(privateRoot, "leakage-report.json"),
    {
      schemaVersion: 1,
      scannerScope: "all anonymous filenames and bytes",
      ...leakReport
    }
  );
  if (!leakReport.passed) {
    throw new Error(
      `Anonymous packet contains ${leakReport.findings.length} source leaks: ${JSON.stringify(
        leakReport.findings
      )}`
    );
  }

  await writePrivateJson(path.join(privateRoot, "build-report.json"), {
    schemaVersion: 1,
    roundId,
    status: "awaiting-independent-evaluation",
    evaluatorCount,
    pairCountPerEvaluator: pairs.length,
    publicLeakFree: true,
    sourceOrderMeaningNotRecorded: true,
    scoreFilesPristine: true,
    claimBoundary:
      "The packet is ready for isolated scoring. It contains no preference result or quality decision."
  });
  await writeBlindPackageHashes(stagingRoot);
  const hashedFiles = await verifyBlindPackageHashes(stagingRoot);
  await rename(stagingRoot, outputRoot);
  published = true;

  console.log(
    JSON.stringify(
      {
        roundId,
        output: outputRoot,
        status: "awaiting-independent-evaluation",
        evaluators: evaluatorCount,
        pairsPerEvaluator: pairs.length,
        publicLeakFree: true,
        hashedFiles
      },
      null,
      2
    )
  );
} finally {
  if (!published) {
    await rm(stagingRoot, { recursive: true, force: true });
  }
}

async function writePrivateJson(
  filename: string,
  value: unknown
): Promise<void> {
  await writeFile(filename, `${JSON.stringify(value, null, 2)}\n`, {
    mode: 0o600
  });
  await chmod(filename, 0o600);
}

async function assertAbsent(filename: string): Promise<void> {
  try {
    await stat(filename);
  } catch (error) {
    if (isMissingPath(error)) return;
    throw error;
  }
  throw new Error(`Refusing to overwrite blind evidence: ${filename}`);
}

function parseArguments(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const keyName = values[index];
    const value = values[index + 1];
    if (!keyName?.startsWith("--") || !value) {
      throw new Error("Arguments use --first <capture-dir> --second <capture-dir>");
    }
    result.set(keyName.slice(2), value);
  }
  return result;
}

function requiredArgument(
  values: ReadonlyMap<string, string>,
  name: string
): string {
  const value = values.get(name);
  if (!value) throw new Error(`Missing --${name}`);
  return value;
}

function requiredEnvironment(name: string): string {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`${name} is required`);
  return value;
}

function positiveInteger(value: string, label: string): number {
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive integer`);
  }
  return parsed;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function isMissingPath(error: unknown): boolean {
  return (
    error instanceof Error &&
    "code" in error &&
    error.code === "ENOENT"
  );
}
