import type { SpriteSetManifest } from "./sprite-output-manifest-model";
import {
  arrayValue,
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
  enumNumber,
  frameIdValue,
  kebabValue,
  nearlyEqual,
  parseCanonicalJson,
  parsePoint,
  parseRect,
  parseSize,
  sha256Value,
  stableId,
  validateBundlePath,
  validateRectWithin,
  validateSourcePath
} from "./sprite-verifier-values";

const DIRECTIONS = ["north", "east", "south", "west", "fixed"] as const;
const PLAYBACK = ["hold", "loop", "once", "ping-pong"] as const;
const FAMILIES = ["building", "transport", "item", "deposit", "tile", "ui-icon", "vfx"] as const;
const KINDS = ["world-sprite", "tile", "ui-icon", "vfx"] as const;

export function parseSpriteCandidateManifest(bytes: Buffer): SpriteSetManifest {
  const value = parseCanonicalJson(bytes, "sprite-set-manifest.json");
  const root = recordValue(value, "sprite-set-manifest.json");
  exactKeys(root, [
    "schemaVersion", "status", "sourceSetId", "atlasSetId", "licenseRef",
    "rendering", "atlases", "assetSets", "frames", "promotion"
  ], "sprite-set-manifest.json");
  literalValue(root.schemaVersion, 1, "sprite manifest schemaVersion");
  literalValue(root.status, "candidate", "sprite manifest status");
  stableId(root.sourceSetId, "sprite manifest sourceSetId", "source.sprite.");
  stableId(root.atlasSetId, "sprite manifest atlasSetId", "atlas.sprite.");
  stableId(root.licenseRef, "sprite manifest licenseRef", "license.");
  parseRendering(root.rendering);
  nonEmptyArrayValue(root.atlases, "sprite manifest atlases")
    .forEach((entry, index) => parseAtlas(entry, `sprite manifest atlases[${index}]`));
  nonEmptyArrayValue(root.assetSets, "sprite manifest assetSets")
    .forEach((entry, index) => parseAssetSet(entry, `sprite manifest assetSets[${index}]`));
  nonEmptyArrayValue(root.frames, "sprite manifest frames")
    .forEach((entry, index) => parseFrame(entry, `sprite manifest frames[${index}]`));
  parsePromotion(root.promotion, "sprite manifest promotion");
  return value as SpriteSetManifest;
}

export function parseCandidatePromotion(value: unknown, context: string): void {
  parsePromotion(value, context);
}

function parseRendering(value: unknown): void {
  const context = "sprite manifest rendering";
  const rendering = recordValue(value, context);
  exactKeys(rendering, ["colorSpace", "alphaMode", "outputDensities", "rotation", "mipmaps"], context);
  literalValue(rendering.colorSpace, "sRGB", `${context}.colorSpace`);
  literalValue(rendering.alphaMode, "straight", `${context}.alphaMode`);
  const densities = arrayValue(rendering.outputDensities, `${context}.outputDensities`);
  if (densities.length !== 2 || densities[0] !== 1 || densities[1] !== 2) {
    throw new Error("sprite manifest output densities must equal [1,2]");
  }
  literalValue(rendering.rotation, false, `${context}.rotation`);
  literalValue(rendering.mipmaps, false, `${context}.mipmaps`);
}

function parseAtlas(value: unknown, context: string): void {
  const atlas = recordValue(value, context);
  exactKeys(atlas, ["atlasGroup", "density", "file", "sha256", "size", "padding", "extrusion"], context);
  kebabValue(atlas.atlasGroup, `${context}.atlasGroup`);
  enumNumber(atlas.density, [1, 2] as const, `${context}.density`);
  const filename = validateBundlePath(stringValue(atlas.file, `${context}.file`));
  if (!filename.endsWith(".png")) throw new Error(`${context}.file must be a PNG`);
  sha256Value(atlas.sha256, `${context}.sha256`);
  parseSize(atlas.size, `${context}.size`);
  integerValue(atlas.padding, `${context}.padding`, 1);
  integerValue(atlas.extrusion, `${context}.extrusion`, 1);
}

function parseAssetSet(value: unknown, context: string): void {
  const asset = recordValue(value, context);
  exactKeys(asset, [
    "assetSetId", "family", "kind", "atlasGroup", "logicalSize", "footprint",
    "anchor", "pivot", "trim", "edgeMode", "coverage"
  ], context);
  stableId(asset.assetSetId, `${context}.assetSetId`, "asset.");
  enumValue(asset.family, FAMILIES, `${context}.family`);
  const kind = enumValue(asset.kind, KINDS, `${context}.kind`);
  kebabValue(asset.atlasGroup, `${context}.atlasGroup`);
  const logical = parseSize(asset.logicalSize, `${context}.logicalSize`);
  parseSize(asset.footprint, `${context}.footprint`);
  const anchor = parsePoint(asset.anchor, `${context}.anchor`);
  if (anchor.x < 0 || anchor.x > 1 || anchor.y < 0 || anchor.y > 1) {
    throw new Error(`${context}.anchor must be normalized`);
  }
  const pivot = parsePoint(asset.pivot, `${context}.pivot`);
  if (!nearlyEqual(pivot.x, anchor.x * logical.width) || !nearlyEqual(pivot.y, anchor.y * logical.height)) {
    throw new Error(`${context}.pivot must equal anchor x logicalSize`);
  }
  const trim = booleanValue(asset.trim, `${context}.trim`);
  const edgeMode = enumValue(asset.edgeMode, ["clamp", "wrap"] as const, `${context}.edgeMode`);
  if ((edgeMode === "wrap" && (trim || kind !== "tile")) || (kind === "tile" && edgeMode !== "wrap")) {
    throw new Error(`${context} has an invalid tile/edgeMode/trim combination`);
  }
  nonEmptyArrayValue(asset.coverage, `${context}.coverage`)
    .forEach((entry, index) => parseCoverage(entry, `${context}.coverage[${index}]`));
}

