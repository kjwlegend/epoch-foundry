import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  BLIND_SCORE_CONTRACT,
  isPristineScoreSubmission
} from "./blind-test-model";
import { verifyBlindPackageHashes } from "./blind-package-hashes";

const args = parseArgs(process.argv.slice(2));
const roundRoot = path.resolve(required(args, "round-dir"));
const expectedEvaluators = positiveInteger(
  args.get("evaluators") ?? "4",
  "evaluators"
);
const expectedPairs = positiveInteger(
  args.get("pairs") ?? "6",
  "pairs"
);
const anonymousRoot = path.join(roundRoot, "anonymous");
const privateMapping = record(
  JSON.parse(
    await readFile(
      path.join(roundRoot, "private", "pair-mapping.json"),
      "utf8"
    )
  ),
  "private mapping"
);
invariant(
  privateMapping.participants === expectedEvaluators,
  "private participant count differs"
);
invariant(
  isRecord(privateMapping.sourceMeaning),
  "source meaning is missing from private mapping"
);
const assignments = arrayOfRecords(
  privateMapping.assignments,
  "private assignments"
);
const evaluatorIds = (await readdir(anonymousRoot)).sort();
invariant(
  evaluatorIds.length === expectedEvaluators,
  `expected ${expectedEvaluators} evaluators`
);

const evaluatorSummaries = [];
for (const evaluatorId of evaluatorIds) {
  const evaluatorRoot = path.join(anonymousRoot, evaluatorId);
  const manifestText = await readFile(
    path.join(evaluatorRoot, "manifest.json"),
    "utf8"
  );
  assertPublicManifestIsAnonymous(manifestText);
  const manifest = record(JSON.parse(manifestText), "public manifest");
  invariant(
    JSON.stringify(manifest.scoreContract) ===
      JSON.stringify(BLIND_SCORE_CONTRACT),
    `${evaluatorId}: public score contract is missing or differs`
  );
  const pairs = arrayOfRecords(manifest.pairs, "public pairs");
  invariant(pairs.length === expectedPairs, `${evaluatorId}: pair count`);
  const scores = JSON.parse(
    await readFile(path.join(evaluatorRoot, "scores.json"), "utf8")
  );
  invariant(
    isPristineScoreSubmission(scores),
    `${evaluatorId}: score template is not pristine`
  );
  assertEmptyNarrativeFields(scores, evaluatorId);

  let sourceALeft = 0;
  let sourceBLeft = 0;
  for (const pair of pairs) {
    const pairId = textField(pair, "pairId");
    const leftName = textField(pair, "A");
    const rightName = textField(pair, "B");
    const compositeName = textField(pair, "composite");
    invariant(
      compositeName === `${pairId}-side-by-side.png`,
      `${evaluatorId}/${pairId}: composite name differs`
    );
    const assignment = assignments.find(
      (entry) =>
        entry.evaluatorId === evaluatorId && entry.pairId === pairId
    );
    invariant(assignment, `${evaluatorId}/${pairId}: mapping missing`);
    const leftOriginal = textField(assignment, "left");
    invariant(
      leftOriginal === "source-a" || leftOriginal === "source-b",
      `${evaluatorId}/${pairId}: invalid left source`
    );
    if (leftOriginal === "source-a") sourceALeft += 1;
    else sourceBLeft += 1;
    const sourceA = textField(assignment, "sourceA");
    const sourceB = textField(assignment, "sourceB");
    const expectedLeft = leftOriginal === "source-a" ? sourceA : sourceB;
    const expectedRight = leftOriginal === "source-a" ? sourceB : sourceA;
    await assertSameHash(
      path.join(evaluatorRoot, leftName),
      expectedLeft,
      `${evaluatorId}/${pairId}/A`
    );
    await assertSameHash(
      path.join(evaluatorRoot, rightName),
      expectedRight,
      `${evaluatorId}/${pairId}/B`
    );
    const dimensions = await readPngDimensions(
      path.join(evaluatorRoot, compositeName)
    );
    invariant(
      dimensions.width === 1_872 && dimensions.height === 592,
      `${evaluatorId}/${pairId}: composite dimensions differ`
    );
  }
  invariant(
    sourceALeft + sourceBLeft === expectedPairs &&
      Math.abs(sourceALeft - sourceBLeft) <= 1,
    `${evaluatorId}: left placement is not balanced`
  );
  evaluatorSummaries.push({
    evaluatorId,
    pairs: pairs.length,
    sourceALeft,
    sourceBLeft,
    pristineScores: true,
    composites: pairs.length
  });
}

