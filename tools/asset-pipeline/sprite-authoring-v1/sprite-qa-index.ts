import type {
  SpriteAssetSetDefinition,
  SpriteCoverageDefinition,
  SpriteDensity,
  SpriteFrameDefinition
} from "./sprite-authoring-model";
import type { PackedSpriteAtlas, PackedSpriteFrame } from "./sprite-atlas-model";
import type {
  ExtractedPackedSpriteFrame,
  SpritePackedAtlasQaInput,
  SpriteQaFrameVariantMetadata,
  SpriteQaRect,
  SpriteQaSize
} from "./sprite-contact-sheet-model";
import { compareCodePoint } from "./sprite-manifest-value-guards";
import { outerRect, required, type RgbaImage } from "./sprite-qa-pixel-ops";

export interface IndexedVariant {
  readonly assetSet: SpriteAssetSetDefinition;
  readonly definition: SpriteFrameDefinition;
  readonly coverage: SpriteCoverageDefinition;
  readonly metadata: SpriteQaFrameVariantMetadata;
  readonly atlas: PackedSpriteAtlas;
  readonly packed: PackedSpriteFrame;
  readonly extracted: RgbaImage;
  readonly logicalCanvas: RgbaImage;
}

export interface QaIndex {
  readonly assetSets: readonly SpriteAssetSetDefinition[];
  readonly frames: readonly SpriteFrameDefinition[];
  readonly atlases: readonly PackedSpriteAtlas[];
  readonly variants: readonly IndexedVariant[];
  readonly variantByKey: ReadonlyMap<string, IndexedVariant>;
}

export function extractPackedAtlasFrame(
  atlas: PackedSpriteAtlas,
  frameId: string
): ExtractedPackedSpriteFrame {
  validateAtlas(atlas);
  const matches = atlas.frames.filter((frame) => frame.frameId === frameId);
  if (matches.length === 0) throw new Error(`Missing packed atlas frame ${frameId}`);
  if (matches.length !== 1) throw new Error(`Duplicate packed atlas frame ${frameId}`);
  const frame = required(matches[0], frameId);
  return { atlas, frame, width: frame.width, height: frame.height, rgba: extractCore(atlas, frame) };
}

