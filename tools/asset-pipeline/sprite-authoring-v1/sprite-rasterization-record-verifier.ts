import type { SpriteSetManifest } from "./sprite-output-manifest-model";
import { SPRITE_MAX_SOURCE_SCALE } from "./sprite-authoring-limits";
import {
  booleanValue,
  enumValue,
  exactKeys,
  integerValue,
  literalValue,
  nonEmptyArrayValue,
  recordValue,
  stringValue,
  uniqueValues
} from "./sprite-manifest-value-guards";
import {
  assertSorted,
  frameIdValue,
  parseCanonicalJson,
  sha256Value,
  stableId,
  validateSourcePath
} from "./sprite-verifier-values";

const RENDERERS = ["pngjs-rgba8-srgb", "chromium-svg-srgb"] as const;

interface RasterizationRecord {
  readonly frameId: string;
  readonly sourceFile: string;
  readonly sourceSha256: string;
  readonly renderer: (typeof RENDERERS)[number];
  readonly sourceWidth: number;
  readonly sourceHeight: number;
  readonly transparentRgbPixelsCleaned: number;
}

export function verifySpriteRasterizationRecords(
  bytes: Buffer,
  manifest: SpriteSetManifest
): number {
  const root = recordValue(
    parseCanonicalJson(bytes, "qa/rasterization-records.json"),
    "qa/rasterization-records.json"
  );
  exactKeys(root, ["schemaVersion", "tool", "sourceSetId", "atlasSetId", "renderer", "records"], "qa/rasterization-records.json");
  literalValue(root.schemaVersion, 1, "rasterization records schemaVersion");
  literalValue(root.tool, "sprite-authoring-v1", "rasterization records tool");
  stableId(root.sourceSetId, "rasterization records sourceSetId", "source.sprite.");
  stableId(root.atlasSetId, "rasterization records atlasSetId", "atlas.sprite.");
  if (root.sourceSetId !== manifest.sourceSetId || root.atlasSetId !== manifest.atlasSetId) {
    throw new Error("Rasterization record IDs do not match sprite manifest");
  }
  const environment = parseRendererEnvironment(root.renderer);
  const records = nonEmptyArrayValue(root.records, "rasterization records")
    .map((entry, index) => parseRecord(entry, `rasterization records[${index}]`));
  assertSorted(records.map(({ frameId }) => frameId), "rasterization records");
  uniqueValues(records.map(({ frameId }) => frameId), "rasterization record frame IDs");
  if (records.length !== manifest.frames.length) throw new Error("Rasterization record frame count mismatch");

  const frames = new Map(manifest.frames.map((frame) => [frame.frameId, frame]));
  const assets = new Map(manifest.assetSets.map((asset) => [asset.assetSetId, asset]));
  let sourceScale: number | undefined;
  let sawSvg = false;
  for (const record of records) {
    const frame = frames.get(record.frameId);
    if (!frame) throw new Error(`Rasterization record references unknown frame: ${record.frameId}`);
    if (record.sourceFile !== frame.source.file || record.sourceSha256 !== frame.source.sha256) {
      throw new Error(`Rasterization source metadata mismatch: ${record.frameId}`);
    }
    const expectedRenderer = frame.source.file.endsWith(".svg")
      ? "chromium-svg-srgb"
      : "pngjs-rgba8-srgb";
    if (record.renderer !== expectedRenderer) throw new Error(`Rasterization renderer mismatch: ${record.frameId}`);
    sawSvg ||= expectedRenderer === "chromium-svg-srgb";
    const asset = assets.get(frame.assetSetId);
    if (!asset) throw new Error(`Rasterization record asset set is missing: ${record.frameId}`);
    const widthScale = record.sourceWidth / asset.logicalSize.width;
    const heightScale = record.sourceHeight / asset.logicalSize.height;
    if (
      !Number.isSafeInteger(widthScale) || widthScale !== heightScale ||
      widthScale < 4 || widthScale > SPRITE_MAX_SOURCE_SCALE || widthScale % 2 !== 0
    ) {
      throw new Error(`Rasterization source dimensions violate sourceScale contract: ${record.frameId}`);
    }
    if (record.transparentRgbPixelsCleaned > record.sourceWidth * record.sourceHeight) {
      throw new Error(`Rasterization cleaned-pixel count exceeds source pixels: ${record.frameId}`);
    }
    sourceScale ??= widthScale;
    if (sourceScale !== widthScale) throw new Error("Rasterization records disagree on sourceScale");
  }
  if (sawSvg !== environment.chromiumLaunched) {
    throw new Error("Rasterization Chromium launch state does not match source renderers");
  }
  if (sawSvg && environment.chromiumVersion === null) {
    throw new Error("Rasterization Chromium version is required for SVG sources");
  }
  if (!sawSvg && environment.chromiumVersion !== null) {
    throw new Error("Rasterization Chromium version must be null without SVG sources");
  }
  return required(sourceScale, "rasterization sourceScale");
}

function parseRendererEnvironment(value: unknown): {
  readonly playwrightVersion: string;
  readonly chromiumVersion: string | null;
  readonly chromiumLaunched: boolean;
} {
  const context = "rasterization renderer";
  const renderer = recordValue(value, context);
  exactKeys(renderer, ["playwrightVersion", "chromiumVersion", "chromiumLaunched"], context);
  const playwrightVersion = stringValue(renderer.playwrightVersion, `${context}.playwrightVersion`);
  if (!/^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(playwrightVersion)) {
    throw new Error("rasterization renderer.playwrightVersion must be a semantic version");
  }
  const chromiumVersion = renderer.chromiumVersion === null
    ? null
    : stringValue(renderer.chromiumVersion, `${context}.chromiumVersion`);
  if (chromiumVersion !== null && chromiumVersion.trim() === "") {
    throw new Error("rasterization renderer.chromiumVersion must not be empty");
  }
  return {
    playwrightVersion,
    chromiumVersion,
    chromiumLaunched: booleanValue(renderer.chromiumLaunched, `${context}.chromiumLaunched`)
  };
}

function parseRecord(value: unknown, context: string): RasterizationRecord {
  const record = recordValue(value, context);
  exactKeys(record, [
    "frameId", "sourceFile", "sourceSha256", "renderer", "sourceWidth",
    "sourceHeight", "transparentRgbPixelsCleaned"
  ], context);
  return {
    frameId: frameIdValue(record.frameId, `${context}.frameId`),
    sourceFile: validateSourcePath(stringValue(record.sourceFile, `${context}.sourceFile`)),
    sourceSha256: sha256Value(record.sourceSha256, `${context}.sourceSha256`),
    renderer: enumValue(record.renderer, RENDERERS, `${context}.renderer`),
    sourceWidth: integerValue(record.sourceWidth, `${context}.sourceWidth`, 1),
    sourceHeight: integerValue(record.sourceHeight, `${context}.sourceHeight`, 1),
    transparentRgbPixelsCleaned: integerValue(
      record.transparentRgbPixelsCleaned,
      `${context}.transparentRgbPixelsCleaned`,
      0
    )
  };
}

function required<T>(value: T | undefined, context: string): T {
  if (value === undefined) throw new Error(`Missing ${context}`);
  return value;
}
