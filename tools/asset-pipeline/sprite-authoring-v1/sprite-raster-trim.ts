import type { SpriteAssetSetDefinition } from "./sprite-authoring-model";
import type { SpriteRaster } from "./sprite-atlas-model";

export interface TrimmedSpriteRaster extends SpriteRaster {
  readonly sourceSize: readonly [number, number];
  readonly spriteSourceRect: {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
  };
  readonly pivotWithinTrim: readonly [number, number];
}

export function trimSpriteRaster(
  raster: SpriteRaster,
  assetSet: SpriteAssetSetDefinition
): TrimmedSpriteRaster {
  const sourceWidth = assetSet.logicalSize[0] * raster.density;
  const sourceHeight = assetSet.logicalSize[1] * raster.density;
  if (raster.width !== sourceWidth || raster.height !== sourceHeight) {
    throw new Error(`Raster ${raster.frameId} does not match its logical source size`);
  }
  const bounds = assetSet.trim
    ? alphaBounds(raster)
    : { x: 0, y: 0, width: sourceWidth, height: sourceHeight };
  const rgba = cropRgba(raster, bounds);
  const pivot = [
    assetSet.pivot[0] * raster.density - bounds.x,
    assetSet.pivot[1] * raster.density - bounds.y
  ] as const;
  return {
    ...raster,
    width: bounds.width,
    height: bounds.height,
    rgba,
    sourceSize: [sourceWidth, sourceHeight],
    spriteSourceRect: bounds,
    pivotWithinTrim: pivot
  };
}

function alphaBounds(raster: SpriteRaster): {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
} {
  let minimumX = raster.width;
  let minimumY = raster.height;
  let maximumX = -1;
  let maximumY = -1;
  for (let y = 0; y < raster.height; y += 1) {
    for (let x = 0; x < raster.width; x += 1) {
      const alpha = raster.rgba[(y * raster.width + x) * 4 + 3] ?? 0;
      if (alpha === 0) continue;
      minimumX = Math.min(minimumX, x);
      minimumY = Math.min(minimumY, y);
      maximumX = Math.max(maximumX, x);
      maximumY = Math.max(maximumY, y);
    }
  }
  if (maximumX < minimumX || maximumY < minimumY) {
    throw new Error(`Raster ${raster.frameId} is fully transparent`);
  }
  return {
    x: minimumX,
    y: minimumY,
    width: maximumX - minimumX + 1,
    height: maximumY - minimumY + 1
  };
}

function cropRgba(
  raster: SpriteRaster,
  bounds: { readonly x: number; readonly y: number; readonly width: number; readonly height: number }
): Uint8Array {
  if (
    bounds.x === 0 &&
    bounds.y === 0 &&
    bounds.width === raster.width &&
    bounds.height === raster.height
  ) {
    return new Uint8Array(raster.rgba);
  }
  const rgba = new Uint8Array(bounds.width * bounds.height * 4);
  for (let y = 0; y < bounds.height; y += 1) {
    const sourceStart = ((bounds.y + y) * raster.width + bounds.x) * 4;
    rgba.set(
      raster.rgba.subarray(sourceStart, sourceStart + bounds.width * 4),
      y * bounds.width * 4
    );
  }
  return rgba;
}