export function validateAndIndex(input: SpritePackedAtlasQaInput): QaIndex {
  const assetSets = [...input.manifest.assetSets].sort((left, right) =>
    compareCodePoint(left.assetSetId, right.assetSetId)
  );
  unique(assetSets.map(({ assetSetId }) => assetSetId), "asset-set ID");
  const assetSetById = new Map(assetSets.map((assetSet) => [assetSet.assetSetId, assetSet]));
  const frames = [...input.manifest.frames].sort((left, right) =>
    compareCodePoint(left.frameId, right.frameId)
  );
  unique(frames.map(({ frameId }) => frameId), "manifest frame ID");

  const expectedCells = new Map<string, SpriteCoverageDefinition>();
  for (const assetSet of assetSets) {
    unique(assetSet.coverage.map(({ state }) => state), `${assetSet.assetSetId} coverage state`);
    for (const coverage of assetSet.coverage) {
      unique(coverage.directions, `${assetSet.assetSetId}/${coverage.state} direction`);
      for (const direction of coverage.directions) {
        for (let index = 0; index < coverage.frameCount; index += 1) {
          expectedCells.set(cellKey(assetSet.assetSetId, coverage.state, direction, index), coverage);
        }
      }
    }
  }
  const actualCells = new Map<string, SpriteFrameDefinition>();
  for (const frame of frames) {
    const assetSet = assetSetById.get(frame.assetSetId);
    if (!assetSet) throw new Error(`Frame ${frame.frameId} references missing asset set`);
    const key = cellKey(frame.assetSetId, frame.state, frame.direction, frame.index);
    if (!expectedCells.has(key)) throw new Error(`Frame ${frame.frameId} is outside declared coverage`);
    if (actualCells.has(key)) throw new Error(`Duplicate state/direction/frame cell ${key}`);
    actualCells.set(key, frame);
  }
  for (const key of expectedCells.keys()) {
    if (!actualCells.has(key)) throw new Error(`Missing state/direction/frame cell ${key}`);
  }

  const atlases = [...input.atlases].sort(compareAtlases);
  unique(atlases.map(({ atlasGroup, density }) => atlasKey(atlasGroup, density)), "atlas group/density");
  for (const atlas of atlases) validateAtlas(atlas);
  const atlasByKey = new Map(atlases.map((atlas) => [atlasKey(atlas.atlasGroup, atlas.density), atlas]));
  const expectedAtlasFrames = new Map<string, Set<string>>();
  for (const frame of frames) {
    const assetSet = required(assetSetById.get(frame.assetSetId), frame.assetSetId);
    for (const density of [1, 2] as const) {
      const key = atlasKey(assetSet.atlasGroup, density);
      const ids = expectedAtlasFrames.get(key) ?? new Set<string>();
      ids.add(frame.frameId);
      expectedAtlasFrames.set(key, ids);
    }
  }
  for (const [key, expected] of expectedAtlasFrames) {
    const atlas = atlasByKey.get(key);
    if (!atlas) throw new Error(`Missing packed atlas ${key}`);
    const actual = new Set(atlas.frames.map(({ frameId }) => frameId));
    if (!sameSet(actual, expected)) throw new Error(`Packed atlas frame coverage mismatch for ${key}`);
  }
  for (const key of atlasByKey.keys()) {
    if (!expectedAtlasFrames.has(key)) throw new Error(`Unexpected packed atlas ${key}`);
  }

  const metadata = [...input.frameVariants].sort(compareVariantMetadata);
  unique(metadata.map(({ frameId, density }) => variantKey(frameId, density)), "QA frame variant");
  const metadataByKey = new Map(metadata.map((value) => [variantKey(value.frameId, value.density), value]));
  const variants: IndexedVariant[] = [];
  for (const definition of frames) {
    const assetSet = required(assetSetById.get(definition.assetSetId), definition.assetSetId);
    const coverage = required(
      assetSet.coverage.find(({ state }) => state === definition.state),
      `${assetSet.assetSetId}/${definition.state}`
    );
    for (const density of [1, 2] as const) {
      const key = variantKey(definition.frameId, density);
      const variantMetadata = metadataByKey.get(key);
      if (!variantMetadata) throw new Error(`Missing QA frame variant ${key}`);
      const atlas = required(atlasByKey.get(atlasKey(assetSet.atlasGroup, density)), key);
      const packed = required(atlas.frames.find(({ frameId }) => frameId === definition.frameId), key);
      validateVariantMetadata(assetSet, variantMetadata, packed);
      const extracted = { width: packed.width, height: packed.height, rgba: extractCore(atlas, packed) };
      variants.push({
        assetSet,
        definition,
        coverage,
        metadata: variantMetadata,
        atlas,
        packed,
        extracted,
        logicalCanvas: restoreLogicalCanvas(extracted, variantMetadata)
      });
    }
  }
  if (metadata.length !== variants.length) throw new Error("Unexpected QA frame variant metadata");
  const sortedVariants = variants.sort(compareVariants);
  return {
    assetSets,
    frames,
    atlases,
    variants: sortedVariants,
    variantByKey: new Map(sortedVariants.map((variant) => [
      variantKey(variant.definition.frameId, variant.atlas.density),
      variant
    ]))
  };
}

