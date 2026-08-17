import { execFile } from "node:child_process";
import { createHash } from "node:crypto";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import {
  CLEAN_ROOM_SCORE_CONTRACT,
  scoreDimensions,
  type CleanRoomMediaType
} from "./shapez-clean-room-blind-contract";
import type {
  CleanRoomEligibilityRecord,
  CleanRoomPairInput,
  ObservedMedia
} from "./shapez-clean-room-blind-model";

const execFileAsync = promisify(execFile);

export async function evaluateCleanRoomPair(
  input: CleanRoomPairInput
): Promise<CleanRoomEligibilityRecord> {
  const blockers: string[] = [];
  validateDimensions(input, blockers);

  const [firstObserved, secondObserved] = await Promise.all([
    inspectOrBlock(input.first.mediaPath, input.mediaType, "first", blockers),
    inspectOrBlock(input.second.mediaPath, input.mediaType, "second", blockers)
  ]);

  for (const [label, source] of [
    ["first", input.first],
    ["second", input.second]
  ] as const) {
    if (!source.sceneContractMatched) {
      blockers.push(`${label}: scene contract is not matched`);
    }
    if (!source.captureContractPassed) {
      blockers.push(`${label}: capture contract has not passed`);
    }
    if (source.pixelLeakReview !== "pass") {
      blockers.push(`${label}: pixel leak review is ${source.pixelLeakReview}`);
    }
    if (input.mediaType === "motion" && !source.normalized) {
      blockers.push(`${label}: motion media is not normalized`);
    }
    blockers.push(...source.blockers.map((reason) => `${label}: ${reason}`));
  }

  validateObservedPair(input.mediaType, firstObserved, secondObserved, blockers);
  return {
    sceneId: input.sceneId,
    matchGrade: input.matchGrade,
    mediaType: input.mediaType,
    eligible: blockers.length === 0,
    blockers: unique(blockers),
    firstObserved,
    secondObserved
  };
}

export async function inspectCleanRoomMedia(
  mediaPath: string,
  mediaType: CleanRoomMediaType
): Promise<ObservedMedia> {
  const bytes = await readFile(mediaPath);
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  if (mediaType === "static") {
    if (
      bytes.length < 24 ||
      bytes.subarray(1, 4).toString("ascii") !== "PNG"
    ) {
      return unknown(mediaType, sha256);
    }
    return {
      kind: mediaType,
      format: "png",
      width: bytes.readUInt32BE(16),
      height: bytes.readUInt32BE(20),
      durationSeconds: null,
      framesPerSecond: null,
      sha256
    };
  }

  const { stdout } = await execFileAsync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,r_frame_rate:format=duration,format_name",
      "-of",
      "json",
      mediaPath
    ],
    { encoding: "utf8", maxBuffer: 2 * 1024 * 1024 }
  );
  const probe = JSON.parse(stdout) as {
    readonly streams?: readonly {
      readonly width?: number;
      readonly height?: number;
      readonly r_frame_rate?: string;
    }[];
    readonly format?: {
      readonly duration?: string;
      readonly format_name?: string;
    };
  };
  const stream = probe.streams?.[0];
  const formatNames = probe.format?.format_name?.split(",") ?? [];
  return {
    kind: mediaType,
    format: formatNames.includes("webm") ? "webm" : "unknown",
    width: finiteNumber(stream?.width),
    height: finiteNumber(stream?.height),
    durationSeconds: finiteNumber(Number(probe.format?.duration)),
    framesPerSecond: fraction(stream?.r_frame_rate),
    sha256
  };
}

async function inspectOrBlock(
  mediaPath: string | null,
  mediaType: CleanRoomMediaType,
  label: string,
  blockers: string[]
): Promise<ObservedMedia | null> {
  if (!mediaPath) {
    blockers.push(`${label}: media is missing`);
    return null;
  }
  try {
    return await inspectCleanRoomMedia(mediaPath, mediaType);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    blockers.push(`${label}: media inspection failed (${message})`);
    return null;
  }
}

function validateDimensions(
  input: CleanRoomPairInput,
  blockers: string[]
): void {
  const allowed = new Set(scoreDimensions(input.mediaType));
  const applicable = new Set(input.applicableDimensions);
  if (applicable.size !== input.applicableDimensions.length) {
    blockers.push("applicable dimensions contain duplicates");
  }
  for (const dimension of applicable) {
    if (!allowed.has(dimension)) {
      blockers.push(`dimension ${dimension} belongs to another media contract`);
    }
  }
  const excluded = [...allowed].filter((dimension) => !applicable.has(dimension));
  if (excluded.length > 2) {
    blockers.push("more than two dimensions are not applicable");
  }
  for (const dimension of excluded) {
    if (!input.notApplicable[dimension]?.trim()) {
      blockers.push(`N/A reason missing for ${dimension}`);
    }
  }
}

function validateObservedPair(
  mediaType: CleanRoomMediaType,
  first: ObservedMedia | null,
  second: ObservedMedia | null,
  blockers: string[]
): void {
  if (!first || !second) return;
  const contract = CLEAN_ROOM_SCORE_CONTRACT.mediaContracts[mediaType];
  for (const [label, media] of [
    ["first", first],
    ["second", second]
  ] as const) {
    if (media.format !== contract.requiredFormat) {
      blockers.push(`${label}: expected ${contract.requiredFormat}, got ${media.format}`);
    }
    if (
      media.width !== contract.requiredWidth ||
      media.height !== contract.requiredHeight
    ) {
      blockers.push(
        `${label}: expected ${contract.requiredWidth}x${contract.requiredHeight}, got ${media.width}x${media.height}`
      );
    }
    if (mediaType === "motion") {
      const motion = CLEAN_ROOM_SCORE_CONTRACT.mediaContracts.motion;
      if (
        media.durationSeconds === null ||
        Math.abs(media.durationSeconds - motion.requiredDurationSeconds) > 0.05
      ) {
        blockers.push(`${label}: motion duration is not 10 seconds`);
      }
      if (
        media.framesPerSecond === null ||
        Math.abs(media.framesPerSecond - motion.requiredFps) > 0.05
      ) {
        blockers.push(`${label}: motion frame rate is not 30 FPS`);
      }
    }
  }
  if (
    first.width !== second.width ||
    first.height !== second.height ||
    first.format !== second.format
  ) {
    blockers.push("A/B media type or dimensions differ");
  }
}

function unknown(
  kind: CleanRoomMediaType,
  sha256: string
): ObservedMedia {
  return {
    kind,
    format: "unknown",
    width: null,
    height: null,
    durationSeconds: null,
    framesPerSecond: null,
    sha256
  };
}

function finiteNumber(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function fraction(value: string | undefined): number | null {
  if (!value) return null;
  const [numerator, denominator] = value.split("/").map(Number);
  if (!Number.isFinite(numerator) || !Number.isFinite(denominator) || !denominator) {
    return null;
  }
  return numerator! / denominator!;
}

function unique(values: readonly string[]): string[] {
  return [...new Set(values)];
}
