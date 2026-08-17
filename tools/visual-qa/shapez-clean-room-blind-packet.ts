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
import { verifyBlindPackageHashes, writeBlindPackageHashes } from "./blind-package-hashes";
import {
  CLEAN_ROOM_SCENES,
  type CleanRoomMediaType
} from "./shapez-clean-room-blind-contract";
import type {
  CleanRoomBuildOptions,
  CleanRoomBuildResult,
  CleanRoomRoundInput
} from "./shapez-clean-room-blind-model";
import {
  evaluatorCode,
  writeEvaluatorTrack,
  type EligibleCleanRoomPair,
  type PrivatePairAssignment
} from "./shapez-clean-room-blind-public";
import { scanAnonymousLeaks } from "./shapez-clean-room-leak-scan";
import { evaluateCleanRoomPair } from "./shapez-clean-room-media";

const REQUIRED_PAIR_COUNT = CLEAN_ROOM_SCENES.length * 2;

export async function buildShapezCleanRoomBlindPacket(
  input: CleanRoomRoundInput,
  options: CleanRoomBuildOptions
): Promise<CleanRoomBuildResult> {
  validateRound(input, options);
  await assertAbsent(options.outputRoot);
  await mkdir(path.dirname(options.outputRoot), { recursive: true });
  const stagingRoot = `${options.outputRoot}.staging-${process.pid}`;
  await rm(stagingRoot, { recursive: true, force: true });

  try {
    const privateRoot = path.join(stagingRoot, "private");
    const anonymousRoot = path.join(stagingRoot, "anonymous");
    await mkdir(privateRoot, { recursive: true, mode: 0o700 });
    await mkdir(anonymousRoot, { recursive: true });

    const eligibility = await Promise.all(input.pairs.map(evaluateCleanRoomPair));
    const eligiblePairs: EligibleCleanRoomPair[] = input.pairs.flatMap(
      (pair, index) => {
        const record = eligibility[index]!;
        return record.eligible
          ? [
              {
                logicalId: `${pair.sceneId}:${pair.mediaType}`,
                input: pair,
                eligibility: record
              }
            ]
          : [];
      }
    );
    if (eligiblePairs.length > 0 && (!options.hmacKey || options.hmacKey.byteLength < 32)) {
      throw new Error(
        "Eligible media exists, but FLUXLOOM_CLEAN_ROOM_PACKET_KEY is missing or shorter than 32 bytes"
      );
    }

    const assignments: PrivatePairAssignment[] = [];
    const evaluatorCodes = Array.from(
      { length: options.evaluatorCount },
      (_, index) =>
        evaluatorCode(options.roundId, index + 1, options.hmacKey, options.seed)
    );
    for (const code of evaluatorCodes) {
      for (const mediaType of ["static", "motion"] as const) {
        assignments.push(
          ...(await writeEvaluatorTrack({
            roundId: options.roundId,
            evaluatorCode: code,
            mediaType,
            pairs: eligiblePairs.filter(
              (pair) => pair.input.mediaType === mediaType
            ),
            anonymousRoot,
            hmacKey: options.hmacKey,
            seed: options.seed,
            shuffleSides: options.shuffleSides
          }))
        );
      }
    }

    const formalBenchmarkEligible =
      eligiblePairs.length === REQUIRED_PAIR_COUNT &&
      options.shuffleSides &&
      options.evaluatorCount >= 3;
    const status = formalBenchmarkEligible
      ? "ready-for-independent-scoring"
      : eligiblePairs.length > 0
        ? "partial-diagnostic"
        : "blocked-preflight";
    const mapping = {
      schemaVersion: 1,
      protocolVersion: input.protocolVersion,
      roundId: options.roundId,
      status,
      formalBenchmarkEligible,
      seed: options.seed,
      shuffleSides: options.shuffleSides,
      evaluatorCodes,
      hmacKeySha256: options.hmacKey ? sha256(options.hmacKey) : null,
      keyMaterialSerialized: false,
      sourceMappingVisibility: "private-only",
      assignments
    };
    await writePrivateJson(
      path.join(privateRoot, "pair-mapping.json"),
      mapping
    );
    await writePrivateJson(
      path.join(privateRoot, "eligibility-matrix.json"),
      {
        schemaVersion: 1,
        requiredSceneCount: CLEAN_ROOM_SCENES.length,
        requiredPairCount: REQUIRED_PAIR_COUNT,
        eligiblePairCount: eligiblePairs.length,
        formalBenchmarkEligible,
        records: eligibility,
        supportingEvidence: input.supportingEvidence
      }
    );

    const leakReport = await scanAnonymousLeaks(
      anonymousRoot,
      dynamicLeakMarkers(input)
    );
    await writePrivateJson(
      path.join(privateRoot, "leakage-report.json"),
      {
        schemaVersion: 1,
        scannerScope: "all anonymous filenames and bytes plus predeclared pixel-leak gates",
        ...leakReport
      }
    );
    if (!leakReport.passed) {
      throw new Error(
        `Anonymous packet leaks private identity markers (${leakReport.findings.length} findings)`
      );
    }

    await writePrivateJson(path.join(privateRoot, "build-report.json"), {
      schemaVersion: 1,
      roundId: options.roundId,
      status,
      evaluatorSlotCount: options.evaluatorCount,
      rawAnswerSlotsPerEvaluator: 2,
      eligiblePairCount: eligiblePairs.length,
      requiredPairCount: REQUIRED_PAIR_COUNT,
      formalBenchmarkEligible,
      publicLeakFree: true,
      scoresCollected: 0,
      scoreFilesPristine: true,
      claimBoundary:
        status === "blocked-preflight"
          ? "No anonymous comparison is open; this packet records fail-closed readiness only."
          : formalBenchmarkEligible
            ? "Media packet is ready for independent scoring; no score or quality conclusion exists yet."
            : "Only preflight-eligible pairs are exposed for diagnostic scoring; this is not a formal six-scene benchmark."
    });

    await writeBlindPackageHashes(stagingRoot);
    const hashedFileCount = await verifyBlindPackageHashes(stagingRoot);
    await rename(stagingRoot, options.outputRoot);
    return {
      roundId: options.roundId,
      status,
      evaluatorCount: options.evaluatorCount,
      eligiblePairCount: eligiblePairs.length,
      requiredPairCount: REQUIRED_PAIR_COUNT,
      formalBenchmarkEligible,
      publicLeakFree: true,
      hashedFileCount,
      eligibility
    };
  } catch (error) {
    await rm(stagingRoot, { recursive: true, force: true });
    throw error;
  }
}

