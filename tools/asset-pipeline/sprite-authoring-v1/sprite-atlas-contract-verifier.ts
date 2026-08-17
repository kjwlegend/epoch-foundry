import {
  decodeSrgbStraightAlphaPng,
  type DecodedSrgbStraightAlphaPng
} from "./sprite-png-codec";
import type { PackedSpriteAtlas, PackedSpriteFrame } from "./sprite-atlas-model";
import type { SpriteQaFrameVariantMetadata } from "./sprite-contact-sheet";
import type { SpriteBundleFile } from "./sprite-bundle-file-verifier";
import { requiredBundleFile } from "./sprite-bundle-file-verifier";
import type {
  SpriteFileHashLedger,
  SpriteSetManifest,
  SpriteSetManifestAssetSet,
  SpriteSetManifestFrame,
  SpriteSetManifestFrameVariant
} from "./sprite-output-manifest-model";
import { uniqueValues } from "./sprite-manifest-value-guards";
import {
  assertSameSet,
  assertSorted,
  compareCodePoints,
  nearlyEqual,
  overlaps,
  type SpriteVerifierRect,
  validateRectWithin
} from "./sprite-verifier-values";

interface IndexedAtlas {
  readonly definition: SpriteSetManifest["atlases"][number];
  readonly decoded: DecodedSrgbStraightAlphaPng;
  readonly frames: PackedSpriteFrame[];
}

export interface VerifiedSpriteAtlasContract {
  readonly atlases: readonly PackedSpriteAtlas[];
  readonly frameVariants: readonly SpriteQaFrameVariantMetadata[];
}

export function verifySpriteAtlasContract(
  manifest: SpriteSetManifest,
  ledger: SpriteFileHashLedger,
  files: ReadonlyMap<string, SpriteBundleFile>
): VerifiedSpriteAtlasContract {
  assertSorted(manifest.atlases.map(({ atlasGroup, density }) => `${atlasGroup}\0${density}`), "sprite manifest atlases");
  assertSorted(manifest.assetSets.map(({ assetSetId }) => assetSetId), "sprite manifest asset sets");
  assertSorted(manifest.frames.map(({ frameId }) => frameId), "sprite manifest frames");
  uniqueValues(manifest.assetSets.map(({ assetSetId }) => assetSetId), "sprite manifest assetSetIds");
  uniqueValues(manifest.frames.map(({ frameId }) => frameId), "sprite manifest frameIds");

  const indexedAtlases = indexAtlases(manifest, ledger, files);
  const atlasByKey = new Map(indexedAtlases.map((atlas) => [atlasKey(atlas.definition.atlasGroup, atlas.definition.density), atlas]));
  const assets = new Map(manifest.assetSets.map((asset) => [asset.assetSetId, asset]));
  const expectedCells = expectedFrameCells(manifest.assetSets);
  const actualCells = new Set<string>();
  const usedAtlases = new Set<string>();
  const frameVariants: SpriteQaFrameVariantMetadata[] = [];

  for (const frame of manifest.frames) {
    const asset = assets.get(frame.assetSetId);
    if (!asset) throw new Error(`Frame references unknown asset set: ${frame.frameId}`);
    const expectedId = `${frame.assetSetId}.${frame.state}.${frame.direction}.${String(frame.index).padStart(4, "0")}`;
    if (frame.frameId !== expectedId) throw new Error(`Frame ID does not match metadata: ${frame.frameId}`);
    const cell = frameCell(frame);
    if (actualCells.has(cell)) throw new Error(`Duplicate frame matrix cell: ${cell}`);
    actualCells.add(cell);
    uniqueValues(frame.events.map(({ eventId }) => eventId), `event IDs for ${frame.frameId}`);
    for (const variant of frame.variants) {
      const atlas = verifyVariant(frame, asset, variant, atlasByKey);
      usedAtlases.add(atlasKey(variant.atlasGroup, variant.density));
      const packed = inferPackedFrame(frame.frameId, variant, atlas.definition.extrusion);
      atlas.frames.push(packed);
      frameVariants.push({
        frameId: frame.frameId,
        density: variant.density,
        sourceSize: variant.sourceSize,
        spriteSourceRect: variant.spriteSourceRect,
        pivotWithinTrim: variant.pivotWithinTrim
      });
    }
    verifyDensityParity(frame);
  }
  assertSameSet(actualCells, expectedCells, "sprite manifest frame coverage");
  assertSameSet(usedAtlases, new Set(atlasByKey.keys()), "sprite manifest atlas coverage");

  const atlases = indexedAtlases.map((indexed): PackedSpriteAtlas => {
    const frames = [...indexed.frames].sort((left, right) => compareCodePoints(left.frameId, right.frameId));
    verifyPackedAtlasGeometry(indexed, frames, assets, manifest.frames);
    return {
      atlasGroup: indexed.definition.atlasGroup,
      density: indexed.definition.density,
      width: indexed.decoded.width,
      height: indexed.decoded.height,
      padding: indexed.definition.padding,
      extrusion: indexed.definition.extrusion,
      rgba: indexed.decoded.rgba,
      frames
    };
  });
  return { atlases, frameVariants };
}

