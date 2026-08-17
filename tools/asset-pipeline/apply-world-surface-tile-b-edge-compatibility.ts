import { createHash } from "node:crypto";
import {
  mkdir,
  readFile,
  rename,
  writeFile
} from "node:fs/promises";
import path from "node:path";
import {
  blendTileBCenterIntoSource,
  defaultTileBBlendSettings
} from "./world-surface-tile-b-blend";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import { readTileBImage } from "./world-surface-tile-b-process";
import type {
  TileBBlendSettings,
  TileBGenerationMetrics
} from "./world-surface-tile-b-types";

export interface TileBEdgeCompatibilityRequest {
  readonly tileAPath: string;
  readonly authoredTileBPath: string;
  readonly outputPath: string;
  readonly blend?: Partial<TileBBlendSettings>;
}

export interface TileBEdgeCompatibilityResult {
  readonly schemaVersion: 1;
  readonly tileAPath: string;
  readonly authoredTileBPath: string;
  readonly outputPath: string;
  readonly tileASha256: string;
  readonly authoredTileBSha256: string;
  readonly outputSha256: string;
  readonly width: number;
  readonly height: number;
  readonly colorSpace: "sRGB";
  readonly bitDepth: 8;
  readonly outputChannels: "rgb";
  readonly alpha: "none-opaque";
  readonly blend: TileBBlendSettings;
  readonly metrics: TileBGenerationMetrics;
  readonly maskImplementation: "scalar-array-no-alpha";
  readonly runtimeApproved: false;
}

/**
 * Applies Tile-A-compatible outer pixels to an independently authored Tile-B.
 * This stage does not synthesize, rearrange, or recolor either source image.
 */
export async function applyWorldSurfaceTileBEdgeCompatibility(
  request: TileBEdgeCompatibilityRequest
): Promise<TileBEdgeCompatibilityResult> {
  const tileAPath = path.resolve(request.tileAPath);
  const authoredTileBPath = path.resolve(request.authoredTileBPath);
  const outputPath = path.resolve(request.outputPath);
  if (outputPath === tileAPath || outputPath === authoredTileBPath) {
    throw new Error("Tile-B edge-compatible output must use a new path");
  }

  const [tileA, authoredTileB] = await Promise.all([
    readTileBImage(tileAPath),
    readTileBImage(authoredTileBPath)
  ]);
  const blend = {
    ...defaultTileBBlendSettings(tileA.width, tileA.height),
    ...request.blend
  };
  const blended = blendTileBCenterIntoSource(tileA, authoredTileB, blend);
  assertCompatibleEdges(blended.metrics);
  if (
    blended.metrics.centerMeanAbsoluteDelta <= 0 ||
    blended.metrics.centerChangedPixelRatio <= 0
  ) {
    throw new Error("Authored Tile-B does not produce a distinct center");
  }

  const encoded = encodeSrgbRgbPng(tileA.width, tileA.height, blended.rgb);
  await writeAtomic(outputPath, encoded);
  const [tileABytes, authoredTileBBytes] = await Promise.all([
    readFile(tileAPath),
    readFile(authoredTileBPath)
  ]);
  return {
    schemaVersion: 1,
    tileAPath,
    authoredTileBPath,
    outputPath,
    tileASha256: sha256(tileABytes),
    authoredTileBSha256: sha256(authoredTileBBytes),
    outputSha256: sha256(encoded),
    width: tileA.width,
    height: tileA.height,
    colorSpace: "sRGB",
    bitDepth: 8,
    outputChannels: "rgb",
    alpha: "none-opaque",
    blend,
    metrics: blended.metrics,
    maskImplementation: "scalar-array-no-alpha",
    runtimeApproved: false
  };
}

function assertCompatibleEdges(metrics: TileBGenerationMetrics): void {
  for (const [edge, metric] of Object.entries(metrics.matchingSourceEdges)) {
    if (metric.mismatchChannels !== 0 || metric.maximumAbsoluteDelta !== 0) {
      throw new Error(`Tile-B ${edge} edge does not exactly match Tile-A`);
    }
  }
}

async function writeAtomic(outputPath: string, value: Buffer): Promise<void> {
  await mkdir(path.dirname(outputPath), { recursive: true });
  const temporaryPath = `${outputPath}.tmp-${process.pid}`;
  await writeFile(temporaryPath, value);
  await rename(temporaryPath, outputPath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}
