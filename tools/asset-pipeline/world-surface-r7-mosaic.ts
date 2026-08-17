import {
  WORLD_SURFACE_R7,
  caseIdAtCell,
  clampByte,
  euclideanModulo,
  type R7RgbImage
} from "./world-surface-r7-corner-model";

export interface R7Window {
  readonly seed: number;
  readonly originCellX: number;
  readonly originCellY: number;
  readonly widthCells: number;
  readonly heightCells: number;
}

export function renderR7CompositeWindow(
  bed: R7RgbImage,
  microtiles: readonly R7RgbImage[],
  window: R7Window,
  microtileWeight: number = WORLD_SURFACE_R7.microtileWeight
): R7RgbImage {
  assertInputs(bed, microtiles, window);
  if (microtileWeight < 0.35 || microtileWeight > 0.55) {
    throw new Error("R7 microtile weight must stay within 0.35-0.55");
  }
  const cellSize = WORLD_SURFACE_R7.logicalCellSize;
  const width = window.widthCells * cellSize;
  const height = window.heightCells * cellSize;
  const rgb = new Uint8Array(width * height * 3);
  for (let cellY = 0; cellY < window.heightCells; cellY += 1) {
    for (let cellX = 0; cellX < window.widthCells; cellX += 1) {
      const worldCellX = window.originCellX + cellX;
      const worldCellY = window.originCellY + cellY;
      const caseId = caseIdAtCell(window.seed, worldCellX, worldCellY);
      const microtile = microtiles[caseId];
      if (!microtile) throw new Error(`Missing R7 microtile case ${caseId}`);
      for (let localY = 0; localY < cellSize; localY += 1) {
        for (let localX = 0; localX < cellSize; localX += 1) {
          const worldPixelX = worldCellX * cellSize + localX;
          const worldPixelY = worldCellY * cellSize + localY;
          const bedX = euclideanModulo(worldPixelX, bed.width);
          const bedY = euclideanModulo(worldPixelY, bed.height);
          const bedOffset = (bedY * bed.width + bedX) * 3;
          const microOffset = (localY * cellSize + localX) * 3;
          const targetOffset = ((cellY * cellSize + localY) * width + cellX * cellSize + localX) * 3;
          for (let channel = 0; channel < 3; channel += 1) {
            rgb[targetOffset + channel] = blendSrgb(
              bed.rgb[bedOffset + channel] ?? 0,
              microtile.rgb[microOffset + channel] ?? 0,
              microtileWeight
            );
          }
        }
      }
    }
  }
  return { width, height, rgb };
}

export function renderR7MicrotileWindow(
  microtiles: readonly R7RgbImage[],
  window: R7Window
): R7RgbImage {
  const cellSize = WORLD_SURFACE_R7.logicalCellSize;
  const width = window.widthCells * cellSize;
  const height = window.heightCells * cellSize;
  const rgb = new Uint8Array(width * height * 3);
  for (let cellY = 0; cellY < window.heightCells; cellY += 1) {
    for (let cellX = 0; cellX < window.widthCells; cellX += 1) {
      const caseId = caseIdAtCell(
        window.seed,
        window.originCellX + cellX,
        window.originCellY + cellY
      );
      const tile = microtiles[caseId];
      if (!tile) throw new Error(`Missing R7 microtile case ${caseId}`);
      blit(tile, rgb, width, cellX * cellSize, cellY * cellSize);
    }
  }
  return { width, height, rgb };
}

export function repeatR7Image(source: R7RgbImage, columns: number, rows: number): R7RgbImage {
  const width = source.width * columns;
  const height = source.height * rows;
  const rgb = new Uint8Array(width * height * 3);
  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < columns; column += 1) {
      blit(source, rgb, width, column * source.width, row * source.height);
    }
  }
  return { width, height, rgb };
}

export function grayscaleR7Image(source: R7RgbImage): R7RgbImage {
  const rgb = new Uint8Array(source.rgb.length);
  for (let offset = 0; offset < source.rgb.length; offset += 3) {
    const luminance = clampByte(
      (source.rgb[offset] ?? 0) * 0.2126 +
        (source.rgb[offset + 1] ?? 0) * 0.7152 +
        (source.rgb[offset + 2] ?? 0) * 0.0722
    );
    rgb[offset] = luminance;
    rgb[offset + 1] = luminance;
    rgb[offset + 2] = luminance;
  }
  return { width: source.width, height: source.height, rgb };
}

function assertInputs(
  bed: R7RgbImage,
  microtiles: readonly R7RgbImage[],
  window: R7Window
): void {
  if (
    bed.width !== WORLD_SURFACE_R7.bedLogicalSize ||
    bed.height !== WORLD_SURFACE_R7.bedLogicalSize
  ) {
    throw new Error("R7 logical bed must be 112 x 112");
  }
  if (microtiles.length !== WORLD_SURFACE_R7.caseCount) {
    throw new Error("R7 requires exactly sixteen microtiles");
  }
  if (
    !Number.isInteger(window.widthCells) ||
    !Number.isInteger(window.heightCells) ||
    window.widthCells <= 0 ||
    window.heightCells <= 0
  ) {
    throw new Error("R7 window dimensions must be positive cell counts");
  }
}

function blendSrgb(bed: number, microtile: number, weight: number): number {
  const linear = srgbToLinear(bed / 255) * (1 - weight) + srgbToLinear(microtile / 255) * weight;
  return clampByte(linearToSrgb(linear) * 255);
}

function srgbToLinear(value: number): number {
  return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
}

function linearToSrgb(value: number): number {
  return value <= 0.0031308 ? value * 12.92 : 1.055 * value ** (1 / 2.4) - 0.055;
}

function blit(source: R7RgbImage, target: Uint8Array, targetWidth: number, x: number, y: number): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    const targetStart = ((y + row) * targetWidth + x) * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), targetStart);
  }
}
