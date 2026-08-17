import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import {
  verifyBlindPackageHashes
} from "./blind-package-hashes";
import { R10_BLIND_PAIR_COUNT } from "./r10-world-machine-capture-config";
import {
  R10_BLIND_SCORE_CONTRACT,
  R10_REQUIRED_EVALUATORS,
  R10_SCORE_DIMENSIONS,
  assertR10EvaluatorCount,
  assertOpaqueR10RoundId,
  isPristineR10ScoreSubmission
} from "./r10-world-machine-blind-contract";
import { scanAnonymousLeaks } from "./shapez-clean-room-leak-scan";

const args = parseArguments(process.argv.slice(2));
const roundRoot = path.resolve(requiredArgument(args, "round-dir"));
const privateRoot = path.join(roundRoot, "private");
const anonymousRoot = path.join(roundRoot, "anonymous");
const mapping = record(
  JSON.parse(
    await readFile(path.join(privateRoot, "pair-mapping.json"), "utf8")
  ),
  "private mapping"
);
const roundId = assertOpaqueR10RoundId(text(mapping.roundId, "roundId"));
const evaluatorCount = assertR10EvaluatorCount(
  integer(mapping.evaluatorCount, "evaluatorCount")
);
invariant(
  mapping.pairCountPerEvaluator === R10_BLIND_PAIR_COUNT,
  "pair count differs from R10 contract"
);
const assignments = arrayOfRecords(mapping.assignments, "assignments");
invariant(
  assignments.length === evaluatorCount * R10_BLIND_PAIR_COUNT,
  "private assignment count differs"
);
const firstSource = record(mapping.firstSource, "first source");
const secondSource = record(mapping.secondSource, "second source");
const dynamicMarkers = [
  text(firstSource.root, "first root"),
  text(secondSource.root, "second root"),
  text(firstSource.roundId, "first round"),
  text(secondSource.roundId, "second round"),
  path.basename(text(firstSource.root, "first root")),
  path.basename(text(secondSource.root, "second root"))
];

const evaluatorDirectories = (await readdir(anonymousRoot, {
  withFileTypes: true
}))
  .filter((entry) => entry.isDirectory())
  .map((entry) => entry.name)
  .sort();
invariant(
  evaluatorDirectories.length === evaluatorCount,
  "anonymous evaluator directory count differs"
);

const evaluatorSummaries: Array<Record<string, unknown>> = [];
const orders = new Set<string>();
for (const evaluatorCode of evaluatorDirectories) {
  const evaluatorRoot = path.join(anonymousRoot, evaluatorCode);
  const manifest = record(
    JSON.parse(
      await readFile(path.join(evaluatorRoot, "manifest.json"), "utf8")
    ),
    `${evaluatorCode} manifest`
  );
  invariant(manifest.roundCode === roundId, `${evaluatorCode} round differs`);
  invariant(
    manifest.evaluatorCode === evaluatorCode,
    `${evaluatorCode} code differs`
  );
  invariant(
    JSON.stringify(manifest.scoreContract) ===
      JSON.stringify(R10_BLIND_SCORE_CONTRACT),
    `${evaluatorCode} score contract differs`
  );
  const pairs = arrayOfRecords(manifest.pairs, `${evaluatorCode} pairs`);
  invariant(
    pairs.length === R10_BLIND_PAIR_COUNT,
    `${evaluatorCode} pair count differs`
  );
  orders.add(pairs.map((pair) => text(pair.pairCode, "pair code")).join(":"));

  const scores = JSON.parse(
    await readFile(path.join(evaluatorRoot, "scores.json"), "utf8")
  );
  invariant(
    isPristineR10ScoreSubmission(scores),
    `${evaluatorCode} score template is not pristine`
  );
  let firstLeft = 0;
  let secondLeft = 0;
  const seenPairCodes = new Set<string>();

  for (const pair of pairs) {
    const pairCode = text(pair.pairCode, "pair code");
    invariant(!seenPairCodes.has(pairCode), `${evaluatorCode} duplicates ${pairCode}`);
    seenPairCodes.add(pairCode);
    const assignment = assignments.find(
      (candidate) =>
        candidate.evaluatorCode === evaluatorCode &&
        candidate.pairCode === pairCode
    );
    invariant(assignment, `${evaluatorCode}/${pairCode} mapping missing`);
    const leftOriginal = text(assignment.leftOriginal, "left original");
    invariant(
      leftOriginal === "first-source" || leftOriginal === "second-source",
      `${evaluatorCode}/${pairCode} left source invalid`
    );
    if (leftOriginal === "first-source") firstLeft += 1;
    else secondLeft += 1;

    const publicA = text(pair.A, "public A");
    const publicB = text(pair.B, "public B");
    const composite = text(pair.composite, "composite");
    invariant(
      assignment.publicA ===
        path.posix.join("anonymous", evaluatorCode, publicA),
      `${evaluatorCode}/${pairCode} public A path differs`
    );
    invariant(
      assignment.publicB ===
        path.posix.join("anonymous", evaluatorCode, publicB),
      `${evaluatorCode}/${pairCode} public B path differs`
    );
    const expectedLeftPath =
      leftOriginal === "first-source"
        ? text(assignment.firstPath, "first path")
        : text(assignment.secondPath, "second path");
    const expectedRightPath =
      leftOriginal === "first-source"
        ? text(assignment.secondPath, "second path")
        : text(assignment.firstPath, "first path");
    await assertSameHash(
      path.join(evaluatorRoot, publicA),
      expectedLeftPath,
      `${evaluatorCode}/${pairCode}/A`
    );
    await assertSameHash(
      path.join(evaluatorRoot, publicB),
      expectedRightPath,
      `${evaluatorCode}/${pairCode}/B`
    );
    const dimensions = await readPngDimensions(
      path.join(evaluatorRoot, composite)
    );
    invariant(
      dimensions.width === 1_872 && dimensions.height === 592,
      `${evaluatorCode}/${pairCode} composite dimensions differ`
    );
    validatePublicDimensions(pair, evaluatorCode, pairCode);
  }
  invariant(
    firstLeft === R10_BLIND_PAIR_COUNT / 2 &&
      secondLeft === R10_BLIND_PAIR_COUNT / 2,
    `${evaluatorCode} side placement is not exactly balanced`
  );
  evaluatorSummaries.push({
    evaluatorCode,
    pairs: pairs.length,
    firstLeft,
    secondLeft,
    pristineScores: true
  });
}

