import { createHmac } from "node:crypto";
import {
  copyFile,
  mkdir,
  readFile,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  CLEAN_ROOM_SCORE_CONTRACT,
  type CleanRoomMediaType
} from "./shapez-clean-room-blind-contract";
import {
  cleanRoomEvaluatorInstructions,
  createCleanRoomRawResponseEntry
} from "./shapez-clean-room-evaluator-template";
import type {
  CleanRoomEligibilityRecord,
  CleanRoomPairInput
} from "./shapez-clean-room-blind-model";

export interface EligibleCleanRoomPair {
  readonly logicalId: string;
  readonly input: CleanRoomPairInput;
  readonly eligibility: CleanRoomEligibilityRecord;
}

export interface PrivatePairAssignment {
  readonly evaluatorCode: string;
  readonly pairCode: string;
  readonly logicalId: string;
  readonly sceneId: string;
  readonly mediaType: CleanRoomMediaType;
  readonly leftOriginal: "first-source" | "second-source";
  readonly firstMeaning: string;
  readonly secondMeaning: string;
  readonly firstPath: string;
  readonly secondPath: string;
  readonly firstSha256: string;
  readonly secondSha256: string;
  readonly publicA: string;
  readonly publicB: string;
}

export function evaluatorCode(
  roundId: string,
  evaluatorIndex: number,
  key: Uint8Array | null,
  seed: string
): string {
  return `E-${opaqueDigest(
    key ?? new TextEncoder().encode(`blocked:${seed}`),
    `${roundId}:evaluator:${evaluatorIndex}`,
    8
  ).toUpperCase()}`;
}

