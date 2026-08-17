import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { forestPeriodicValueNoise } from "./world-surface-forest-r7-fields";

const FOREST_SEED = 0x46523731;
const FOREST_BASE = [38, 47, 32] as const;

export function renderForestR7BedMaster(): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const broad = forestPeriodicValueNoise(x, y, size, 112, FOREST_SEED + 11);
      const meso = forestPeriodicValueNoise(x, y, size, 32, FOREST_SEED + 23);
      const grain = deterministicUnit(FOREST_SEED + 37, x, y) * 2 - 1;
      const leafMottle = forestPeriodicValueNoise(x, y, size, 16, FOREST_SEED + 41);
      const offset = (y * size + x) * 3;
      const tone = broad * 1.4 + meso * 1.4 + grain;
      rgb[offset] = clampByte(FOREST_BASE[0] + tone + leafMottle * 0.5);
      rgb[offset + 1] = clampByte(FOREST_BASE[1] + tone * 1.08 + leafMottle * 0.65);
      rgb[offset + 2] = clampByte(FOREST_BASE[2] + tone * 0.75 - leafMottle * 0.3);
    }
  }
  return { width: size, height: size, rgb };
}
