import type {
  Density,
  ExtrusionMode,
  GrayAtlasRaster,
  PackedFrame,
  PackedGrayAtlas,
  PackedRgbAtlas,
  RgbAtlasRaster
} from "./model";
import { verifyGrayBleed, verifyRgbBleed } from "./bleed";
import { sha256Bytes } from "./raster";
import { BUILD_CONSTANTS, MATERIAL_SOURCES } from "./source-config";

export function packMaterials(
  rasters: readonly RgbAtlasRaster[],
  density: Density
): PackedRgbAtlas {
  if (rasters.length !== BUILD_CONSTANTS.materialFrameCount) {
    throw new Error(`Materials atlas requires 102 frames; received ${rasters.length}`);
  }
  const padding = BUILD_CONSTANTS.paddingAt1x * density;
  const extrusion = BUILD_CONSTANTS.extrusionAt1x * density;
  const bedOuter = 112 * density + extrusion * 2;
  const microOuter = 56 * density + extrusion * 2;
  const microColumns = 12;
  const microRows = 8;
  const width = microColumns * microOuter + (microColumns - 1) * padding;
  const height = bedOuter + padding + microRows * microOuter + (microRows - 1) * padding;
  assertAtlasSize(width, height);
  const rgb = new Uint8Array(width * height * 3);
  const frames: PackedFrame[] = [];

  MATERIAL_SOURCES.forEach((material, index) => {
    const raster = requiredRgb(rasters, `${material.materialId}.bed`, density);
    frames.push(blitRgb(rgb, width, raster, index * (bedOuter + padding), 0, extrusion));
  });
  const microtiles = MATERIAL_SOURCES.flatMap((material) =>
    Array.from({ length: 16 }, (_, caseId) =>
      requiredRgb(
        rasters,
        `${material.materialId}.microtile.case-${String(caseId).padStart(2, "0")}`,
        density
      )
    )
  );
  microtiles.forEach((raster, index) => {
    const column = index % microColumns;
    const row = Math.floor(index / microColumns);
    frames.push(
      blitRgb(
        rgb,
        width,
        raster,
        column * (microOuter + padding),
        bedOuter + padding + row * (microOuter + padding),
        extrusion
      )
    );
  });
  assertOuterRects(frames, width, height);
  const bleedCheckedPixels = verifyRgbBleed(rgb, width, rasters, frames, extrusion);
  return {
    family: "materials",
    density,
    width,
    height,
    channels: 3,
    padding,
    extrusion,
    rgb,
    frames,
    bleedCheckedPixels
  };
}

export function packMasks(
  rasters: readonly GrayAtlasRaster[],
  density: Density
): PackedGrayAtlas {
  if (rasters.length !== BUILD_CONSTANTS.maskFrameCount + BUILD_CONSTANTS.warpFrameCount) {
    throw new Error(`Mask atlas requires 66 frames; received ${rasters.length}`);
  }
  const padding = BUILD_CONSTANTS.paddingAt1x * density;
  const extrusion = BUILD_CONSTANTS.extrusionAt1x * density;
  const maskOuter = 56 * density + extrusion * 2;
  const warpOuter = 224 * density + extrusion * 2;
  const maskColumns = 8;
  const maskRows = 8;
  const maskBlockWidth = maskColumns * maskOuter + (maskColumns - 1) * padding;
  const maskBlockHeight = maskRows * maskOuter + (maskRows - 1) * padding;
  const warpColumnWidth = warpOuter;
  const warpColumnHeight = warpOuter * 2 + padding;
  const width = maskBlockWidth + padding + warpColumnWidth;
  const height = Math.max(maskBlockHeight, warpColumnHeight);
  assertAtlasSize(width, height);
  const gray = new Uint8Array(width * height);
  const frames: PackedFrame[] = [];
  const masks = rasters.filter((raster) => raster.kind === "transition-mask");
  const warps = rasters.filter((raster) => raster.kind === "edge-warp");
  masks.forEach((raster, index) => {
    const column = index % maskColumns;
    const row = Math.floor(index / maskColumns);
    frames.push(
      blitGray(
        gray,
        width,
        raster,
        column * (maskOuter + padding),
        row * (maskOuter + padding),
        extrusion
      )
    );
  });
  warps.forEach((raster, index) => {
    frames.push(
      blitGray(
        gray,
        width,
        raster,
        maskBlockWidth + padding,
        index * (warpOuter + padding),
        extrusion
      )
    );
  });
  assertOuterRects(frames, width, height);
  const bleedCheckedPixels = verifyGrayBleed(gray, width, rasters, frames, extrusion);
  return {
    family: "masks",
    density,
    width,
    height,
    channels: 1,
    padding,
    extrusion,
    gray,
    frames,
    bleedCheckedPixels
  };
}

