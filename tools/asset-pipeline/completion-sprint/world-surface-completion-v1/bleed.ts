import type {
  ExtrusionMode,
  GrayAtlasRaster,
  PackedFrame,
  RgbAtlasRaster
} from "./model";

export function verifyRgbBleed(
  atlas: Uint8Array,
  width: number,
  rasters: readonly RgbAtlasRaster[],
  frames: readonly PackedFrame[],
  extrusion: number
): number {
  let checked = 0;
  for (const frame of frames) {
    const raster = rasters.find((candidate) => candidate.assetId === frame.assetId);
    if (!raster) throw new Error(`Missing raster ${frame.assetId}`);
    checked += verifyBleed(frame, extrusion, (x, y) => {
      const sourceX = wrapped(x, raster.image.width);
      const sourceY = wrapped(y, raster.image.height);
      const source = (sourceY * raster.image.width + sourceX) * 3;
      const target = ((frame.outerRect[1] + y + extrusion) * width + frame.outerRect[0] + x + extrusion) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        if (atlas[target + channel] !== raster.image.rgb[source + channel]) return false;
      }
      return true;
    });
  }
  return checked;
}

export function verifyGrayBleed(
  atlas: Uint8Array,
  width: number,
  rasters: readonly GrayAtlasRaster[],
  frames: readonly PackedFrame[],
  extrusion: number
): number {
  let checked = 0;
  for (const frame of frames) {
    const raster = rasters.find((candidate) => candidate.assetId === frame.assetId);
    if (!raster) throw new Error(`Missing raster ${frame.assetId}`);
    checked += verifyBleed(frame, extrusion, (x, y) => {
      const sourceX = sampleCoordinate(x, raster.image.width, raster.extrusionMode);
      const sourceY = sampleCoordinate(y, raster.image.height, raster.extrusionMode);
      const source = raster.image.gray[sourceY * raster.image.width + sourceX] ?? 0;
      const target = atlas[(frame.outerRect[1] + y + extrusion) * width + frame.outerRect[0] + x + extrusion];
      return source === target;
    });
  }
  return checked;
}

function verifyBleed(
  frame: PackedFrame,
  extrusion: number,
  compare: (x: number, y: number) => boolean
): number {
  let checked = 0;
  for (let y = -extrusion; y < frame.logicalSize[1] + extrusion; y += 1) {
    for (let x = -extrusion; x < frame.logicalSize[0] + extrusion; x += 1) {
      if (x >= 0 && y >= 0 && x < frame.logicalSize[0] && y < frame.logicalSize[1]) continue;
      checked += 1;
      if (!compare(x, y)) throw new Error(`Extrusion mismatch for ${frame.assetId} at ${x},${y}`);
    }
  }
  return checked;
}

function sampleCoordinate(value: number, size: number, mode: ExtrusionMode): number {
  return mode === "wrap" ? wrapped(value, size) : Math.max(0, Math.min(size - 1, value));
}

function wrapped(value: number, size: number): number {
  return ((value % size) + size) % size;
}