export async function writeEvaluatorTrack(options: {
  readonly roundId: string;
  readonly evaluatorCode: string;
  readonly mediaType: CleanRoomMediaType;
  readonly pairs: readonly EligibleCleanRoomPair[];
  readonly anonymousRoot: string;
  readonly hmacKey: Uint8Array | null;
  readonly seed: string;
  readonly shuffleSides: boolean;
}): Promise<readonly PrivatePairAssignment[]> {
  const trackRoot = path.join(
    options.anonymousRoot,
    options.evaluatorCode,
    options.mediaType
  );
  const mediaRoot = path.join(trackRoot, "media");
  await mkdir(mediaRoot, { recursive: true });

  const ordered = orderPairs(options);
  const secondLeft = secondSourceLeft(options, ordered);
  const assignments: PrivatePairAssignment[] = [];
  const publicPairs = [];

  for (const pair of ordered) {
    const key = requireKey(options.hmacKey);
    const pairCode = `P-${opaqueDigest(
      key,
      `${options.roundId}:${options.evaluatorCode}:${options.mediaType}:${pair.logicalId}`,
      10
    ).toUpperCase()}`;
    const secondIsLeft = secondLeft.has(pair.logicalId);
    const left = secondIsLeft ? pair.input.second : pair.input.first;
    const right = secondIsLeft ? pair.input.first : pair.input.second;
    const leftPath = requiredPath(left.mediaPath);
    const rightPath = requiredPath(right.mediaPath);
    const [leftBytes, rightBytes] = await Promise.all([
      readFile(leftPath),
      readFile(rightPath)
    ]);
    const extension = options.mediaType === "static" ? "png" : "webm";
    const leftName = `${pairCode}-A-${mediaNameDigest(
      key,
      options,
      pairCode,
      "A",
      leftBytes
    )}.${extension}`;
    const rightName = `${pairCode}-B-${mediaNameDigest(
      key,
      options,
      pairCode,
      "B",
      rightBytes
    )}.${extension}`;
    await Promise.all([
      copyFile(leftPath, path.join(mediaRoot, leftName)),
      copyFile(rightPath, path.join(mediaRoot, rightName))
    ]);

    publicPairs.push({
      pairCode,
      task: pair.input.playerTask,
      A: `media/${leftName}`,
      B: `media/${rightName}`,
      applicableDimensions: pair.input.applicableDimensions,
      notApplicable: pair.input.notApplicable
    });
    assignments.push({
      evaluatorCode: options.evaluatorCode,
      pairCode,
      logicalId: pair.logicalId,
      sceneId: pair.input.sceneId,
      mediaType: options.mediaType,
      leftOriginal: secondIsLeft ? "second-source" : "first-source",
      firstMeaning: pair.input.first.meaning,
      secondMeaning: pair.input.second.meaning,
      firstPath: requiredPath(pair.input.first.mediaPath),
      secondPath: requiredPath(pair.input.second.mediaPath),
      firstSha256: requiredHash(pair.eligibility.firstObserved?.sha256),
      secondSha256: requiredHash(pair.eligibility.secondObserved?.sha256),
      publicA: path.posix.join(
        "anonymous",
        options.evaluatorCode,
        options.mediaType,
        "media",
        leftName
      ),
      publicB: path.posix.join(
        "anonymous",
        options.evaluatorCode,
        options.mediaType,
        "media",
        rightName
      )
    });
  }

  const status = publicPairs.length
    ? "awaiting-independent-evaluation"
    : "not-open-no-eligible-pairs";
  await writeFile(
    path.join(trackRoot, "manifest.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        roundCode: options.roundId,
        evaluatorCode: options.evaluatorCode,
        mediaType: options.mediaType,
        status,
        scoreContract: CLEAN_ROOM_SCORE_CONTRACT,
        pairs: publicPairs
      },
      null,
      2
    )}\n`
  );
  await writeFile(
    path.join(trackRoot, "raw-response.json"),
    `${JSON.stringify(
      {
        schemaVersion: 1,
        roundCode: options.roundId,
        evaluatorCode: options.evaluatorCode,
        mediaType: options.mediaType,
        status,
        entries: publicPairs.map((pair) => createCleanRoomRawResponseEntry(pair))
      },
      null,
      2
    )}\n`
  );
  await writeFile(
    path.join(trackRoot, "instructions.md"),
    cleanRoomEvaluatorInstructions(options.mediaType, publicPairs.length)
  );
  return assignments;
}

function orderPairs(options: {
  readonly evaluatorCode: string;
  readonly mediaType: CleanRoomMediaType;
  readonly pairs: readonly EligibleCleanRoomPair[];
  readonly seed: string;
}): EligibleCleanRoomPair[] {
  return [...options.pairs].sort((first, second) =>
    seededRank(
      options.seed,
      `${options.evaluatorCode}:${options.mediaType}:order:${first.logicalId}`
    ).localeCompare(
      seededRank(
        options.seed,
        `${options.evaluatorCode}:${options.mediaType}:order:${second.logicalId}`
      )
    )
  );
}

function secondSourceLeft(
  options: {
    readonly evaluatorCode: string;
    readonly mediaType: CleanRoomMediaType;
    readonly seed: string;
    readonly shuffleSides: boolean;
  },
  pairs: readonly EligibleCleanRoomPair[]
): Set<string> {
  if (!options.shuffleSides) return new Set();
  const ranked = [...pairs].sort((first, second) =>
    seededRank(
      options.seed,
      `${options.evaluatorCode}:${options.mediaType}:side:${first.logicalId}`
    ).localeCompare(
      seededRank(
        options.seed,
        `${options.evaluatorCode}:${options.mediaType}:side:${second.logicalId}`
      )
    )
  );
  return new Set(
    ranked.slice(0, Math.floor(ranked.length / 2)).map((pair) => pair.logicalId)
  );
}

function mediaNameDigest(
  key: Uint8Array,
  options: {
    readonly roundId: string;
    readonly evaluatorCode: string;
    readonly mediaType: CleanRoomMediaType;
  },
  pairCode: string,
  side: "A" | "B",
  bytes: Uint8Array
): string {
  return createHmac("sha256", key)
    .update(`${options.roundId}:${options.evaluatorCode}:${options.mediaType}:${pairCode}:${side}:`)
    .update(bytes)
    .digest("hex")
    .slice(0, 14);
}

function opaqueDigest(
  key: Uint8Array,
  value: string,
  length: number
): string {
  return createHmac("sha256", key).update(value).digest("hex").slice(0, length);
}

function seededRank(seed: string, value: string): string {
  return createHmac("sha256", seed).update(value).digest("hex");
}

function requiredPath(value: string | null): string {
  if (!value) throw new Error("eligible pair is missing media");
  return path.resolve(value);
}

function requiredHash(value: string | null | undefined): string {
  if (!value) throw new Error("eligible pair is missing media hash");
  return value;
}

function requireKey(value: Uint8Array | null): Uint8Array {
  if (!value || value.byteLength < 32) {
    throw new Error("eligible pairs require a private HMAC key of at least 32 bytes");
  }
  return value;
}