function indexAtlases(
  manifest: SpriteSetManifest,
  ledger: SpriteFileHashLedger,
  files: ReadonlyMap<string, SpriteBundleFile>
): IndexedAtlas[] {
  uniqueValues(manifest.atlases.map(({ atlasGroup, density }) => atlasKey(atlasGroup, density)), "atlas group/density pairs");
  uniqueValues(manifest.atlases.map(({ file }) => file), "atlas files");
  const ledgerByPath = new Map(ledger.files.map((entry) => [entry.path, entry]));
  return manifest.atlases.map((definition) => {
    const ledgerEntry = ledgerByPath.get(definition.file);
    if (!ledgerEntry) throw new Error(`Atlas is absent from hash ledger: ${definition.file}`);
    if (ledgerEntry.sha256 !== definition.sha256) throw new Error(`Atlas manifest SHA-256 mismatch: ${definition.file}`);
    const decoded = decodeSrgbStraightAlphaPng(requiredBundleFile(files, definition.file).bytes);
    if (decoded.width !== definition.size.width || decoded.height !== definition.size.height) {
      throw new Error(`Atlas PNG size mismatch: ${definition.file}`);
    }
    if (decoded.width > 2048 || decoded.height > 2048) throw new Error(`Atlas exceeds 2048px: ${definition.file}`);
    if (definition.padding !== 4 * definition.density || definition.extrusion !== 4 * definition.density) {
      throw new Error(`Atlas padding/extrusion mismatch: ${definition.file}`);
    }
    return { definition, decoded, frames: [] };
  });
}

function verifyVariant(
  frame: SpriteSetManifestFrame,
  asset: SpriteSetManifestAssetSet,
  variant: SpriteSetManifestFrameVariant,
  atlases: ReadonlyMap<string, IndexedAtlas>
): IndexedAtlas {
  const context = `${frame.frameId}@${variant.density}x`;
  if (variant.atlasGroup !== asset.atlasGroup) throw new Error(`Variant atlas group mismatch: ${context}`);
  const atlas = atlases.get(atlasKey(variant.atlasGroup, variant.density));
  if (!atlas || variant.atlasFile !== atlas.definition.file) throw new Error(`Variant atlas reference mismatch: ${context}`);
  if (
    variant.sourceSize.width !== asset.logicalSize.width * variant.density ||
    variant.sourceSize.height !== asset.logicalSize.height * variant.density
  ) throw new Error(`Variant source size mismatch: ${context}`);
  if (
    variant.packedRect.width !== variant.spriteSourceRect.width ||
    variant.packedRect.height !== variant.spriteSourceRect.height
  ) throw new Error(`Variant packed/trim size mismatch: ${context}`);
  validateRectWithin(variant.packedRect, atlas.definition.size, `packed rect ${context}`);
  if (!asset.trim && !sameRect(variant.spriteSourceRect, { x: 0, y: 0, ...variant.sourceSize })) {
    throw new Error(`Untrimmed frame ${context} must cover full sourceSize`);
  }
  const expectedPivot = {
    x: asset.pivot.x * variant.density - variant.spriteSourceRect.x,
    y: asset.pivot.y * variant.density - variant.spriteSourceRect.y
  };
  if (
    !nearlyEqual(variant.pivotWithinTrim.x, expectedPivot.x) ||
    !nearlyEqual(variant.pivotWithinTrim.y, expectedPivot.y)
  ) throw new Error(`pivotWithinTrim does not match asset pivot and trim rect: ${context}`);
  return atlas;
}

function inferPackedFrame(
  frameId: string,
  variant: SpriteSetManifestFrameVariant,
  extrusion: number
): PackedSpriteFrame {
  return {
    frameId,
    x: variant.packedRect.x,
    y: variant.packedRect.y,
    width: variant.packedRect.width,
    height: variant.packedRect.height,
    outerX: variant.packedRect.x - extrusion,
    outerY: variant.packedRect.y - extrusion,
    outerWidth: variant.packedRect.width + extrusion * 2,
    outerHeight: variant.packedRect.height + extrusion * 2
  };
}

