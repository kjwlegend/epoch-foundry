import { createHash } from "node:crypto";
import {
  copyFile,
  mkdir,
  mkdtemp,
  readFile,
  rename,
  rm,
  writeFile
} from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import {
  blendTileBCenterIntoSource,
  defaultTileBBlendSettings
} from "./world-surface-tile-b-blend";
import { encodeSrgbRgbPng } from "./world-surface-tile-b-png";
import {
  readTileBImage,
  readTileBToolVersions,
  runGmicTileBSynthesis,
  tileBDecodeCommand
} from "./world-surface-tile-b-process";
import {
  normalizedTileBSeed,
  stableGmicSeed
} from "./world-surface-tile-b-seed";
import type {
  TileBBlendSettings,
  TileBGenerationRequest,
  TileBGenerationResult,
  TileBSynthesisSettings
} from "./world-surface-tile-b-types";

const DEFAULT_SYNTHESIS: TileBSynthesisSettings = {
  scales: 2,
  patchSize: 7,
  blendingSize: 5,
  precision: 1
};
const REQUIRED_GMIC_VERSION = "Version 4.0.3";
const REQUIRED_IMAGEMAGICK_PREFIX = "Version: ImageMagick 7.1.2-29 ";

export async function generateWorldSurfaceTileB(
  request: TileBGenerationRequest
): Promise<TileBGenerationResult> {
  const sourcePath = path.resolve(request.sourcePath);
  const outputPath = path.resolve(request.outputPath);
  if (sourcePath === outputPath) {
    throw new Error("Tile-B output must not overwrite Tile-A source");
  }
  const source = await readTileBImage(sourcePath);
  const synthesis = resolveSynthesisSettings(request.synthesis);
  const blend = resolveBlendSettings(
    source.width,
    source.height,
    request.blend
  );
  const seedInput = normalizedTileBSeed(request.seed);
  const gmicSeed = stableGmicSeed(request.seed);
  const temporaryRoot = await mkdtemp(
    path.join(tmpdir(), "fluxloom-world-surface-tile-b-")
  );
  const periodizedPath = path.join(temporaryRoot, "periodized.png");
  const toolHome = path.join(temporaryRoot, "tool-home");

  try {
    const tools = await readTileBToolVersions(toolHome);
    assertToolVersions(tools);
    const command = await runGmicTileBSynthesis({
      sourcePath,
      outputPath: periodizedPath,
      width: source.width,
      height: source.height,
      seed: gmicSeed,
      settings: synthesis,
      toolHome
    });
    const synthesized = await readTileBImage(periodizedPath);
    const blended = blendTileBCenterIntoSource(source, synthesized, blend);
    assertTileBMetrics(blended.metrics);
    const encoded = encodeSrgbRgbPng(
      source.width,
      source.height,
      blended.rgb
    );
    await writeAtomic(outputPath, encoded);
    if (request.keepPeriodizedIntermediatePath) {
      const retainedPath = path.resolve(request.keepPeriodizedIntermediatePath);
      await mkdir(path.dirname(retainedPath), { recursive: true });
      await copyFile(periodizedPath, retainedPath);
    }
    const [sourceBytes, periodizedBytes] = await Promise.all([
      readFile(sourcePath),
      readFile(periodizedPath)
    ]);
    return {
      schemaVersion: 1,
      sourcePath,
      outputPath,
      sourceSha256: sha256(sourceBytes),
      outputSha256: sha256(encoded),
      periodizedIntermediateSha256: sha256(periodizedBytes),
      seedInput,
      gmicSeed,
      width: source.width,
      height: source.height,
      colorSpace: "sRGB",
      bitDepth: 8,
      outputChannels: "rgb",
      alpha: "none-opaque",
      synthesis,
      blend,
      commands: {
        gmic: normalizeRecordedCommand(
          command,
          sourcePath,
          periodizedPath
        ),
        decode: normalizeRecordedCommand(
          tileBDecodeCommand(sourcePath),
          sourcePath,
          periodizedPath
        ),
        environment: {
          HOME: "<TEMP_TOOL_HOME>",
          OMP_NUM_THREADS: "1",
          GMIC_THREADS: "1",
          LC_ALL: "C"
        }
      },
      tools,
      metrics: blended.metrics,
      maskImplementation: "scalar-array-no-alpha",
      runtimeApproved: false
    };
  } finally {
    await rm(temporaryRoot, { recursive: true, force: true });
  }
}

function assertToolVersions(
  tools: TileBGenerationResult["tools"]
): void {
  if (tools.gmic !== REQUIRED_GMIC_VERSION) {
    throw new Error(
      `Tile-B requires ${REQUIRED_GMIC_VERSION}; received ${tools.gmic}`
    );
  }
  if (!tools.imageMagick.startsWith(REQUIRED_IMAGEMAGICK_PREFIX)) {
    throw new Error(
      `Tile-B requires ImageMagick 7.1.2-29; received ${tools.imageMagick}`
    );
  }
}

function resolveSynthesisSettings(
  partial: TileBGenerationRequest["synthesis"]
): TileBSynthesisSettings {
  const settings = { ...DEFAULT_SYNTHESIS, ...partial };
  const values = [
    settings.scales,
    settings.patchSize,
    settings.blendingSize,
    settings.precision
  ];
  if (values.some((value) => !Number.isFinite(value) || value < 0)) {
    throw new Error("Tile-B synthesis settings must be finite and non-negative");
  }
  if (!Number.isInteger(settings.scales) || !Number.isInteger(settings.patchSize)) {
    throw new Error("Tile-B scales and patchSize must be integers");
  }
  if (settings.patchSize < 1) {
    throw new Error("Tile-B patchSize must be at least 1");
  }
  return settings;
}

function resolveBlendSettings(
  width: number,
  height: number,
  partial: TileBGenerationRequest["blend"]
): TileBBlendSettings {
  return {
    ...defaultTileBBlendSettings(width, height),
    ...partial
  };
}

function assertTileBMetrics(
  metrics: TileBGenerationResult["metrics"]
): void {
  for (const [edge, metric] of Object.entries(metrics.matchingSourceEdges)) {
    if (metric.mismatchChannels !== 0 || metric.maximumAbsoluteDelta !== 0) {
      throw new Error(`Tile-B ${edge} edge does not exactly match Tile-A`);
    }
  }
  if (
    metrics.centerMeanAbsoluteDelta <= 0 ||
    metrics.centerChangedPixelRatio <= 0
  ) {
    throw new Error("Tile-B synthesis did not produce a distinct center");
  }
}

function normalizeRecordedCommand(
  command: readonly string[],
  sourcePath: string,
  periodizedPath: string
): readonly string[] {
  return command.map((argument) =>
    argument === sourcePath
      ? "<TILE_A_SOURCE>"
      : argument === periodizedPath
        ? "<GMIC_PERIODIZED>"
        : argument
  );
}

async function writeAtomic(
  outputPath: string,
  value: Buffer
): Promise<void> {
  await mkdir(path.dirname(outputPath), { recursive: true });
  const temporaryPath = `${outputPath}.tmp-${process.pid}`;
  await writeFile(temporaryPath, value);
  await rename(temporaryPath, outputPath);
}

function sha256(value: Buffer): string {
  return createHash("sha256").update(value).digest("hex");
}
