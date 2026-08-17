import { WORLD_SURFACE_R7, clampByte, deterministicUnit } from "./world-surface-r7-corner-model";
import { NEUTRAL_R7 } from "./world-surface-neutral-r7-config";

const TARGET = [77, 80, 62] as const;

export function normalizeNeutralR7Bed(rgb: Uint8Array, size: number): void {
  const half = size / 2;
  for (let quadrantY = 0; quadrantY < 2; quadrantY += 1) {
    for (let quadrantX = 0; quadrantX < 2; quadrantX += 1) {
      const left = quadrantX * half;
      const top = quadrantY * half;
      normalizeRegion(rgb, size, left, top, half, half, quadrantX + quadrantY * 2);
      normalizeSampleBlocks(rgb, size, left, top, half, half, quadrantX + quadrantY * 2);
    }
  }
}

export function normalizeNeutralR7Interior(rgb: Uint8Array, size: number, caseId: number): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  normalizeRegion(rgb, size, band, band, size - band * 2, size - band * 2, caseId + 17);
}

export function normalizeNeutralR7CompletedFrame(
  rgb: Uint8Array,
  size: number,
  caseId: number
): void {
  normalizeSampleBlocks(rgb, size, 0, 0, size, size, caseId + 101, true);
}

function normalizeRegion(
  rgb: Uint8Array,
  size: number,
  left: number,
  top: number,
  width: number,
  height: number,
  salt: number
): void {
  const sums = [0, 0, 0];
  const count = width * height;
  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      const pixel = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        sums[channel] = (sums[channel] ?? 0) + (rgb[pixel + channel] ?? 0);
      }
    }
  }
  const shifts = TARGET.map((target, channel) => target - (sums[channel] ?? 0) / count);
  for (let y = top; y < top + height; y += 1) {
    for (let x = left; x < left + width; x += 1) {
      const pixel = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        const value = (rgb[pixel + channel] ?? 0) + (shifts[channel] ?? 0);
        const floor = Math.floor(value);
        const fraction = value - floor;
        const rounded = deterministicUnit(NEUTRAL_R7.materialSeed, salt, x, y, channel) < fraction
          ? floor + 1
          : floor;
        rgb[pixel + channel] = clampByte(rounded);
      }
    }
  }
}

function normalizeSampleBlocks(
  rgb: Uint8Array,
  size: number,
  left: number,
  top: number,
  width: number,
  height: number,
  salt: number,
  preserveBoundary = false
): void {
  const block = WORLD_SURFACE_R7.sourceScale;
  const logicalStride = block * 4;
  const sampleOffsets: number[][] = [[], [], []];
  const candidates: number[][] = [[], [], []];
  for (let y = top; y < top + height; y += logicalStride) {
    for (let x = left; x < left + width; x += logicalStride) {
      for (let by = 0; by < block; by += 1) {
        for (let bx = 0; bx < block; bx += 1) {
          const px = x + bx;
          const py = y + by;
          if (px >= left + width || py >= top + height) continue;
          const boundary = px < block || py < block || px >= size - block || py >= size - block;
          for (let channel = 0; channel < 3; channel += 1) {
            const offset = (py * size + px) * 3 + channel;
            sampleOffsets[channel]?.push(offset);
            if (!preserveBoundary || !boundary) candidates[channel]?.push(offset);
          }
        }
      }
    }
  }
  for (let channel = 0; channel < 3; channel += 1) {
    const samples = sampleOffsets[channel] ?? [];
    const available = candidates[channel] ?? [];
    const sum = samples.reduce((total, offset) => total + (rgb[offset] ?? 0), 0);
    let delta = Math.round(TARGET[channel]! * samples.length - sum);
    const direction = Math.sign(delta);
    const start = Math.floor(deterministicUnit(NEUTRAL_R7.materialSeed, salt, channel) * available.length);
    let cursor = 0;
    while (delta !== 0 && cursor < available.length * 3) {
      const offset = available[(start + cursor * 97) % available.length];
      if (offset !== undefined) {
        const current = rgb[offset] ?? 0;
        if ((direction > 0 && current < 255) || (direction < 0 && current > 0)) {
          rgb[offset] = current + direction;
          delta -= direction;
        }
      }
      cursor += 1;
    }
    if (delta !== 0) throw new Error("Neutral R7 sampled-mean normalization exhausted candidates");
  }
}
