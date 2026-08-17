import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import { drawGoldR10PeriodicBedGravel } from "./world-surface-gold-r10-bed-gravel";
import { normalizeGoldR10Bed } from "./world-surface-gold-r10-normalize";
import { neutralR9PeriodicNoise } from "./world-surface-neutral-r9-fields";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export function renderGoldR10BedMaster(analysis: GoldR10SourceAnalysis): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const base = analysis.reconstructionProfile.baseRgb;
  const contrast = analysis.reconstructionProfile.contrastScale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const compacted = neutralR9PeriodicNoise(x, y, size, 56, GOLD_R10.materialSeed + 13);
      const silt = neutralR9PeriodicNoise(x, y, size, 16, GOLD_R10.materialSeed + 31);
      const dust = neutralR9PeriodicNoise(x, y, size, 8, GOLD_R10.materialSeed + 47);
      const grain = deterministicUnit(GOLD_R10.materialSeed + 59, x, y) * 2 - 1;
      const tone = (compacted * 0.68 + silt * 0.6 + dust * 0.32 + grain * 0.22) * contrast;
      setPixel(rgb, size, x, y, [
        clampByte(base[0] + tone * 1.08),
        clampByte(base[1] + tone),
        clampByte(base[2] + tone * 0.72)
      ]);
    }
  }
  drawGoldR10PeriodicBedGravel(rgb, size, GOLD_R10.materialSeed + 79, analysis.reconstructionProfile);
  normalizeGoldR10Bed(rgb, size, base);
  return { width: size, height: size, rgb };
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
