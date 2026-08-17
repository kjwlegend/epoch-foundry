import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit
} from "./world-surface-r7-corner-model";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";

const TARGET = [79, 74, 64] as const;

export function normalizeNeutralR8Bed(rgb: Uint8Array, size: number): void {
  const half = size / 2;
  for (let quadrantY = 0; quadrantY < 2; quadrantY += 1) {
    for (let quadrantX = 0; quadrantX < 2; quadrantX += 1) {
      const left = quadrantX * half;
      const top = quadrantY * half;
      const salt = quadrantX + quadrantY * 2;
      normalizeRegion(rgb, size, left, top, half, half, salt);
      normalizeSampleBlocks(rgb, size, left, top, half, half, salt);
      normalizeDownsampledSamples(rgb, size, left, top, half, half, salt, false);
    }
  }
}

export function normalizeNeutralR8Interior(
  rgb: Uint8Array,
  size: number,
  caseId: number
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  normalizeRegion(rgb, size, band, band, size - band * 2, size - band * 2, caseId + 17);
}

export function normalizeNeutralR8CompletedFrame(
  rgb: Uint8Array,
  size: number,
  caseId: number
): void {
  normalizeSampleBlocks(rgb, size, 0, 0, size, size, caseId + 101, true);
  normalizeDownsampledSamples(rgb, size, 0, 0, size, size, caseId + 101, true);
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
        const rounded = deterministicUnit(
          NEUTRAL_R8.materialSeed,
          salt,
          x,
          y,
          channel
        ) < fraction ? floor + 1 : floor;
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
  const stride = block * 4;
  const sampleOffsets: number[][] = [[], [], []];
  const candidates: number[][] = [[], [], []];
  for (let y = top; y < top + height; y += stride) {
    for (let x = left; x < left + width; x += stride) {
      collectSampleBlock(
        rgb,
        size,
        left,
        top,
        width,
        height,
        x,
        y,
        block,
        preserveBoundary,
        sampleOffsets,
        candidates
      );
    }
  }
  for (let channel = 0; channel < 3; channel += 1) {
    balanceSamples(rgb, sampleOffsets[channel] ?? [], candidates[channel] ?? [], channel, salt);
  }
}

function collectSampleBlock(
  rgb: Uint8Array,
  size: number,
  left: number,
  top: number,
  width: number,
  height: number,
  x: number,
  y: number,
  block: number,
  preserveBoundary: boolean,
  samples: number[][],
  candidates: number[][]
): void {
  for (let by = 0; by < block; by += 1) {
    for (let bx = 0; bx < block; bx += 1) {
      const px = x + bx;
      const py = y + by;
      if (px >= left + width || py >= top + height) continue;
      const boundary = px < block || py < block || px >= size - block || py >= size - block;
      for (let channel = 0; channel < 3; channel += 1) {
        const offset = (py * size + px) * 3 + channel;
        samples[channel]?.push(offset);
        if (!preserveBoundary || !boundary) candidates[channel]?.push(offset);
      }
    }
  }
}

function balanceSamples(
  rgb: Uint8Array,
  samples: readonly number[],
  candidates: readonly number[],
  channel: number,
  salt: number
): void {
  const sum = samples.reduce((total, offset) => total + (rgb[offset] ?? 0), 0);
  let delta = Math.round(TARGET[channel]! * samples.length - sum);
  const direction = Math.sign(delta);
  const start = Math.floor(
    deterministicUnit(NEUTRAL_R8.materialSeed, salt, channel) * candidates.length
  );
  let cursor = 0;
  while (delta !== 0 && cursor < candidates.length * 3) {
    const offset = candidates[(start + cursor * 97) % candidates.length];
    if (offset !== undefined) {
      const current = rgb[offset] ?? 0;
      if ((direction > 0 && current < 255) || (direction < 0 && current > 0)) {
        rgb[offset] = current + direction;
        delta -= direction;
      }
    }
    cursor += 1;
  }
  if (delta !== 0) throw new Error("Neutral R8 sampled-mean normalization exhausted candidates");
}

function normalizeDownsampledSamples(
  rgb: Uint8Array,
  size: number,
  left: number,
  top: number,
  width: number,
  height: number,
  salt: number,
  preserveBoundary: boolean
): void {
  const block = WORLD_SURFACE_R7.sourceScale;
  const stride = block * 4;
  const samples: { readonly x: number; readonly y: number }[] = [];
  const candidates: { readonly x: number; readonly y: number }[] = [];
  for (let y = top; y < top + height; y += stride) {
    for (let x = left; x < left + width; x += stride) {
      samples.push({ x, y });
      const boundary = x < block || y < block || x >= size - block || y >= size - block;
      if (!preserveBoundary || !boundary) candidates.push({ x, y });
    }
  }
  for (let channel = 0; channel < 3; channel += 1) {
    const sum = samples.reduce(
      (total, sample) => total + roundedBlockValue(rgb, size, sample.x, sample.y, channel, block),
      0
    );
    let delta = TARGET[channel]! * samples.length - sum;
    const direction = Math.sign(delta);
    const start = Math.floor(
      deterministicUnit(NEUTRAL_R8.materialSeed, salt, channel, 0x4f4e45) * candidates.length
    );
    let cursor = 0;
    while (delta !== 0 && cursor < candidates.length * 4) {
      const sample = candidates[(start + cursor * 37) % candidates.length];
      if (sample && shiftMasterBlock(rgb, size, sample.x, sample.y, channel, block, direction)) {
        delta -= direction;
      }
      cursor += 1;
    }
    if (delta !== 0) {
      throw new Error("Neutral R8 downsample-aware normalization exhausted candidates");
    }
  }
}

function roundedBlockValue(
  rgb: Uint8Array,
  size: number,
  x: number,
  y: number,
  channel: number,
  block: number
): number {
  let sum = 0;
  for (let by = 0; by < block; by += 1) {
    for (let bx = 0; bx < block; bx += 1) {
      sum += rgb[((y + by) * size + x + bx) * 3 + channel] ?? 0;
    }
  }
  return Math.round(sum / (block * block));
}

function shiftMasterBlock(
  rgb: Uint8Array,
  size: number,
  x: number,
  y: number,
  channel: number,
  block: number,
  direction: number
): boolean {
  for (let by = 0; by < block; by += 1) {
    for (let bx = 0; bx < block; bx += 1) {
      const value = rgb[((y + by) * size + x + bx) * 3 + channel] ?? 0;
      if ((direction > 0 && value >= 255) || (direction < 0 && value <= 0)) return false;
    }
  }
  for (let by = 0; by < block; by += 1) {
    for (let bx = 0; bx < block; bx += 1) {
      const offset = ((y + by) * size + x + bx) * 3 + channel;
      rgb[offset] = (rgb[offset] ?? 0) + direction;
    }
  }
  return true;
}
