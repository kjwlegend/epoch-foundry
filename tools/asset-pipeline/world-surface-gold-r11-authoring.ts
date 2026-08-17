import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { blitNeutralR7 } from "./world-surface-neutral-r7-images";
import {
  applyGoldR11SharedBoundary
} from "./world-surface-gold-r11-boundary";
import { GOLD_R11 } from "./world-surface-gold-r11-config";
import {
  createGoldR11DrawingProfile,
  drawGoldR11InteriorGravel,
  drawGoldR11WrappedBedGravel
} from "./world-surface-gold-r11-pebbles";
import {
  neutralR9PeriodicNoise,
  neutralR9ValueNoise
} from "./world-surface-neutral-r9-fields";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export function renderGoldR11BedMaster(analysis: GoldR10SourceAnalysis): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const profile = createGoldR11DrawingProfile(analysis);
  fillBedFoundation(rgb, size, profile.baseRgb, profile.contrastScale);
  drawGoldR11WrappedBedGravel(rgb, size, GOLD_R11.materialSeed + 79, profile);
  normalizeMean(rgb, size, 0, 0, size, size, profile.baseRgb, 0x424544);
  return { width: size, height: size, rgb };
}

export function renderGoldR11MicrotileMaster(
  caseId: number,
  analysis: GoldR10SourceAnalysis
): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const profile = createGoldR11DrawingProfile(analysis);
  const seed = GOLD_R11.materialSeed ^ Math.imul(caseId + 1, 0x632be59b);
  fillMicrotileFoundation(rgb, size, seed, profile.baseRgb, profile.contrastScale);
  drawGoldR11InteriorGravel(rgb, size, seed + 211, profile);
  normalizeMean(rgb, size, 4, 4, size - 8, size - 8, profile.baseRgb, caseId + 0x494e54);
  const corners = cornersFromCaseId(caseId);
  applyGoldR11SharedBoundary(rgb, size, corners, profile.baseRgb, profile.contrastScale);
  return { width: size, height: size, rgb };
}

export function renderGoldR11MicrotileMasterSheet(
  analysis: GoldR10SourceAnalysis
): R7RgbImage {
  const frame = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frame * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    blitNeutralR7(
      renderGoldR11MicrotileMaster(caseId, analysis),
      rgb,
      size,
      (caseId % 4) * frame,
      Math.floor(caseId / 4) * frame
    );
  }
  return { width: size, height: size, rgb };
}

function fillBedFoundation(
  rgb: Uint8Array,
  size: number,
  base: readonly [number, number, number],
  contrastScale: number
): void {
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const packed = neutralR9PeriodicNoise(x, y, size, 56, GOLD_R11.materialSeed + 13);
      const fines = neutralR9PeriodicNoise(x, y, size, 16, GOLD_R11.materialSeed + 31);
      const dust = neutralR9PeriodicNoise(x, y, size, 8, GOLD_R11.materialSeed + 47);
      const grain = deterministicUnit(GOLD_R11.materialSeed + 59, x, y) * 2 - 1;
      const tone = (packed * 0.58 + fines * 0.48 + dust * 0.25 + grain * 0.18) * contrastScale;
      setPixel(rgb, size, x, y, toneColor(base, tone));
    }
  }
}

function fillMicrotileFoundation(
  rgb: Uint8Array,
  size: number,
  seed: number,
  base: readonly [number, number, number],
  contrastScale: number
): void {
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const packed = neutralR9ValueNoise(x + 11, y - 7, 37, seed + 17);
      const fines = neutralR9ValueNoise(x - 5, y + 13, 17, seed + 37);
      const chips = neutralR9ValueNoise(x + 3, y + 19, 7, seed + 53);
      const grain = deterministicUnit(seed + 73, x, y) * 2 - 1;
      const tone = (packed * 1.1 + fines * 0.75 + chips * 0.38 + grain * 0.3) * contrastScale;
      setPixel(rgb, size, x, y, toneColor(base, tone));
    }
  }
}

function normalizeMean(
  rgb: Uint8Array,
  size: number,
  left: number,
  top: number,
  width: number,
  height: number,
  target: readonly [number, number, number],
  salt: number
): void {
  const sums = [0, 0, 0];
  const count = width * height;
  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      const offset = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        sums[channel] = (sums[channel] ?? 0) + (rgb[offset + channel] ?? 0);
      }
    }
  }
  const shifts = target.map((value, channel) => value - (sums[channel] ?? 0) / count);
  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      const offset = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        const shifted = (rgb[offset + channel] ?? 0) + (shifts[channel] ?? 0);
        const lower = Math.floor(shifted);
        const rounded = deterministicUnit(GOLD_R11.materialSeed, salt, x, y, channel) < shifted - lower
          ? lower + 1
          : lower;
        rgb[offset + channel] = clampByte(rounded);
      }
    }
  }
}

function toneColor(
  base: readonly [number, number, number],
  tone: number
): readonly [number, number, number] {
  return [
    clampByte(base[0] + tone * 1.04),
    clampByte(base[1] + tone),
    clampByte(base[2] + tone * 0.8)
  ];
}

function setPixel(
  rgb: Uint8Array,
  width: number,
  x: number,
  y: number,
  color: readonly [number, number, number]
): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = color[0];
  rgb[offset + 1] = color[1];
  rgb[offset + 2] = color[2];
}
