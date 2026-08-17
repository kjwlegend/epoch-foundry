import type { SpriteDensity, SpriteEdgeMode } from "./sprite-authoring-model";
import type {
  PackedSpriteAtlas,
  PackedSpriteFrame,
  SpriteRaster
} from "./sprite-atlas-model";
import { compareCodePoint } from "./sprite-manifest-value-guards";

export const SPRITE_ATLAS_MAX_EDGE = 2048;
export const SPRITE_ATLAS_PACKER_VERSION = 1;

const ATLAS_EDGES = [256, 512, 1024, 2048] as const;

export function packSpriteAtlas(
  rasters: readonly SpriteRaster[],
  density: SpriteDensity
): PackedSpriteAtlas {
  const sorted = validateRasters(rasters, density);
  const atlasGroup = sorted[0]?.atlasGroup;
  if (!atlasGroup) throw new Error("Sprite atlas requires at least one raster");
  const padding = 4 * density;
  const extrusion = 4 * density;
  for (const edge of ATLAS_EDGES) {
    const frames = tryShelfPack(sorted, edge, padding, extrusion);
    if (!frames) continue;
    const rgba = new Uint8Array(edge * edge * 4);
    for (const frame of frames) {
      const raster = requiredRaster(sorted, frame.frameId);
      blitWithExtrusion(rgba, edge, raster, frame, extrusion);
    }
    return {
      atlasGroup,
      density,
      width: edge,
      height: edge,
      padding,
      extrusion,
      rgba,
      frames
    };
  }
  throw new Error(`Sprite atlas group ${atlasGroup} exceeds ${SPRITE_ATLAS_MAX_EDGE}px`);
}

function validateRasters(
  rasters: readonly SpriteRaster[],
  density: SpriteDensity
): readonly SpriteRaster[] {
  if (rasters.length === 0) throw new Error("Sprite atlas requires at least one raster");
  const sorted = [...rasters].sort((left, right) =>
    compareCodePoint(left.frameId, right.frameId)
  );
  const groups = new Set(sorted.map(({ atlasGroup }) => atlasGroup));
  if (groups.size !== 1) throw new Error("Sprite atlas accepts exactly one atlasGroup");
  const frameIds = sorted.map(({ frameId }) => frameId);
  if (new Set(frameIds).size !== frameIds.length) {
    throw new Error("Sprite atlas frame IDs must be unique");
  }
  for (const raster of sorted) {
    if (raster.density !== density) {
      throw new Error(`Raster ${raster.frameId} has the wrong density`);
    }
    if (
      !Number.isSafeInteger(raster.width) ||
      !Number.isSafeInteger(raster.height) ||
      raster.width <= 0 ||
      raster.height <= 0
    ) {
      throw new Error(`Raster ${raster.frameId} has invalid dimensions`);
    }
    if (raster.rgba.length !== raster.width * raster.height * 4) {
      throw new Error(`Raster ${raster.frameId} has an invalid RGBA length`);
    }
    assertTransparentRgbIsZero(raster);
  }
  return sorted;
}

function tryShelfPack(
  rasters: readonly SpriteRaster[],
  edge: number,
  padding: number,
  extrusion: number
): PackedSpriteFrame[] | undefined {
  let outerX = padding;
  let outerY = padding;
  let shelfHeight = 0;
  const frames: PackedSpriteFrame[] = [];
  for (const raster of rasters) {
    const outerWidth = raster.width + extrusion * 2;
    const outerHeight = raster.height + extrusion * 2;
    if (outerWidth + padding * 2 > edge || outerHeight + padding * 2 > edge) {
      return undefined;
    }
    if (outerX + outerWidth + padding > edge) {
      outerX = padding;
      outerY += shelfHeight + padding;
      shelfHeight = 0;
    }
    if (outerY + outerHeight + padding > edge) return undefined;
    frames.push({
      frameId: raster.frameId,
      x: outerX + extrusion,
      y: outerY + extrusion,
      width: raster.width,
      height: raster.height,
      outerX,
      outerY,
      outerWidth,
      outerHeight
    });
    outerX += outerWidth + padding;
    shelfHeight = Math.max(shelfHeight, outerHeight);
  }
  return frames;
}

function blitWithExtrusion(
  atlas: Uint8Array,
  atlasWidth: number,
  raster: SpriteRaster,
  frame: PackedSpriteFrame,
  extrusion: number
): void {
  for (let relativeY = -extrusion; relativeY < raster.height + extrusion; relativeY += 1) {
    const sourceY = sourceCoordinate(relativeY, raster.height, raster.edgeMode);
    const targetY = frame.y + relativeY;
    for (let relativeX = -extrusion; relativeX < raster.width + extrusion; relativeX += 1) {
      const sourceX = sourceCoordinate(relativeX, raster.width, raster.edgeMode);
      const targetX = frame.x + relativeX;
      const sourceOffset = (sourceY * raster.width + sourceX) * 4;
      const targetOffset = (targetY * atlasWidth + targetX) * 4;
      atlas[targetOffset] = raster.rgba[sourceOffset] ?? 0;
      atlas[targetOffset + 1] = raster.rgba[sourceOffset + 1] ?? 0;
      atlas[targetOffset + 2] = raster.rgba[sourceOffset + 2] ?? 0;
      atlas[targetOffset + 3] = raster.rgba[sourceOffset + 3] ?? 0;
    }
  }
}

function sourceCoordinate(
  value: number,
  length: number,
  edgeMode: SpriteEdgeMode
): number {
  if (edgeMode === "wrap") return ((value % length) + length) % length;
  return Math.max(0, Math.min(length - 1, value));
}

function requiredRaster(
  rasters: readonly SpriteRaster[],
  frameId: string
): SpriteRaster {
  const raster = rasters.find((candidate) => candidate.frameId === frameId);
  if (!raster) throw new Error(`Missing raster ${frameId}`);
  return raster;
}

function assertTransparentRgbIsZero(raster: SpriteRaster): void {
  for (let offset = 0; offset < raster.rgba.length; offset += 4) {
    if (
      raster.rgba[offset + 3] === 0 &&
      (raster.rgba[offset] !== 0 ||
        raster.rgba[offset + 1] !== 0 ||
        raster.rgba[offset + 2] !== 0)
    ) {
      throw new Error(`Raster ${raster.frameId} has RGB under transparent alpha`);
    }
  }
}

