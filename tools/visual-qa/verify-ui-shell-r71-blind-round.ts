import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import {
  BLIND_SCORE_DIMENSIONS,
  isPristineScoreSubmission,
  validateCompletedSubmission,
  type BlindScoreSubmission
} from "./blind-test-model";
import type { UiShellR71PrivateMapping } from "./ui-shell-r71-bias-audit";
import { loadUiShellR71FormalSourceAuthorization } from
  "./ui-shell-r71-blind-source";

export type UiShellR71ScorePhase = "pristine" | "completed";

export interface UiShellR71BlindRoundVerification {
  readonly roundRoot: string;
  readonly roundId: string;
  readonly evaluators: 4;
  readonly entries: 48;
  readonly anonymousLeakFree: true;
  readonly authorizedRawCopiesExact: true;
  readonly immutablePackageHashesVerified: true;
  readonly scorePhase: UiShellR71ScorePhase;
  readonly scoreFiles: readonly {
    readonly evaluatorId: string;
    readonly path: string;
    readonly sha256: string;
    readonly text: string;
    readonly submission: BlindScoreSubmission;
  }[];
  readonly mapping: UiShellR71PrivateMapping;
  readonly mappingText: string;
}

export async function verifyUiShellR71BlindRound(
  directory: string,
  scorePhase: UiShellR71ScorePhase = "pristine"
): Promise<UiShellR71BlindRoundVerification> {
  const roundRoot = path.resolve(directory);
  const mappingPath = path.join(roundRoot, "private", "pair-mapping.json");
  const mappingText = await readFile(mappingPath, "utf8");
  const privateManifest = object(JSON.parse(mappingText), "private mapping");
  invariant(
    privateManifest.schemaVersion === 1 &&
      privateManifest.kind === "ui-shell-r71-private-pair-mapping" &&
      privateManifest.evaluators === 4 &&
      privateManifest.pairsPerEvaluator === 12,
    "R7.1 private mapping header differs"
  );
  invariant(
    privateManifest.runtimeApproved === false &&
      privateManifest.humanApproved === false &&
      privateManifest.aaaCertified === false,
    "R7.1 private mapping changed the decision boundary"
  );
  const roundId = text(privateManifest, "roundId");
  const sourceAuthorization = object(
    privateManifest.sourceAuthorization,
    "source authorization reference"
  );
  const verifiedSources = await loadUiShellR71FormalSourceAuthorization(
    text(sourceAuthorization, "path")
  );
  invariant(
    sourceAuthorization.status === "authorized" &&
      text(sourceAuthorization, "sha256") === verifiedSources.authorizationSha256,
    "R7.1 private mapping source authorization differs"
  );

  await verifyImmutableLedger(roundRoot);
  const privateAssignments = arrayOfObjects(
    privateManifest.assignments,
    "private assignments"
  );
  invariant(privateAssignments.length === 48, "R7.1 private mapping requires 48 entries");
  const mapping: UiShellR71PrivateMapping = {
    roundId,
    assignments: privateAssignments.map((assignment) => {
      const left = text(assignment, "left");
      const stratum = text(assignment, "stratum");
      invariant(left === "source-a" || left === "source-b", "invalid R7.1 left mapping");
      invariant(
        stratum === "matched-state" || stratum === "behavioral-outcome",
        "invalid R7.1 scene stratum"
      );
      return {
        evaluatorId: text(assignment, "evaluatorId"),
        pairId: text(assignment, "pairId"),
        left,
        viewport: text(assignment, "viewport"),
        stratum
      };
    })
  };
  const evaluatorIds = (await readdir(path.join(roundRoot, "anonymous"), {
    withFileTypes: true
  }))
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
    .sort();
  invariant(evaluatorIds.length === 4, "R7.1 anonymous package requires four evaluators");

  const forbiddenMarkers = privateMarkers(privateAssignments, verifiedSources.authorization.sources);
  const scoreFiles: UiShellR71BlindRoundVerification["scoreFiles"][number][] = [];
  for (const evaluatorId of evaluatorIds) {
    const evaluatorRoot = path.join(roundRoot, "anonymous", evaluatorId);
    const manifestPath = path.join(evaluatorRoot, "manifest.json");
    const scorePath = path.join(evaluatorRoot, "scores.json");
    const [manifestText, instructions, scoreText] = await Promise.all([
      readFile(manifestPath, "utf8"),
      readFile(path.join(evaluatorRoot, "instructions.md"), "utf8"),
      readFile(scorePath, "utf8")
    ]);
    assertNoLeak(`${manifestText}\n${instructions}\n${scoreText}`, forbiddenMarkers, evaluatorId);
    const manifest = object(JSON.parse(manifestText), `${evaluatorId} manifest`);
    invariant(
      manifest.schemaVersion === 1 &&
        manifest.roundId === roundId &&
        manifest.evaluatorId === evaluatorId &&
        manifest.instructions === "instructions.md",
      `${evaluatorId}: public manifest header differs`
    );
    const pairs = arrayOfObjects(manifest.pairs, `${evaluatorId} public pairs`);
    invariant(pairs.length === 12, `${evaluatorId}: expected 12 public pairs`);
    const submissionValue: unknown = JSON.parse(scoreText);
    const submission = scorePhase === "pristine"
      ? pristineSubmission(submissionValue, evaluatorId)
      : validateCompletedSubmission(submissionValue);
    if (scorePhase === "completed") {
      assertR71CompletedSchema(submission, evaluatorId);
    }
    invariant(
      submission.roundId === roundId && submission.evaluatorId === evaluatorId,
      `${evaluatorId}: score metadata differs`
    );
    invariant(
      JSON.stringify(pairs.map((pair) => text(pair, "pairId"))) ===
        JSON.stringify(submission.entries.map(({ pairId }) => pairId)),
      `${evaluatorId}: score pair order differs`
    );

    for (const pair of pairs) {
      const pairId = text(pair, "pairId");
      const A = text(pair, "A");
      const B = text(pair, "B");
      const composite = text(pair, "composite");
      invariant(
        /^pair-\d{2}-A-[a-f0-9]{12}\.png$/u.test(A) &&
          /^pair-\d{2}-B-[a-f0-9]{12}\.png$/u.test(B) &&
          composite === `${pairId}-side-by-side.png`,
        `${evaluatorId}/${pairId}: anonymous filenames differ`
      );
      const assignment = privateAssignments.find(
        (entry) => entry.evaluatorId === evaluatorId && entry.pairId === pairId
      );
      invariant(assignment, `${evaluatorId}/${pairId}: private assignment missing`);
      for (const [side, filename] of [["A", A], ["B", B]] as const) {
        const privateSide = object(assignment[side], `${evaluatorId}/${pairId}/${side}`);
        invariant(privateSide.file === filename, `${evaluatorId}/${pairId}/${side}: filename differs`);
        const bytes = await readFile(path.join(evaluatorRoot, filename));
        invariant(sha256(bytes) === privateSide.sha256, `${evaluatorId}/${pairId}/${side}: raw copy differs`);
        assertNoLeak(bytes.toString("latin1"), forbiddenMarkers, `${evaluatorId}/${pairId}/${side}`);
      }
      const compositeBytes = await readFile(path.join(evaluatorRoot, composite));
      assertNoLeak(compositeBytes.toString("latin1"), forbiddenMarkers, `${evaluatorId}/${pairId}/composite`);
    }
    scoreFiles.push({
      evaluatorId,
      path: scorePath,
      sha256: sha256(Buffer.from(scoreText)),
      text: scoreText,
      submission
    });
  }

  return {
    roundRoot,
    roundId,
    evaluators: 4,
    entries: 48,
    anonymousLeakFree: true,
    authorizedRawCopiesExact: true,
    immutablePackageHashesVerified: true,
    scorePhase,
    scoreFiles,
    mapping,
    mappingText
  };
}