function verifyPackedAtlasGeometry(
  atlas: IndexedAtlas,
  frames: readonly PackedSpriteFrame[],
  assets: ReadonlyMap<string, SpriteSetManifestAssetSet>,
  definitions: readonly SpriteSetManifestFrame[]
): void {
  for (const frame of frames) {
    const outer = packedOuterRect(frame);
    validateRectWithin(outer, atlas.definition.size, `outer rect ${frame.frameId}@${atlas.definition.density}x`);
    if (
      outer.x < atlas.definition.padding || outer.y < atlas.definition.padding ||
      outer.x + outer.width + atlas.definition.padding > atlas.decoded.width ||
      outer.y + outer.height + atlas.definition.padding > atlas.decoded.height
    ) throw new Error(`Packed outer rect violates atlas boundary padding: ${frame.frameId}@${atlas.definition.density}x`);
  }
  for (let leftIndex = 0; leftIndex < frames.length; leftIndex += 1) {
    for (let rightIndex = leftIndex + 1; rightIndex < frames.length; rightIndex += 1) {
      const left = required(frames[leftIndex], "left packed frame");
      const right = required(frames[rightIndex], "right packed frame");
      const a = packedOuterRect(left);
      const b = packedOuterRect(right);
      if (overlaps(a, b)) throw new Error(`Packed outer rectangles overlap: ${left.frameId}/${right.frameId}`);
      if (!separatedByPadding(a, b, atlas.definition.padding)) {
        throw new Error(`Packed outer rectangles violate atlas padding: ${left.frameId}/${right.frameId}`);
      }
    }
  }
  for (const frame of frames) {
    const definition = required(definitions.find(({ frameId }) => frameId === frame.frameId), frame.frameId);
    const asset = required(assets.get(definition.assetSetId), definition.assetSetId);
    verifyExtrusionPixels(atlas, frame, asset.edgeMode);
  }
}

function verifyExtrusionPixels(
  atlas: IndexedAtlas,
  frame: PackedSpriteFrame,
  edgeMode: "clamp" | "wrap"
): void {
  const extrusion = atlas.definition.extrusion;
  for (let relativeY = -extrusion; relativeY < frame.height + extrusion; relativeY += 1) {
    for (let relativeX = -extrusion; relativeX < frame.width + extrusion; relativeX += 1) {
      if (relativeX >= 0 && relativeX < frame.width && relativeY >= 0 && relativeY < frame.height) continue;
      const sourceX = edgeCoordinate(relativeX, frame.width, edgeMode);
      const sourceY = edgeCoordinate(relativeY, frame.height, edgeMode);
      const sourceOffset = ((frame.y + sourceY) * atlas.decoded.width + frame.x + sourceX) * 4;
      const targetOffset = ((frame.y + relativeY) * atlas.decoded.width + frame.x + relativeX) * 4;
      for (let channel = 0; channel < 4; channel += 1) {
        if (atlas.decoded.rgba[targetOffset + channel] !== atlas.decoded.rgba[sourceOffset + channel]) {
          throw new Error(`Packed ${edgeMode} extrusion pixel mismatch: ${frame.frameId}@${atlas.definition.density}x`);
        }
      }
    }
  }
}

function verifyDensityParity(frame: SpriteSetManifestFrame): void {
  const one = required(frame.variants.find(({ density }) => density === 1), `${frame.frameId}@1x`);
  const two = required(frame.variants.find(({ density }) => density === 2), `${frame.frameId}@2x`);
  if (
    two.sourceSize.width !== one.sourceSize.width * 2 ||
    two.sourceSize.height !== one.sourceSize.height * 2
  ) throw new Error(`Sprite density source-size parity is not exact: ${frame.frameId}`);
}

function expectedFrameCells(assetSets: readonly SpriteSetManifestAssetSet[]): Set<string> {
  const result = new Set<string>();
  for (const asset of assetSets) {
    uniqueValues(asset.coverage.map(({ state }) => state), `coverage states for ${asset.assetSetId}`);
    for (const coverage of asset.coverage) {
      for (const direction of coverage.directions) {
        for (let index = 0; index < coverage.frameCount; index += 1) {
          result.add(`${asset.assetSetId}|${coverage.state}|${direction}|${index}`);
        }
      }
    }
  }
  return result;
}

function separatedByPadding(a: SpriteVerifierRect, b: SpriteVerifierRect, padding: number): boolean {
  return a.x + a.width + padding <= b.x || b.x + b.width + padding <= a.x ||
    a.y + a.height + padding <= b.y || b.y + b.height + padding <= a.y;
}

function edgeCoordinate(value: number, length: number, edgeMode: "clamp" | "wrap"): number {
  return edgeMode === "wrap"
    ? ((value % length) + length) % length
    : Math.max(0, Math.min(length - 1, value));
}

function packedOuterRect(frame: PackedSpriteFrame): SpriteVerifierRect {
  return { x: frame.outerX, y: frame.outerY, width: frame.outerWidth, height: frame.outerHeight };
}

function sameRect(left: SpriteVerifierRect, right: SpriteVerifierRect): boolean {
  return left.x === right.x && left.y === right.y && left.width === right.width && left.height === right.height;
}

function atlasKey(group: string, density: 1 | 2): string { return `${group}|${density}`; }
function frameCell(frame: SpriteSetManifestFrame): string { return `${frame.assetSetId}|${frame.state}|${frame.direction}|${frame.index}`; }
function required<T>(value: T | undefined, context: string): T {
  if (value === undefined) throw new Error(`Missing ${context}`);
  return value;
}
