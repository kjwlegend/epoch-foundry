import type {
  PackedUiShellAtlas,
  UiShellAtlasFrame,
  UiShellDensity,
  UiShellRaster
} from "./ui-shell-atlas-types";
import { compareUiShellAssetIds } from "./ui-shell-atlas-order";

export const UI_SHELL_ATLAS_MAX_SIZE = 2048;
export const UI_SHELL_ATLAS_PACKER_VERSION = 1;

export function packUiShellAtlas(
  rasters: readonly UiShellRaster[],
  density: UiShellDensity
): PackedUiShellAtlas {
  const sorted = [...rasters].sort((a, b) =>
    compareUiShellAssetIds(a.assetId, b.assetId)
  );
  if (sorted.length !== 15 || sorted.some((raster) => raster.density !== density)) {
    throw new Error(`Density ${density} atlas requires exactly 15 matching rasters`);
  }
  if (new Set(sorted.map(({ assetId }) => assetId)).size !== sorted.length) {
    throw new Error("Atlas rasters must use unique Asset IDs");
  }
  const padding = 4 * density;
  const extrusion = 4 * density;
  for (const size of [256, 512, 1024, 2048]) {
    const frames = tryShelfPack(sorted, size, padding, extrusion);
    if (!frames) continue;
    const rgba = new Uint8Array(size * size * 4);
    for (const frame of frames) {
      const raster = requiredRaster(sorted, frame.assetId);
      blitWithExtrusion(rgba, size, raster, frame, extrusion);
    }
    return { density, width: size, height: size, padding, extrusion, rgba, frames };
  }
  throw new Error(`UI shell atlas exceeds ${UI_SHELL_ATLAS_MAX_SIZE}px`);
}

function tryShelfPack(
  rasters: readonly UiShellRaster[],
  size: number,
  padding: number,
  extrusion: number
): UiShellAtlasFrame[] | undefined {
  let outerX = padding;
  let outerY = padding;
  let rowHeight = 0;
  const frames: UiShellAtlasFrame[] = [];
  for (const raster of rasters) {
    const outerWidth = raster.width + extrusion * 2;
    const outerHeight = raster.height + extrusion * 2;
    if (outerWidth + padding * 2 > size || outerHeight + padding * 2 > size) {
      return undefined;
    }
    if (outerX + outerWidth + padding > size) {
      outerX = padding;
      outerY += rowHeight + padding;
      rowHeight = 0;
    }
    if (outerY + outerHeight + padding > size) return undefined;
    frames.push({
      assetId: raster.assetId,
      x: outerX + extrusion,
      y: outerY + extrusion,
      width: raster.width,
      height: raster.height
    });
    outerX += outerWidth + padding;
    rowHeight = Math.max(rowHeight, outerHeight);
  }
  return frames;
}

function blitWithExtrusion(
  atlas: Uint8Array,
  atlasWidth: number,
  raster: UiShellRaster,
  frame: UiShellAtlasFrame,
  extrusion: number
): void {
  for (let relativeY = -extrusion; relativeY < raster.height + extrusion; relativeY += 1) {
    const sourceY = clamp(relativeY, 0, raster.height - 1);
    const targetY = frame.y + relativeY;
    for (let relativeX = -extrusion; relativeX < raster.width + extrusion; relativeX += 1) {
      const sourceX = clamp(relativeX, 0, raster.width - 1);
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

function requiredRaster(
  rasters: readonly UiShellRaster[],
  assetId: string
): UiShellRaster {
  const raster = rasters.find((candidate) => candidate.assetId === assetId);
  if (!raster) throw new Error(`Missing raster ${assetId}`);
  return raster;
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
