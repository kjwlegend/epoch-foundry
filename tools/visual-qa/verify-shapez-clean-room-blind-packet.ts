import { createHash } from "node:crypto";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import { verifyBlindPackageHashes } from "./blind-package-hashes";
import {
  CLEAN_ROOM_SCORE_CONTRACT,
  type CleanRoomMediaType
} from "./shapez-clean-room-blind-contract";
import { scanAnonymousLeaks } from "./shapez-clean-room-leak-scan";
import { inspectCleanRoomMedia } from "./shapez-clean-room-media";

export interface CleanRoomPacketVerification {
  readonly roundRoot: string;
  readonly status: string;
  readonly evaluatorSlots: number;
  readonly pairAssignments: number;
  readonly pristineRawResponses: boolean;
  readonly publicLeakFree: boolean;
  readonly hashedFiles: number;
  readonly formalBenchmarkEligible: boolean;
}

export async function verifyShapezCleanRoomBlindPacket(
  roundRoot: string
): Promise<CleanRoomPacketVerification> {
  const root = path.resolve(roundRoot);
  const mapping = record(
    JSON.parse(
      await readFile(path.join(root, "private", "pair-mapping.json"), "utf8")
    ),
    "private mapping"
  );
  const build = record(
    JSON.parse(await readFile(path.join(root, "private", "build-report.json"), "utf8")),
    "build report"
  );
  const evaluatorCodes = stringArray(mapping.evaluatorCodes, "evaluator codes");
  invariant(evaluatorCodes.length >= 3, "at least three evaluator slots are required");
  invariant(new Set(evaluatorCodes).size === evaluatorCodes.length, "evaluator codes repeat");
  const actualEvaluatorDirs = (
    await readdir(path.join(root, "anonymous"), { withFileTypes: true })
  )
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
  invariant(
    JSON.stringify(actualEvaluatorDirs) === JSON.stringify([...evaluatorCodes].sort()),
    "anonymous evaluator directories differ from the private mapping"
  );

  const assignments = recordArray(mapping.assignments, "assignments");
  let publicPairCount = 0;
  for (const evaluatorCode of evaluatorCodes) {
    invariant(/^E-[A-F0-9]{8}$/.test(evaluatorCode), "evaluator code is not neutral");
    for (const mediaType of ["static", "motion"] as const) {
      const trackRoot = path.join(root, "anonymous", evaluatorCode, mediaType);
      const manifest = record(
        JSON.parse(await readFile(path.join(trackRoot, "manifest.json"), "utf8")),
        `${evaluatorCode}/${mediaType} manifest`
      );
      const response = record(
        JSON.parse(await readFile(path.join(trackRoot, "raw-response.json"), "utf8")),
        `${evaluatorCode}/${mediaType} response`
      );
      invariant(
        JSON.stringify(manifest.scoreContract) ===
          JSON.stringify(CLEAN_ROOM_SCORE_CONTRACT),
        `${evaluatorCode}/${mediaType}: score contract differs`
      );
      const pairs = recordArray(manifest.pairs, "public pairs");
      const entries = recordArray(response.entries, "raw response entries");
      invariant(pairs.length === entries.length, "manifest/response pair count differs");
      invariant(
        text(manifest.status) ===
          (pairs.length ? "awaiting-independent-evaluation" : "not-open-no-eligible-pairs"),
        "public track status differs"
      );
      publicPairCount += pairs.length;
      for (const pair of pairs) {
        const pairCode = text(pair.pairCode);
        invariant(/^P-[A-F0-9]{10}$/.test(pairCode), "pair code is not neutral");
        const entry = entries.find((candidate) => candidate.pairCode === pairCode);
        invariant(entry, `${pairCode}: raw answer slot missing`);
        assertPristineEntry(entry, pairCode);
        const assignment = assignments.find(
          (candidate) =>
            candidate.evaluatorCode === evaluatorCode &&
            candidate.pairCode === pairCode &&
            candidate.mediaType === mediaType
        );
        invariant(assignment, `${pairCode}: private assignment missing`);
        await verifyPublicMedia(root, pair, assignment, mediaType);
      }
    }
  }
  invariant(
    publicPairCount === assignments.length,
    "public pair total differs from private assignments"
  );

  const dynamicMarkers = assignments.flatMap((assignment) =>
    [
      assignment.firstMeaning,
      assignment.secondMeaning,
      assignment.firstPath,
      assignment.secondPath,
      typeof assignment.firstPath === "string" ? path.basename(assignment.firstPath) : null,
      typeof assignment.secondPath === "string" ? path.basename(assignment.secondPath) : null
    ].filter((value): value is string => typeof value === "string")
  );
  const leakReport = await scanAnonymousLeaks(
    path.join(root, "anonymous"),
    dynamicMarkers
  );
  invariant(leakReport.passed, "anonymous packet contains identity leakage");
  const hashedFiles = await verifyBlindPackageHashes(root);
  invariant(build.scoresCollected === 0, "build report must not claim collected scores");
  invariant(build.scoreFilesPristine === true, "build report does not preserve raw slots");

  return {
    roundRoot: root,
    status: text(build.status),
    evaluatorSlots: evaluatorCodes.length,
    pairAssignments: assignments.length,
    pristineRawResponses: true,
    publicLeakFree: true,
    hashedFiles,
    formalBenchmarkEligible: build.formalBenchmarkEligible === true
  };
}