function validateAtlas(atlas: PackedSpriteAtlas): void {
  positiveInteger(atlas.width, "atlas width");
  positiveInteger(atlas.height, "atlas height");
  if (atlas.width > 2048 || atlas.height > 2048) throw new Error("Packed atlas exceeds 2048px");
  if (atlas.density !== 1 && atlas.density !== 2) throw new Error("Packed atlas density is invalid");
  if (atlas.padding !== 4 * atlas.density || atlas.extrusion !== 4 * atlas.density) {
    throw new Error("Packed atlas padding/extrusion does not match density");
  }
  if (atlas.rgba.length !== atlas.width * atlas.height * 4) {
    throw new Error("Packed atlas RGBA byte length is invalid");
  }
  if (atlas.atlasGroup.length === 0) throw new Error("Packed atlas group is empty");
  unique(atlas.frames.map(({ frameId }) => frameId), `packed frame ID in ${atlas.atlasGroup}@${atlas.density}x`);
  for (const frame of atlas.frames) validatePackedFrame(atlas, frame);
  for (let leftIndex = 0; leftIndex < atlas.frames.length; leftIndex += 1) {
    const left = required(atlas.frames[leftIndex], "left packed frame");
    for (let rightIndex = leftIndex + 1; rightIndex < atlas.frames.length; rightIndex += 1) {
      const right = required(atlas.frames[rightIndex], "right packed frame");
      if (overlaps(outerRect(left), outerRect(right))) {
        throw new Error(`Packed atlas outer rectangles overlap: ${left.frameId}/${right.frameId}`);
      }
    }
  }
  for (let offset = 0; offset < atlas.rgba.length; offset += 4) {
    if (atlas.rgba[offset + 3] === 0 &&
      (atlas.rgba[offset] !== 0 || atlas.rgba[offset + 1] !== 0 || atlas.rgba[offset + 2] !== 0)) {
      throw new Error(`Packed atlas has RGB under transparent alpha at pixel ${offset / 4}`);
    }
  }
}

function validatePackedFrame(atlas: PackedSpriteAtlas, frame: PackedSpriteFrame): void {
  for (const [label, value] of [
    ["x", frame.x], ["y", frame.y], ["width", frame.width], ["height", frame.height],
    ["outerX", frame.outerX], ["outerY", frame.outerY],
    ["outerWidth", frame.outerWidth], ["outerHeight", frame.outerHeight]
  ] as const) {
    if (!Number.isSafeInteger(value) || value < (label.includes("Width") || label.includes("Height") || label === "width" || label === "height" ? 1 : 0)) {
      throw new Error(`Packed frame ${frame.frameId} has invalid ${label}`);
    }
  }
  if (frame.x !== frame.outerX + atlas.extrusion || frame.y !== frame.outerY + atlas.extrusion ||
    frame.outerWidth !== frame.width + atlas.extrusion * 2 ||
    frame.outerHeight !== frame.height + atlas.extrusion * 2) {
    throw new Error(`Packed frame ${frame.frameId} has inconsistent extrusion bounds`);
  }
  if (frame.x + frame.width > atlas.width || frame.y + frame.height > atlas.height ||
    frame.outerX + frame.outerWidth > atlas.width || frame.outerY + frame.outerHeight > atlas.height) {
    throw new Error(`Packed frame ${frame.frameId} is outside atlas bounds`);
  }
}

function validateVariantMetadata(assetSet: SpriteAssetSetDefinition, metadata: SpriteQaFrameVariantMetadata, packed: PackedSpriteFrame): void {
  const density = metadata.density;
  const expectedSize = { width: assetSet.logicalSize[0] * density, height: assetSet.logicalSize[1] * density };
  if (!sameSize(metadata.sourceSize, expectedSize)) {
    throw new Error(`QA frame variant ${metadata.frameId}@${density}x sourceSize mismatch`);
  }
  validateRectWithin(metadata.spriteSourceRect, metadata.sourceSize, `${metadata.frameId}@${density}x trim`);
  if (metadata.spriteSourceRect.width !== packed.width || metadata.spriteSourceRect.height !== packed.height) {
    throw new Error(`QA frame variant ${metadata.frameId}@${density}x packed/trim size mismatch`);
  }
  if (!assetSet.trim && !sameRect(metadata.spriteSourceRect, { x: 0, y: 0, ...metadata.sourceSize })) {
    throw new Error(`Untrimmed frame ${metadata.frameId}@${density}x must cover sourceSize`);
  }
  if (!Number.isFinite(metadata.pivotWithinTrim.x) || !Number.isFinite(metadata.pivotWithinTrim.y)) {
    throw new Error(`QA frame variant ${metadata.frameId}@${density}x has invalid pivot`);
  }
}

