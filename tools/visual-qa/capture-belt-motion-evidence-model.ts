import { createHash } from "node:crypto";
import {
  mkdir,
  mkdtemp,
  rename,
  stat
} from "node:fs/promises";
import path from "node:path";
import { PNG } from "pngjs";

export interface PixelDifference {
  readonly width: number;
  readonly height: number;
  readonly changedPixels: number;
  readonly totalPixels: number;
  readonly changedPixelRatio: number;
  readonly changedChannels: number;
  readonly totalAbsoluteChannelDelta: number;
  readonly meanAbsoluteChannelDelta: number;
  readonly maxChannelDelta: number;
  readonly boundingBox: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  } | null;
}

export interface TickWindowEvidence {
  readonly startTick: number;
  readonly endTick: number;
  readonly activeDurationMs: number;
  readonly tickDelta: number;
  readonly observedUpdatesPerSecond: number;
  readonly expectedUpdatesPerSecond: 20;
  readonly withinTolerance: boolean;
}

export function sha256(bytes: Buffer | string): string {
  return createHash("sha256").update(bytes).digest("hex");
}

export function comparePngFrames(
  beforeBytes: Buffer,
  afterBytes: Buffer
): PixelDifference {
  const before = PNG.sync.read(beforeBytes, {
    checkCRC: true,
    skipRescale: true
  });
  const after = PNG.sync.read(afterBytes, {
    checkCRC: true,
    skipRescale: true
  });
  if (
    before.width !== after.width ||
    before.height !== after.height
  ) {
    throw new Error(
      `Frame dimensions differ: ${before.width}x${before.height} versus ${after.width}x${after.height}`
    );
  }

  let changedPixels = 0;
  let changedChannels = 0;
  let totalAbsoluteChannelDelta = 0;
  let maxChannelDelta = 0;
  let minX = before.width;
  let minY = before.height;
  let maxX = -1;
  let maxY = -1;

  for (let pixel = 0; pixel < before.width * before.height; pixel += 1) {
    const offset = pixel * 4;
    let pixelChanged = false;
    for (let channel = 0; channel < 4; channel += 1) {
      const beforeValue = before.data[offset + channel];
      const afterValue = after.data[offset + channel];
      if (beforeValue === undefined || afterValue === undefined) {
        throw new Error("Decoded PNG channel is missing");
      }
      const delta = Math.abs(beforeValue - afterValue);
      if (delta === 0) continue;
      pixelChanged = true;
      changedChannels += 1;
      totalAbsoluteChannelDelta += delta;
      maxChannelDelta = Math.max(maxChannelDelta, delta);
    }
    if (!pixelChanged) continue;
    changedPixels += 1;
    const x = pixel % before.width;
    const y = Math.floor(pixel / before.width);
    minX = Math.min(minX, x);
    minY = Math.min(minY, y);
    maxX = Math.max(maxX, x);
    maxY = Math.max(maxY, y);
  }

  const totalPixels = before.width * before.height;
  return {
    width: before.width,
    height: before.height,
    changedPixels,
    totalPixels,
    changedPixelRatio: rounded(changedPixels / totalPixels, 9),
    changedChannels,
    totalAbsoluteChannelDelta,
    meanAbsoluteChannelDelta: rounded(
      totalAbsoluteChannelDelta / (totalPixels * 4),
      9
    ),
    maxChannelDelta,
    boundingBox:
      changedPixels === 0
        ? null
        : {
            x: minX,
            y: minY,
            width: maxX - minX + 1,
            height: maxY - minY + 1
          }
  };
}

export function tickWindowEvidence(
  startTick: number,
  endTick: number,
  activeDurationMs: number
): TickWindowEvidence {
  if (
    !Number.isSafeInteger(startTick) ||
    !Number.isSafeInteger(endTick) ||
    endTick < startTick ||
    !Number.isFinite(activeDurationMs) ||
    activeDurationMs <= 0
  ) {
    throw new Error("Tick window requires ordered integer ticks and positive time");
  }
  const tickDelta = endTick - startTick;
  const observedUpdatesPerSecond =
    tickDelta / (activeDurationMs / 1_000);
  return {
    startTick,
    endTick,
    activeDurationMs: rounded(activeDurationMs, 3),
    tickDelta,
    observedUpdatesPerSecond: rounded(observedUpdatesPerSecond, 4),
    expectedUpdatesPerSecond: 20,
    withinTolerance:
      observedUpdatesPerSecond >= 19 &&
      observedUpdatesPerSecond <= 21
  };
}

export async function createBeltMotionStagingRoot(
  outputRoot: string
): Promise<string> {
  const parent = path.dirname(outputRoot);
  await mkdir(parent, { recursive: true });
  return mkdtemp(
    path.join(parent, `.${path.basename(outputRoot)}.staging-`)
  );
}

export async function publishBeltMotionStaging(
  stagingRoot: string,
  outputRoot: string
): Promise<void> {
  try {
    await stat(outputRoot);
  } catch (error) {
    if (isNodeError(error) && error.code === "ENOENT") {
      await rename(stagingRoot, outputRoot);
      return;
    }
    throw error;
  }
  throw new Error(
    `Belt motion evidence output already exists and will not be overwritten: ${outputRoot}`
  );
}

function rounded(value: number, digits: number): number {
  const scale = 10 ** digits;
  return Math.round(value * scale) / scale;
}

function isNodeError(error: unknown): error is NodeJS.ErrnoException {
  return error instanceof Error && "code" in error;
}