if (evaluatorCount > 1) {
  invariant(
    orders.size > 1,
    "all evaluators received the same pair order"
  );
}
const leakReport = await scanAnonymousLeaks(
  anonymousRoot,
  dynamicMarkers
);
invariant(leakReport.passed, "anonymous source leakage detected");
const hashedFiles = await verifyBlindPackageHashes(roundRoot);

console.log(
  JSON.stringify(
    {
      gate: "world-machine-static-blind-packet-v1",
      status: "verified-awaiting-independent-evaluation",
      roundId,
      evaluators: evaluatorCount,
      pairsPerEvaluator: R10_BLIND_PAIR_COUNT,
      sourceIdentityPrivate: true,
      exactSourceCopies: true,
      sideBalance: "6/6 per evaluator",
      evaluatorOrderRandomized: true,
      publicLeakFree: true,
      pristineScoreTemplates: true,
      scoreContractVerified: true,
      hashedFiles,
      evaluatorSummaries
    },
    null,
    2
  )
);

function validatePublicDimensions(
  pair: Record<string, unknown>,
  evaluatorCode: string,
  pairCode: string
): void {
  const applicable = array(pair.applicableDimensions, "applicable dimensions");
  invariant(applicable.length > 0, `${evaluatorCode}/${pairCode} has no dimensions`);
  invariant(
    applicable.every(
      (dimension) =>
        typeof dimension === "string" &&
        R10_SCORE_DIMENSIONS.includes(
          dimension as (typeof R10_SCORE_DIMENSIONS)[number]
        )
    ),
    `${evaluatorCode}/${pairCode} has unknown dimensions`
  );
  const notApplicable = record(pair.notApplicable, "not applicable");
  invariant(
    R10_SCORE_DIMENSIONS.every(
      (dimension) =>
        applicable.includes(dimension) !==
        Object.prototype.hasOwnProperty.call(notApplicable, dimension)
    ),
    `${evaluatorCode}/${pairCode} applicability coverage differs`
  );
}

async function assertSameHash(
  first: string,
  second: string,
  label: string
): Promise<void> {
  const [firstHash, secondHash] = await Promise.all([
    sha256File(first),
    sha256File(second)
  ]);
  invariant(firstHash === secondHash, `${label} source bytes differ`);
}

async function sha256File(filename: string): Promise<string> {
  return createHash("sha256")
    .update(await readFile(filename))
    .digest("hex");
}

async function readPngDimensions(
  filename: string
): Promise<{ width: number; height: number }> {
  const bytes = await readFile(filename);
  invariant(
    bytes.length >= 24 && bytes.subarray(1, 4).toString("ascii") === "PNG",
    `${filename} is not a PNG`
  );
  return {
    width: bytes.readUInt32BE(16),
    height: bytes.readUInt32BE(20)
  };
}

function parseArguments(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const keyName = values[index];
    const value = values[index + 1];
    if (!keyName?.startsWith("--") || !value) {
      throw new Error("Arguments use --round-dir <blind-round-dir>");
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

function arrayOfRecords(
  value: unknown,
  label: string
): Record<string, unknown>[] {
  return array(value, label).map((entry) => record(entry, label));
}

function array(value: unknown, label: string): unknown[] {
  invariant(Array.isArray(value), `${label} must be an array`);
  return value;
}

function record(
  value: unknown,
  label: string
): Record<string, unknown> {
  invariant(
    typeof value === "object" && value !== null,
    `${label} must be an object`
  );
  return value as Record<string, unknown>;
}

function text(value: unknown, label: string): string {
  invariant(typeof value === "string" && value.length > 0, `${label} invalid`);
  return value;
}

function integer(value: unknown, label: string): number {
  invariant(typeof value === "number" && Number.isInteger(value), `${label} invalid`);
  return value;
}

function invariant(
  condition: unknown,
  message: string
): asserts condition {
  if (!condition) throw new Error(message);
}
