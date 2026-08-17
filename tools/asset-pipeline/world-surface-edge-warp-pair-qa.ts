import type { TileBImageData } from "./world-surface-tile-b-types";
import { sampleEdgeWarp } from "./world-surface-edge-warp-model";
import type { EdgeWarpFieldDefinition } from "./world-surface-edge-warp-types";

export const EDGE_WARP_QA_SHAPES = [
  "organic-blob",
  "elongated-horizontal",
  "elongated-vertical",
  "concave-neck"
] as const;

export type EdgeWarpQaShape = typeof EDGE_WARP_QA_SHAPES[number];

export interface EdgeWarpPairFrame {
  readonly shape: EdgeWarpQaShape;
  readonly size: number;
  readonly coverage: Uint8Array;
  readonly rgb: Uint8Array;
  readonly coverageFraction: number;
  readonly softEdgeFraction: number;
}

export function renderEdgeWarpPairFrame(
  shape: EdgeWarpQaShape,
  size: number,
  neutral: TileBImageData,
  foreground: TileBImageData,
  fieldA: EdgeWarpFieldDefinition,
  fieldB: EdgeWarpFieldDefinition
): EdgeWarpPairFrame {
  const neutralRgb = downsampleMaterial(neutral, size);
  const foregroundRgb = downsampleMaterial(foreground, size);
  const coverage = new Uint8Array(size * size);
  const rgb = new Uint8Array(size * size * 3);
  let covered = 0;
  let soft = 0;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const normalizedX = x / (size - 1);
      const normalizedY = y / (size - 1);
      const localX = normalizedX * 2 - 1;
      const localY = normalizedY * 2 - 1;
      const base = shapeScalar(shape, localX, localY);
      const warp = combinedWarp(fieldA, fieldB, normalizedX, normalizedY);
      const thresholdGate = Math.exp(-((base / 0.24) ** 2));
      const warpedScalar = base + warp * 0.13 * thresholdGate;
      const alpha = smoothstep(-0.025, 0.025, warpedScalar);
      const alphaByte = Math.round(alpha * 255);
      const pixelIndex = y * size + x;
      coverage[pixelIndex] = alphaByte;
      if (alphaByte >= 128) covered += 1;
      if (alphaByte > 0 && alphaByte < 255) soft += 1;
      for (let channel = 0; channel < 3; channel += 1) {
        const byteIndex = pixelIndex * 3 + channel;
        rgb[byteIndex] = Math.round(
          (neutralRgb[byteIndex] ?? 0) * (1 - alpha) +
          (foregroundRgb[byteIndex] ?? 0) * alpha
        );
      }
    }
  }
  return {
    shape,
    size,
    coverage,
    rgb,
    coverageFraction: covered / coverage.length,
    softEdgeFraction: soft / coverage.length
  };
}

export function composeRgbGrid(
  cells: readonly Uint8Array[],
  cellWidth: number,
  cellHeight: number,
  columns: number
): { readonly width: number; readonly height: number; readonly rgb: Uint8Array } {
  const rows = Math.ceil(cells.length / columns);
  const width = cellWidth * columns;
  const height = cellHeight * rows;
  const rgb = new Uint8Array(width * height * 3).fill(13);
  cells.forEach((cell, cellIndex) => {
    if (cell.length !== cellWidth * cellHeight * 3) {
      throw new Error(`RGB grid cell ${cellIndex} has an invalid byte count`);
    }
    const originX = cellIndex % columns * cellWidth;
    const originY = Math.floor(cellIndex / columns) * cellHeight;
    for (let y = 0; y < cellHeight; y += 1) {
      const sourceStart = y * cellWidth * 3;
      const destinationStart = ((originY + y) * width + originX) * 3;
      rgb.set(cell.subarray(sourceStart, sourceStart + cellWidth * 3), destinationStart);
    }
  });
  return { width, height, rgb };
}