export async function verifyUiShellR71PostScoreLedger(
  directory: string
): Promise<7> {
  const root = path.resolve(directory);
  const ledger = await readFile(
    path.join(root, "private", "post-score-hashes.sha256"),
    "utf8"
  );
  const lines = ledger.trim().split(/\r?\n/u);
  invariant(lines.length === 7, "R7.1 post-score ledger must cover seven files");
  const filenames = new Set<string>();
  for (const line of lines) {
    const match = /^([a-f0-9]{64})  (.+)$/u.exec(line);
    invariant(match?.[1] && match[2], "invalid R7.1 post-score ledger entry");
    const filename = safeRelative(match[2]);
    invariant(!filenames.has(filename), "duplicate R7.1 post-score ledger entry");
    filenames.add(filename);
    invariant(
      sha256(await readFile(path.join(root, filename))) === match[1],
      `R7.1 post-score hash differs: ${filename}`
    );
  }
  invariant(
    [...filenames].filter((filename) => filename.endsWith("/scores.json")).length === 4 &&
      filenames.has("ui-shell-r71-bias-audit.json") &&
      filenames.has("ui-shell-r71-blind-gate-report.json") &&
      filenames.has("ui-shell-r71-blind-gate-report.md"),
    "R7.1 post-score ledger coverage differs"
  );
  return 7;
}