function validateRound(
  input: CleanRoomRoundInput,
  options: CleanRoomBuildOptions
): void {
  invariant(
    /^r-[a-f0-9]{8,32}$/.test(options.roundId),
    "roundId must be an opaque lowercase r- plus 8–32 hex characters"
  );
  invariant(options.seed.trim().length >= 8, "an explicit seed of at least 8 characters is required");
  invariant(
    Number.isInteger(options.evaluatorCount) && options.evaluatorCount >= 3,
    "at least three independent evaluator slots are required"
  );
  invariant(
    input.pairs.length === REQUIRED_PAIR_COUNT,
    `input must declare all ${REQUIRED_PAIR_COUNT} scene/media slots, including blocked ones`
  );
  const keys = input.pairs.map((pair) => `${pair.sceneId}:${pair.mediaType}`);
  invariant(new Set(keys).size === keys.length, "scene/media slots must be unique");
  const expected = new Set(
    CLEAN_ROOM_SCENES.flatMap((scene) =>
      (["static", "motion"] as readonly CleanRoomMediaType[]).map(
        (mediaType) => `${scene.sceneId}:${mediaType}`
      )
    )
  );
  invariant(keys.every((key) => expected.has(key)), "input contains an unknown scene/media slot");
  invariant(expected.size === keys.length, "input is missing a required scene/media slot");
}

async function assertAbsent(filename: string): Promise<void> {
  try {
    await stat(filename);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") return;
    throw error;
  }
  throw new Error(`Refusing to overwrite blind evidence: ${filename}`);
}

async function writePrivateJson(filename: string, value: unknown): Promise<void> {
  await writeFile(filename, `${JSON.stringify(value, null, 2)}\n`, { mode: 0o600 });
  await chmod(filename, 0o600);
}

function dynamicLeakMarkers(input: CleanRoomRoundInput): string[] {
  return input.pairs.flatMap((pair) =>
    [pair.first, pair.second].flatMap((source) => {
      const mediaPath = source.mediaPath ? path.resolve(source.mediaPath) : null;
      return [
        source.meaning,
        mediaPath,
        mediaPath ? path.basename(mediaPath) : null
      ].filter((value): value is string => Boolean(value));
    })
  );
}

function sha256(value: Uint8Array): string {
  return createHash("sha256").update(value).digest("hex");
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}

function invariant(condition: unknown, message: string): asserts condition {
  if (!condition) throw new Error(message);
}