export function composeGrayscaleGrid(
  cells: readonly Uint8Array[],
  cellWidth: number,
  cellHeight: number,
  columns: number
): { readonly width: number; readonly height: number; readonly pixels: Uint8Array } {
  const rows = Math.ceil(cells.length / columns);
  const width = cellWidth * columns;
  const height = cellHeight * rows;
  const pixels = new Uint8Array(width * height);
  cells.forEach((cell, cellIndex) => {
    if (cell.length !== cellWidth * cellHeight) {
      throw new Error(`Grayscale grid cell ${cellIndex} has an invalid byte count`);
    }
    const originX = cellIndex % columns * cellWidth;
    const originY = Math.floor(cellIndex / columns) * cellHeight;
    for (let y = 0; y < cellHeight; y += 1) {
      const sourceStart = y * cellWidth;
      const destinationStart = (originY + y) * width + originX;
      pixels.set(cell.subarray(sourceStart, sourceStart + cellWidth), destinationStart);
    }
  });
  return { width, height, pixels };
}

export function rgbaToRgb(image: TileBImageData): Uint8Array {
  const rgb = new Uint8Array(image.width * image.height * 3);
  for (let pixel = 0; pixel < image.width * image.height; pixel += 1) {
    rgb[pixel * 3] = image.rgba[pixel * 4] ?? 0;
    rgb[pixel * 3 + 1] = image.rgba[pixel * 4 + 1] ?? 0;
    rgb[pixel * 3 + 2] = image.rgba[pixel * 4 + 2] ?? 0;
  }
  return rgb;
}

function combinedWarp(
  fieldA: EdgeWarpFieldDefinition,
  fieldB: EdgeWarpFieldDefinition,
  u: number,
  v: number
): number {
  const a = signedField(sampleEdgeWarp(fieldA, u * 1.13 + 0.17, v * 1.13 - 0.09), fieldA);
  const b = signedField(sampleEdgeWarp(fieldB, u * 0.79 - 0.23, v * 0.79 + 0.31), fieldB);
  return a * 0.63 + b * 0.37;
}

function signedField(
  value: number,
  definition: EdgeWarpFieldDefinition
): number {
  return Math.max(-1, Math.min(1, (value - 0.5) / definition.outputHalfRange));
}

function shapeScalar(shape: EdgeWarpQaShape, x: number, y: number): number {
  if (shape === "organic-blob") {
    const angle = Math.atan2(y, x);
    const radius = Math.hypot(x / 0.75, y / 0.67);
    const contour = 1 + 0.1 * Math.sin(angle * 3 + 0.42) +
      0.055 * Math.sin(angle * 5 - 1.1);
    return contour - radius;
  }
  if (shape === "elongated-horizontal") {
    const centerLine = 0.07 * Math.sin(x * 3.8 + 0.3);
    const halfHeight = 0.25 * (1 + 0.18 * Math.sin(x * 5.2 - 0.8));
    return 1 - Math.hypot(x / 0.88, (y - centerLine) / halfHeight);
  }
  if (shape === "elongated-vertical") {
    const centerLine = -0.065 * Math.sin(y * 4.3 - 0.5);
    const halfWidth = 0.24 * (1 + 0.16 * Math.sin(y * 5.7 + 0.6));
    return 1 - Math.hypot((x - centerLine) / halfWidth, y / 0.87);
  }
  const left = 1 - Math.hypot((x + 0.39) / 0.53, (y + 0.04) / 0.47);
  const right = 1 - Math.hypot((x - 0.4) / 0.51, (y - 0.03) / 0.45);
  const bridge = 0.62 - Math.hypot(x / 0.59, y / 0.2);
  return smoothMaximum([left, right, bridge], 8);
}

function smoothMaximum(values: readonly number[], sharpness: number): number {
  const maximum = Math.max(...values);
  const sum = values.reduce(
    (total, value) => total + Math.exp((value - maximum) * sharpness),
    0
  );
  return maximum + Math.log(sum) / sharpness;
}

function downsampleMaterial(
  image: TileBImageData,
  size: number
): Uint8Array {
  if (image.width % size !== 0 || image.height % size !== 0) {
    throw new Error(`Material ${image.width}x${image.height} cannot downsample to ${size}`);
  }
  const scaleX = image.width / size;
  const scaleY = image.height / size;
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      for (let channel = 0; channel < 3; channel += 1) {
        let sum = 0;
        for (let oy = 0; oy < scaleY; oy += 1) {
          for (let ox = 0; ox < scaleX; ox += 1) {
            const source = ((y * scaleY + oy) * image.width + x * scaleX + ox) * 4;
            sum += image.rgba[source + channel] ?? 0;
          }
        }
        rgb[(y * size + x) * 3 + channel] = Math.round(sum / (scaleX * scaleY));
      }
    }
  }
  return rgb;
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