export function extractCore(atlas: PackedSpriteAtlas, frame: PackedSpriteFrame): Uint8Array {
  const rgba = new Uint8Array(frame.width * frame.height * 4);
  for (let y = 0; y < frame.height; y += 1) {
    const sourceStart = ((frame.y + y) * atlas.width + frame.x) * 4;
    rgba.set(atlas.rgba.subarray(sourceStart, sourceStart + frame.width * 4), y * frame.width * 4);
  }
  return rgba;
}

export function restoreLogicalCanvas(extracted: RgbaImage, metadata: SpriteQaFrameVariantMetadata): RgbaImage {
  const rgba = new Uint8Array(metadata.sourceSize.width * metadata.sourceSize.height * 4);
  for (let y = 0; y < extracted.height; y += 1) {
    const targetStart = ((metadata.spriteSourceRect.y + y) * metadata.sourceSize.width + metadata.spriteSourceRect.x) * 4;
    rgba.set(extracted.rgba.subarray(y * extracted.width * 4, (y + 1) * extracted.width * 4), targetStart);
  }
  return { ...metadata.sourceSize, rgba };
}

export function variantKey(frameId: string, density: SpriteDensity): string {
  return `${frameId}@${density}x`;
}

function cellKey(assetSetId: string, state: string, direction: string, index: number): string {
  return `${assetSetId}\u0000${state}\u0000${direction}\u0000${index}`;
}
function atlasKey(atlasGroup: string, density: SpriteDensity): string { return `${atlasGroup}@${density}x`; }
function compareAtlases(left: PackedSpriteAtlas, right: PackedSpriteAtlas): number {
  return compareCodePoint(left.atlasGroup, right.atlasGroup) || left.density - right.density;
}
function compareVariantMetadata(left: SpriteQaFrameVariantMetadata, right: SpriteQaFrameVariantMetadata): number {
  return compareCodePoint(left.frameId, right.frameId) || left.density - right.density;
}
function compareVariants(left: IndexedVariant, right: IndexedVariant): number {
  return compareCodePoint(left.assetSet.assetSetId, right.assetSet.assetSetId) ||
    compareCodePoint(left.definition.state, right.definition.state) ||
    compareCodePoint(left.definition.direction, right.definition.direction) ||
    left.definition.index - right.definition.index || left.atlas.density - right.atlas.density ||
    compareCodePoint(left.definition.frameId, right.definition.frameId);
}
function unique(values: readonly string[], context: string): void {
  if (new Set(values).size !== values.length) throw new Error(`Duplicate ${context}`);
}
function positiveInteger(value: number, context: string): void {
  if (!Number.isSafeInteger(value) || value <= 0) throw new Error(`${context} must be a positive integer`);
}
function validateRectWithin(rect: SpriteQaRect, size: SpriteQaSize, context: string): void {
  for (const [label, value, minimum] of [
    ["x", rect.x, 0], ["y", rect.y, 0], ["width", rect.width, 1], ["height", rect.height, 1]
  ] as const) {
    if (!Number.isSafeInteger(value) || value < minimum) throw new Error(`${context} has invalid ${label}`);
  }
  if (rect.x + rect.width > size.width || rect.y + rect.height > size.height) {
    throw new Error(`${context} is outside source bounds`);
  }
}
function overlaps(left: SpriteQaRect, right: SpriteQaRect): boolean {
  return left.x < right.x + right.width && left.x + left.width > right.x &&
    left.y < right.y + right.height && left.y + left.height > right.y;
}
function sameSet(left: ReadonlySet<string>, right: ReadonlySet<string>): boolean {
  return left.size === right.size && [...left].every((value) => right.has(value));
}
function sameSize(left: SpriteQaSize, right: SpriteQaSize): boolean {
  return left.width === right.width && left.height === right.height;
}
function sameRect(left: SpriteQaRect, right: SpriteQaRect): boolean {
  return left.x === right.x && left.y === right.y && sameSize(left, right);
}
