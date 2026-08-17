import { clampByte, deterministicUnit } from "./world-surface-r7-corner-model";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";

export function normalizeNeutralR9Bed(
  rgb: Uint8Array,
  size: number,
  target: readonly [number, number, number]
): void {
  normalizeRegion(rgb, size, 0, 0, size, size, target, 0x424544);
}

export function normalizeNeutralR9Interior(
  rgb: Uint8Array,
  size: number,
  target: readonly [number, number, number],
  caseId: number
): void {
  const margin = 4;
  normalizeRegion(
    rgb,
    size,
    margin,
    margin,
    size - margin * 2,
    size - margin * 2,
    target,
    caseId + 0x494e54
  );
}

function normalizeRegion(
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
        const rounded = deterministicUnit(NEUTRAL_R9.materialSeed, salt, x, y, channel) < shifted - lower
          ? lower + 1
          : lower;
        rgb[offset + channel] = clampByte(rounded);
      }
    }
  }
}