async function verifyPublicMedia(
  root: string,
  pair: Record<string, unknown>,
  assignment: Record<string, unknown>,
  mediaType: CleanRoomMediaType
): Promise<void> {
  const leftOriginal = text(assignment.leftOriginal);
  invariant(
    leftOriginal === "first-source" || leftOriginal === "second-source",
    "private left assignment is invalid"
  );
  const expectedA = text(
    leftOriginal === "first-source"
      ? assignment.firstSha256
      : assignment.secondSha256
  );
  const expectedB = text(
    leftOriginal === "first-source"
      ? assignment.secondSha256
      : assignment.firstSha256
  );
  for (const [side, expected] of [
    ["A", expectedA],
    ["B", expectedB]
  ] as const) {
    const relative = text(pair[side]);
    invariant(!path.isAbsolute(relative), "public media path must be relative");
    const absolute = path.join(
      root,
      "anonymous",
      text(assignment.evaluatorCode),
      mediaType,
      relative
    );
    invariant((await sha256File(absolute)) === expected, `${side} media hash differs`);
    const observed = await inspectCleanRoomMedia(absolute, mediaType);
    invariant(
      observed.width === 1440 && observed.height === 900,
      `${side} media dimensions differ`
    );
    if (mediaType === "motion") {
      invariant(
        observed.durationSeconds !== null &&
          Math.abs(observed.durationSeconds - 10) <= 0.05 &&
          observed.framesPerSecond !== null &&
          Math.abs(observed.framesPerSecond - 30) <= 0.05,
        `${side} motion normalization differs`
      );
    }
  }
}

function assertPristineEntry(entry: Record<string, unknown>, pairCode: string): void {
  invariant(entry.preference === null, `${pairCode}: preference is prefilled`);
  invariant(entry.confidence === null, `${pairCode}: confidence is prefilled`);
  invariant(entry.leakageDetected === null, `${pairCode}: leakage result is prefilled`);
  for (const field of [
    "firstFocus",
    "routeJudgement",
    "strongestQuality",
    "largestProblem",
    "evidenceLocation",
    "leakageEvidence"
  ]) {
    invariant(entry[field] === "", `${pairCode}: ${field} is prefilled`);
  }
  const scores = record(entry.scores, `${pairCode} scores`);
  for (const side of ["A", "B"] as const) {
    const sideScores = record(scores[side], `${pairCode}/${side} scores`);
    invariant(
      Object.values(sideScores).every((value) => value === null),
      `${pairCode}/${side}: score is prefilled`
    );
  }
  const priority = record(entry.priorityFindings, `${pairCode} priorities`);
  for (const level of ["P0", "P1", "P2"]) {
    invariant(Array.isArray(priority[level]) && priority[level].length === 0, `${pairCode}: ${level} is prefilled`);
  }
}

async function sha256File(filename: string): Promise<string> {
  return createHash("sha256").update(await readFile(filename)).digest("hex");
}

function record(value: unknown, label: string): Record<string, unknown> {
  invariant(typeof value === "object" && value !== null, `${label} must be an object`);
  return value as Record<string, unknown>;
}

function recordArray(value: unknown, label: string): Record<string, unknown>[] {
  invariant(Array.isArray(value), `${label} must be an array`);
  return value.map((entry) => record(entry, label));
}

function stringArray(value: unknown, label: string): string[] {
  invariant(Array.isArray(value), `${label} must be an array`);
  return value.map((entry) => text(entry));
}

function text(value: unknown): string {
  invariant(typeof value === "string", "expected text");
  return value;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}

if (process.argv[1]?.endsWith("verify-shapez-clean-room-blind-packet.ts")) {
  const roundRoot = process.argv[2] ?? process.env.FLUXLOOM_SHAPEZ_BLIND_OUTPUT;
  if (!roundRoot) {
    throw new Error("Pass the blind packet directory as the first argument");
  }
  console.log(JSON.stringify(await verifyShapezCleanRoomBlindPacket(roundRoot), null, 2));
}