invariant(
  assignments.length === expectedEvaluators * expectedPairs,
  "private assignment total differs"
);
const hashedFiles = await verifyBlindPackageHashes(roundRoot);
console.log(
  JSON.stringify(
    {
      roundRoot,
      evaluators: expectedEvaluators,
      pairsPerEvaluator: expectedPairs,
      sourceMeaningPrivate: true,
      publicSourceLeak: false,
      exactOriginalCopies: true,
      sideBySideComposites: expectedEvaluators * expectedPairs,
      pristineScoreTemplates: true,
      publicScoreContractVerified: true,
      hashedFiles,
      evaluatorSummaries
    },
    null,
    2
  )
);

function assertPublicManifestIsAnonymous(contents: string): void {
  const forbidden = [
    "source-a",
    "source-b",
    "css-baseline",
    "atlas-v1-candidate",
    "/baseline/",
    "/candidate/"
  ];
  for (const marker of forbidden) {
    invariant(!contents.includes(marker), `public manifest leaks ${marker}`);
  }
}

function assertEmptyNarrativeFields(value: unknown, id: string): void {
  const submission = record(value, `${id} scores`);
  const entries = arrayOfRecords(submission.entries, `${id} score entries`);
  for (const entry of entries) {
    for (const field of [
      "firstFocus",
      "strongestQuality",
      "largestProblem",
      "evidenceLocation"
    ]) {
      invariant(entry[field] === "", `${id}: ${field} is prefilled`);
    }
  }
}

async function assertSameHash(
  first: string,
  second: string,
  label: string
): Promise<void> {
  const [firstHash, secondHash] = await Promise.all([
    sha256(first),
    sha256(second)
  ]);
  invariant(firstHash === secondHash, `${label}: source copy differs`);
}

async function sha256(filename: string): Promise<string> {
  return createHash("sha256")
    .update(await readFile(filename))
    .digest("hex");
}

async function readPngDimensions(
  filename: string
): Promise<{ readonly width: number; readonly height: number }> {
  const bytes = await readFile(filename);
  invariant(bytes.subarray(1, 4).toString("ascii") === "PNG", "not PNG");
  return { width: bytes.readUInt32BE(16), height: bytes.readUInt32BE(20) };
}

function parseArgs(values: readonly string[]): Map<string, string> {
  const result = new Map<string, string>();
  for (let index = 0; index < values.length; index += 2) {
    const key = values[index];
    const value = values[index + 1];
    if (!key?.startsWith("--") || !value) {
      throw new Error("invalid arguments");
    }
    result.set(key.slice(2), value);
  }
  return result;
}

function required(
  values: ReadonlyMap<string, string>,
  key: string
): string {
  const value = values.get(key);
  if (!value) throw new Error(`Missing --${key}`);
  return value;
}

function positiveInteger(value: string, label: string): number {
  const parsed = Number(value);
  invariant(Number.isInteger(parsed) && parsed > 0, `${label} invalid`);
  return parsed;
}

function arrayOfRecords(
  value: unknown,
  label: string
): Record<string, unknown>[] {
  invariant(Array.isArray(value), `${label} must be an array`);
  return value.map((entry) => record(entry, label));
}

function record(value: unknown, label: string): Record<string, unknown> {
  invariant(isRecord(value), `${label} must be an object`);
  return value;
}

function textField(value: Record<string, unknown>, field: string): string {
  const result = value[field];
  invariant(typeof result === "string", `${field} must be text`);
  return result;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
