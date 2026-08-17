import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import { neutralR9PeriodicNoise } from "./world-surface-neutral-r9-fields";
import { normalizeNeutralR9Bed } from "./world-surface-neutral-r9-normalize";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";

export function renderNeutralR9BedMaster(
  analysis: NeutralR9SourceAnalysis
): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const base = analysis.reconstructionProfile.baseRgb;
  const contrast = analysis.reconstructionProfile.contrastScale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const packed = neutralR9PeriodicNoise(x, y, size, 56, NEUTRAL_R9.materialSeed + 13);
      const silt = neutralR9PeriodicNoise(x, y, size, 16, NEUTRAL_R9.materialSeed + 31);
      const dust = neutralR9PeriodicNoise(x, y, size, 8, NEUTRAL_R9.materialSeed + 47);
      const grain = deterministicUnit(NEUTRAL_R9.materialSeed + 59, x, y) * 2 - 1;
      const tone = (packed * 0.72 + silt * 0.62 + dust * 0.34 + grain * 0.24) * contrast;
      setPixel(rgb, size, x, y, [
        clampByte(base[0] + tone * 1.04),
        clampByte(base[1] + tone),
        clampByte(base[2] + tone * 0.88)
      ]);
    }
  }
  normalizeNeutralR9Bed(rgb, size, base);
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
