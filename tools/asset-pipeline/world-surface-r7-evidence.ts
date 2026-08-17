import {
  WORLD_SURFACE_R7,
  caseIdAtCell,
  clampByte,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { grayscaleR7Image, type R7Window } from "./world-surface-r7-mosaic";

const CASE_COLORS = [
  [45, 52, 56], [77, 91, 64], [103, 73, 61], [62, 90, 98],
  [113, 99, 61], [76, 66, 92], [92, 112, 83], [126, 78, 76],
  [56, 109, 91], [112, 89, 107], [116, 117, 75], [68, 79, 116],
  [126, 101, 83], [83, 116, 119], [104, 82, 69], [128, 128, 128]
] as const;

export function renderR7CaseFrequencySheet(
  windows: readonly R7Window[]
): R7RgbImage {
  const panelSize = 256;
  const columns = 3;
  const rows = Math.ceil(windows.length / columns);
  const rgb = new Uint8Array(panelSize * columns * panelSize * rows * 3).fill(12);
  for (let panel = 0; panel < windows.length; panel += 1) {
    const window = windows[panel];
    if (!window || window.widthCells !== 64 || window.heightCells !== 64) {
      throw new Error("Case-frequency evidence requires 64 x 64 cell windows");
    }
    const panelX = (panel % columns) * panelSize;
    const panelY = Math.floor(panel / columns) * panelSize;
    for (let cellY = 0; cellY < 64; cellY += 1) {
      for (let cellX = 0; cellX < 64; cellX += 1) {
        const caseId = caseIdAtCell(
          window.seed,
          window.originCellX + cellX,
          window.originCellY + cellY
        );
        const color = CASE_COLORS[caseId] ?? CASE_COLORS[0];
        fillRect(
          rgb,
          panelSize * columns,
          panelX + cellX * 4,
          panelY + cellY * 4,
          4,
          4,
          color
        );
      }
    }
  }
  return { width: panelSize * columns, height: panelSize * rows, rgb };
}

export function renderR7EdgeDiagnostic(source: R7RgbImage): R7RgbImage {
  const rgb = new Uint8Array(source.rgb.length);
  for (let y = 0; y < source.height; y += 1) {
    for (let x = 0; x < source.width; x += 1) {
      const center = luminance(source, x, y);
      const right = luminance(source, Math.min(source.width - 1, x + 1), y);
      const down = luminance(source, x, Math.min(source.height - 1, y + 1));
      const magnitude = clampByte(Math.hypot(right - center, down - center) * 14);
      const offset = (y * source.width + x) * 3;
      rgb[offset] = magnitude;
      rgb[offset + 1] = magnitude;
      rgb[offset + 2] = magnitude;
    }
  }
  return { width: source.width, height: source.height, rgb };
}

export function renderR7IdentityContact(
  bed: R7RgbImage,
  microtile: R7RgbImage,
  composite: R7RgbImage
): R7RgbImage {
  const panel = 448;
  const result = { width: panel * 2, height: panel * 2, rgb: new Uint8Array(panel * panel * 4 * 3) };
  blit(cropOrRepeat(bed, panel, panel), result.rgb, result.width, 0, 0);
  blit(cropOrRepeat(microtile, panel, panel), result.rgb, result.width, panel, 0);
  const compositeCrop = cropR7Image(composite, 0, 0, panel, panel);
  blit(compositeCrop, result.rgb, result.width, 0, panel);
  blit(grayscaleR7Image(compositeCrop), result.rgb, result.width, panel, panel);
  return result;
}

export function compareAndRenderR7Overlap(
  first: R7RgbImage,
  second: R7RgbImage,
  firstWindow: R7Window,
  secondWindow: R7Window
): { readonly mismatchPixels: number; readonly evidence: R7RgbImage } {
  const cell = WORLD_SURFACE_R7.logicalCellSize;
  const left = Math.max(firstWindow.originCellX, secondWindow.originCellX);
  const top = Math.max(firstWindow.originCellY, secondWindow.originCellY);
  const right = Math.min(
    firstWindow.originCellX + firstWindow.widthCells,
    secondWindow.originCellX + secondWindow.widthCells
  );
  const bottom = Math.min(
    firstWindow.originCellY + firstWindow.heightCells,
    secondWindow.originCellY + secondWindow.heightCells
  );
  if (right <= left || bottom <= top) throw new Error("R7 windows do not overlap");
  const width = (right - left) * cell;
  const height = (bottom - top) * cell;
  const firstCrop = cropR7Image(
    first,
    (left - firstWindow.originCellX) * cell,
    (top - firstWindow.originCellY) * cell,
    width,
    height
  );
  const secondCrop = cropR7Image(
    second,
    (left - secondWindow.originCellX) * cell,
    (top - secondWindow.originCellY) * cell,
    width,
    height
  );
  const difference = new Uint8Array(width * height * 3);
  let mismatchPixels = 0;
  for (let offset = 0; offset < difference.length; offset += 3) {
    const dr = Math.abs((firstCrop.rgb[offset] ?? 0) - (secondCrop.rgb[offset] ?? 0));
    const dg = Math.abs((firstCrop.rgb[offset + 1] ?? 0) - (secondCrop.rgb[offset + 1] ?? 0));
    const db = Math.abs((firstCrop.rgb[offset + 2] ?? 0) - (secondCrop.rgb[offset + 2] ?? 0));
    if (dr !== 0 || dg !== 0 || db !== 0) mismatchPixels += 1;
    difference[offset] = clampByte(dr * 8);
    difference[offset + 1] = clampByte(dg * 8);
    difference[offset + 2] = clampByte(db * 8);
  }
  const evidence = {
    width: width * 3,
    height,
    rgb: new Uint8Array(width * height * 9).fill(10)
  };
  blit(firstCrop, evidence.rgb, evidence.width, 0, 0);
  blit(secondCrop, evidence.rgb, evidence.width, width, 0);
  blit({ width, height, rgb: difference }, evidence.rgb, evidence.width, width * 2, 0);
  return { mismatchPixels, evidence };
}

export function cropR7Image(
  source: R7RgbImage,
  x: number,
  y: number,
  width: number,
  height: number
): R7RgbImage {
  if (x < 0 || y < 0 || x + width > source.width || y + height > source.height) {
    throw new Error("R7 crop is out of bounds");
  }
  const rgb = new Uint8Array(width * height * 3);
  for (let row = 0; row < height; row += 1) {
    const sourceStart = ((y + row) * source.width + x) * 3;
    rgb.set(source.rgb.subarray(sourceStart, sourceStart + width * 3), row * width * 3);
  }
  return { width, height, rgb };
}

function cropOrRepeat(source: R7RgbImage, width: number, height: number): R7RgbImage {
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const sourceOffset = ((y % source.height) * source.width + (x % source.width)) * 3;
      const targetOffset = (y * width + x) * 3;
      rgb.set(source.rgb.subarray(sourceOffset, sourceOffset + 3), targetOffset);
    }
  }
  return { width, height, rgb };
}

function luminance(image: R7RgbImage, x: number, y: number): number {
  const offset = (y * image.width + x) * 3;
  return (
    (image.rgb[offset] ?? 0) * 0.2126 +
    (image.rgb[offset + 1] ?? 0) * 0.7152 +
    (image.rgb[offset + 2] ?? 0) * 0.0722
  );
}

function fillRect(
  rgb: Uint8Array,
  width: number,
  x: number,
  y: number,
  rectWidth: number,
  rectHeight: number,
  color: readonly [number, number, number]
): void {
  for (let py = y; py < y + rectHeight; py += 1) {
    for (let px = x; px < x + rectWidth; px += 1) {
      const offset = (py * width + px) * 3;
      rgb[offset] = color[0];
      rgb[offset + 1] = color[1];
      rgb[offset + 2] = color[2];
    }
  }
}

function blit(source: R7RgbImage, target: Uint8Array, targetWidth: number, x: number, y: number): void {
  for (let row = 0; row < source.height; row += 1) {
    const sourceStart = row * source.width * 3;
    const targetStart = ((y + row) * targetWidth + x) * 3;
    target.set(source.rgb.subarray(sourceStart, sourceStart + source.width * 3), targetStart);
  }
}