function blitRgb(
  atlas: Uint8Array,
  atlasWidth: number,
  raster: RgbAtlasRaster,
  outerX: number,
  outerY: number,
  extrusion: number
): PackedFrame {
  for (let y = -extrusion; y < raster.image.height + extrusion; y += 1) {
    for (let x = -extrusion; x < raster.image.width + extrusion; x += 1) {
      const sourceX = wrapped(x, raster.image.width);
      const sourceY = wrapped(y, raster.image.height);
      const source = (sourceY * raster.image.width + sourceX) * 3;
      const target = ((outerY + y + extrusion) * atlasWidth + outerX + x + extrusion) * 3;
      atlas.set(raster.image.rgb.subarray(source, source + 3), target);
    }
  }
  return frameRecord(raster, outerX, outerY, extrusion, sha256Bytes(raster.image.rgb));
}

function blitGray(
  atlas: Uint8Array,
  atlasWidth: number,
  raster: GrayAtlasRaster,
  outerX: number,
  outerY: number,
  extrusion: number
): PackedFrame {
  for (let y = -extrusion; y < raster.image.height + extrusion; y += 1) {
    for (let x = -extrusion; x < raster.image.width + extrusion; x += 1) {
      const sourceX = sampleCoordinate(x, raster.image.width, raster.extrusionMode);
      const sourceY = sampleCoordinate(y, raster.image.height, raster.extrusionMode);
      atlas[(outerY + y + extrusion) * atlasWidth + outerX + x + extrusion] =
        raster.image.gray[sourceY * raster.image.width + sourceX] ?? 0;
    }
  }
  return frameRecord(raster, outerX, outerY, extrusion, sha256Bytes(raster.image.gray));
}

function frameRecord(
  raster: RgbAtlasRaster | GrayAtlasRaster,
  outerX: number,
  outerY: number,
  extrusion: number,
  pixelSha256: string
): PackedFrame {
  return {
    assetId: raster.assetId,
    kind: raster.kind,
    source: raster.source,
    sourceRect: [outerX + extrusion, outerY + extrusion, raster.image.width, raster.image.height],
    outerRect: [
      outerX,
      outerY,
      raster.image.width + extrusion * 2,
      raster.image.height + extrusion * 2
    ],
    logicalSize: [raster.image.width, raster.image.height],
    anchor: raster.anchor,
    extrusionMode: raster.extrusionMode,
    pixelSha256
  };
}

function requiredRgb(
  rasters: readonly RgbAtlasRaster[],
  assetId: string,
  density: Density
): RgbAtlasRaster {
  const raster = rasters.find((candidate) => candidate.assetId === assetId);
  if (!raster || raster.density !== density) throw new Error(`Missing raster ${assetId} @${density}x`);
  return raster;
}

function sampleCoordinate(value: number, size: number, mode: ExtrusionMode): number {
  return mode === "wrap" ? wrapped(value, size) : Math.max(0, Math.min(size - 1, value));
}

function wrapped(value: number, size: number): number {
  return ((value % size) + size) % size;
}

function assertOuterRects(frames: readonly PackedFrame[], width: number, height: number): void {
  for (let index = 0; index < frames.length; index += 1) {
    const [x, y, frameWidth, frameHeight] = frames[index]?.outerRect ?? [0, 0, 0, 0];
    if (x < 0 || y < 0 || x + frameWidth > width || y + frameHeight > height) {
      throw new Error(`Frame outside atlas: ${frames[index]?.assetId}`);
    }
    for (let other = index + 1; other < frames.length; other += 1) {
      const [ox, oy, ow, oh] = frames[other]?.outerRect ?? [0, 0, 0, 0];
      if (x < ox + ow && x + frameWidth > ox && y < oy + oh && y + frameHeight > oy) {
        throw new Error(`Atlas frames overlap: ${frames[index]?.assetId} and ${frames[other]?.assetId}`);
      }
    }
  }
}

function assertAtlasSize(width: number, height: number): void {
  if (width > BUILD_CONSTANTS.maxAtlasEdge || height > BUILD_CONSTANTS.maxAtlasEdge) {
    throw new Error(`Atlas ${width}x${height} exceeds 2048px`);
  }
}