async function verifyImmutableLedger(root: string): Promise<void> {
  const ledgerPath = path.join(root, "private", "immutable-hashes.sha256");
  const entries = new Map<string, string>();
  for (const line of (await readFile(ledgerPath, "utf8")).trim().split(/\r?\n/u)) {
    const match = /^([a-f0-9]{64})  (.+)$/u.exec(line);
    invariant(match?.[1] && match[2], "invalid R7.1 immutable ledger entry");
    const filename = safeRelative(match[2]);
    invariant(!entries.has(filename), "duplicate R7.1 immutable ledger entry");
    entries.set(filename, match[1]);
  }
  const actualFiles = (await listFiles(root)).filter(
    (filename) =>
      !isMutableScoreEvidence(filename)
  );
  invariant(
    JSON.stringify([...entries.keys()].sort()) === JSON.stringify(actualFiles),
    "R7.1 immutable ledger coverage differs"
  );
  for (const [filename, expected] of entries) {
    invariant(
      sha256(await readFile(path.join(root, filename))) === expected,
      `R7.1 immutable package hash differs: ${filename}`
    );
  }
}

function isMutableScoreEvidence(filename: string): boolean {
  return (
    filename === "private/immutable-hashes.sha256" ||
    filename === "private/post-score-hashes.sha256" ||
    filename === "ui-shell-r71-bias-audit.json" ||
    filename === "ui-shell-r71-blind-gate-report.json" ||
    filename === "ui-shell-r71-blind-gate-report.md" ||
    filename.endsWith("/scores.json")
  );
}

function privateMarkers(
  assignments: readonly Record<string, unknown>[],
  sources: readonly { readonly query: string; readonly path: string }[]
): string[] {
  return [...new Set([
    "matched-state",
    "behavioral-outcome",
    "visual-qa=",
    "ui-shell-r7",
    "source-a",
    "source-b",
    "atlas-v2-baseline",
    "safe-frame-candidate",
    ...assignments.flatMap((entry) => [
      String(entry.authorizedPairId ?? ""),
      String(entry.intent ?? ""),
      String(entry.stratum ?? ""),
      String(entry.viewport ?? "")
    ]),
    ...sources.flatMap(({ query, path: sourcePath }) => [query, sourcePath])
  ].filter((marker) => marker.length >= 4))];
}

function assertNoLeak(contents: string, markers: readonly string[], label: string): void {
  for (const marker of markers) {
    invariant(!contents.includes(marker), `${label}: anonymous package leaks private marker`);
  }
}

function pristineSubmission(value: unknown, evaluatorId: string): BlindScoreSubmission {
  invariant(isPristineScoreSubmission(value), `${evaluatorId}: score template is not pristine`);
  return value as BlindScoreSubmission;
}

function assertR71CompletedSchema(
  submission: BlindScoreSubmission,
  evaluatorId: string
): void {
  for (const entry of submission.entries) {
    for (const side of ["A", "B"] as const) {
      for (const dimension of BLIND_SCORE_DIMENSIONS) {
        const score = entry.scores[side][dimension];
        invariant(
          typeof score === "number" && Number.isInteger(score * 2),
          `${evaluatorId}/${entry.pairId}: ${dimension} must use half steps`
        );
      }
    }
    for (const field of [
      "firstFocus",
      "strongestQuality",
      "largestProblem",
      "evidenceLocation"
    ] as const) {
      invariant(
        entry[field].trim().length > 0,
        `${evaluatorId}/${entry.pairId}: ${field} is required`
      );
    }
  }
}

async function listFiles(root: string, relative = ""): Promise<string[]> {
  const entries = await readdir(path.join(root, relative), { withFileTypes: true });
  const nested = await Promise.all(entries.map((entry) => {
    const child = relative ? `${relative}/${entry.name}` : entry.name;
    return entry.isDirectory() ? listFiles(root, child) : [child];
  }));
  return nested.flat().sort();
}

function safeRelative(filename: string): string {
  invariant(
    filename.length > 0 && !path.isAbsolute(filename) && !filename.split("/").includes(".."),
    "invalid R7.1 ledger path"
  );
  return filename;
}

function object(value: unknown, label: string): Record<string, unknown> {
  invariant(typeof value === "object" && value !== null && !Array.isArray(value), `${label} must be an object`);
  return value as Record<string, unknown>;
}

function arrayOfObjects(value: unknown, label: string): Record<string, unknown>[] {
  invariant(Array.isArray(value), `${label} must be an array`);
  return value.map((entry) => object(entry, label));
}

function text(value: Record<string, unknown>, field: string): string {
  const result = value[field];
  invariant(typeof result === "string", `${field} must be text`);
  return result;
}

function sha256(bytes: Uint8Array): string {
  return createHash("sha256").update(bytes).digest("hex");
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
