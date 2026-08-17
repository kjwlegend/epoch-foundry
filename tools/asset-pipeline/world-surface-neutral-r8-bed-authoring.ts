import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";
import { neutralR8PeriodicNoise } from "./world-surface-neutral-r8-fields";
import { normalizeNeutralR8Bed } from "./world-surface-neutral-r8-normalize";

const BASE = [78, 73, 63] as const;

export function renderNeutralR8BedMaster(): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const broad = neutralR8PeriodicNoise(x, y, size, 112, NEUTRAL_R8.materialSeed + 13);
      const packed = neutralR8PeriodicNoise(x, y, size, 28, NEUTRAL_R8.materialSeed + 31);
      const silt = neutralR8PeriodicNoise(x, y, size, 8, NEUTRAL_R8.materialSeed + 47);
      const grain = deterministicUnit(NEUTRAL_R8.materialSeed + 59, x % size, y % size) * 2 - 1;
      const tone = broad * 0.82 + packed * 0.92 + silt * 0.44 + grain * 0.31;
      setPixel(rgb, size, x, y, [
        clampByte(BASE[0] + tone * 1.04),
        clampByte(BASE[1] + tone * 0.98),
        clampByte(BASE[2] + tone * 0.84)
      ]);
    }
  }
  normalizeNeutralR8Bed(rgb, size);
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