function parseCoverage(value: unknown, context: string): void {
  const coverage = recordValue(value, context);
  exactKeys(coverage, ["state", "directions", "frameCount", "playback", "reducedMotionFrame"], context);
  kebabValue(coverage.state, `${context}.state`);
  const directions = nonEmptyArrayValue(coverage.directions, `${context}.directions`)
    .map((direction, index) => enumValue(direction, DIRECTIONS, `${context}.directions[${index}]`));
  uniqueValues(directions, `${context}.directions`);
  if (directions.includes("fixed") && directions.length !== 1) {
    throw new Error(`${context}.directions cannot mix fixed and cardinal directions`);
  }
  const frameCount = integerValue(coverage.frameCount, `${context}.frameCount`, 1);
  const playback = enumValue(coverage.playback, PLAYBACK, `${context}.playback`);
  if (playback === "hold" && frameCount !== 1) throw new Error(`${context} hold coverage must have one frame`);
  const reduced = integerValue(coverage.reducedMotionFrame, `${context}.reducedMotionFrame`, 0);
  if (reduced >= frameCount) throw new Error(`${context}.reducedMotionFrame is outside frameCount`);
}

function parseFrame(value: unknown, context: string): void {
  const frame = recordValue(value, context);
  exactKeys(frame, [
    "frameId", "assetSetId", "state", "direction", "index", "durationMs",
    "events", "source", "variants"
  ], context);
  frameIdValue(frame.frameId, `${context}.frameId`);
  stableId(frame.assetSetId, `${context}.assetSetId`, "asset.");
  kebabValue(frame.state, `${context}.state`);
  enumValue(frame.direction, DIRECTIONS, `${context}.direction`);
  integerValue(frame.index, `${context}.index`, 0);
  const duration = integerValue(frame.durationMs, `${context}.durationMs`, 1);
  arrayValue(frame.events, `${context}.events`)
    .forEach((event, index) => parseEvent(event, duration, `${context}.events[${index}]`));
  const source = recordValue(frame.source, `${context}.source`);
  exactKeys(source, ["file", "sha256"], `${context}.source`);
  validateSourcePath(stringValue(source.file, `${context}.source.file`));
  sha256Value(source.sha256, `${context}.source.sha256`);
  const variants = arrayValue(frame.variants, `${context}.variants`);
  if (variants.length !== 2) throw new Error(`${context} must have exactly 1x and 2x variants`);
  variants.forEach((variant, index) => parseVariant(variant, `${context}.variants[${index}]`));
  if (
    recordValue(variants[0], `${context}.variants[0]`).density !== 1 ||
    recordValue(variants[1], `${context}.variants[1]`).density !== 2
  ) throw new Error(`${context} variants must be ordered [1x,2x]`);
}

function parseEvent(value: unknown, duration: number, context: string): void {
  const event = recordValue(value, context);
  exactKeys(event, ["eventId", "offsetMs"], context);
  stableId(event.eventId, `${context}.eventId`, "event.");
  const offset = integerValue(event.offsetMs, `${context}.offsetMs`, 0);
  if (offset >= duration) throw new Error(`${context}.offsetMs must be within frame duration`);
}

function parseVariant(value: unknown, context: string): void {
  const variant = recordValue(value, context);
  exactKeys(variant, [
    "density", "atlasGroup", "atlasFile", "sourceSize", "spriteSourceRect",
    "pivotWithinTrim", "packedRect"
  ], context);
  enumNumber(variant.density, [1, 2] as const, `${context}.density`);
  kebabValue(variant.atlasGroup, `${context}.atlasGroup`);
  const atlasFile = validateBundlePath(stringValue(variant.atlasFile, `${context}.atlasFile`));
  if (!atlasFile.endsWith(".png")) throw new Error(`${context}.atlasFile must be a PNG`);
  const sourceSize = parseSize(variant.sourceSize, `${context}.sourceSize`);
  const spriteSourceRect = parseRect(variant.spriteSourceRect, `${context}.spriteSourceRect`);
  validateRectWithin(spriteSourceRect, sourceSize, `${context}.spriteSourceRect`);
  parsePoint(variant.pivotWithinTrim, `${context}.pivotWithinTrim`);
  parseRect(variant.packedRect, `${context}.packedRect`);
}

function parsePromotion(value: unknown, context: string): void {
  const promotion = recordValue(value, context);
  exactKeys(promotion, ["status", "runtimeManifestChanged"], context);
  literalValue(promotion.status, "not-promoted", `${context}.status`);
  literalValue(promotion.runtimeManifestChanged, false, `${context}.runtimeManifestChanged`);
}
