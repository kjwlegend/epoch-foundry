import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type CornerBit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { NEUTRAL_R7 } from "./world-surface-neutral-r7-config";
import {
  neutralPeriodicNoise,
  neutralValueNoise,
  neutralValueNoise1d
} from "./world-surface-neutral-r7-fields";
import { blitNeutralR7 } from "./world-surface-neutral-r7-images";
import {
  normalizeNeutralR7Bed,
  normalizeNeutralR7CompletedFrame,
  normalizeNeutralR7Interior
} from "./world-surface-neutral-r7-normalize";

const BASE = [76, 78, 62] as const;

export function renderNeutralR7BedMaster(): R7RgbImage {
  const size = WORLD_SURFACE_R7.bedLogicalSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const broad = neutralPeriodicNoise(x, y, size, 112, NEUTRAL_R7.materialSeed + 13);
      const packed = neutralPeriodicNoise(x, y, size, 28, NEUTRAL_R7.materialSeed + 31);
      const crumb = neutralPeriodicNoise(x, y, size, 8, NEUTRAL_R7.materialSeed + 47);
      const grain = deterministicUnit(
        NEUTRAL_R7.materialSeed + 59,
        x % size,
        y % size
      ) * 2 - 1;
      const tone = broad * 1.05 + packed * 1.35 + crumb * 0.72 + grain * 0.52;
      setPixel(rgb, size, x, y, [
        clampByte(BASE[0] + tone * 1.02),
        clampByte(BASE[1] + tone * 1.04 + packed * 0.18),
        clampByte(BASE[2] + tone * 0.78 - crumb * 0.16)
      ]);
    }
  }
  normalizeNeutralR7Bed(rgb, size);
  return { width: size, height: size, rgb };
}

export function renderNeutralR7MicrotileMaster(caseId: number): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const corners = cornersFromCaseId(caseId);
  const seed = NEUTRAL_R7.materialSeed ^ Math.imul(caseId + 1, 0x632be59b);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const u = x / (size - 1);
      const v = y / (size - 1);
      const cornerField =
        (corners.nw * (1 - u) * (1 - v) +
          corners.ne * u * (1 - v) +
          corners.se * u * v +
          corners.sw * (1 - u) * v) * 2 - 1;
      const compressed = neutralValueNoise(x, y, 43, seed + 17);
      const crumb = neutralValueNoise(x, y, 13, seed + 37);
      const grit = deterministicUnit(seed + 73, x, y) * 2 - 1;
      const tone = compressed * 3.25 + crumb * 2.55 + grit * 0.9 + cornerField * 0.68;
      setPixel(rgb, size, x, y, [
        clampByte(77 + tone * 1.03),
        clampByte(80 + tone * 1.02 + crumb * 0.28),
        clampByte(62 + tone * 0.76 - compressed * 0.25)
      ]);
    }
  }
  drawQuietSoilMarks(rgb, size, caseId);
  normalizeNeutralR7Interior(rgb, size, caseId);
  applySharedNeutralBoundary(rgb, size, corners);
  normalizeNeutralR7CompletedFrame(rgb, size, caseId);
  return { width: size, height: size, rgb };
}

export function renderNeutralR7MicrotileMasterSheet(): R7RgbImage {
  const frame = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frame * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    blitNeutralR7(
      renderNeutralR7MicrotileMaster(caseId),
      rgb,
      size,
      (caseId % 4) * frame,
      Math.floor(caseId / 4) * frame
    );
  }
  return { width: size, height: size, rgb };
}

function applySharedNeutralBoundary(
  rgb: Uint8Array,
  size: number,
  corners: ReturnType<typeof cornersFromCaseId>
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color: readonly [number, number, number] | null = null;
      if (x < band && y < band) color = cornerBlock(corners.nw, x, y);
      else if (x >= size - band && y < band) color = cornerBlock(corners.ne, size - 1 - x, y);
      else if (x >= size - band && y >= size - band) color = cornerBlock(corners.se, size - 1 - x, size - 1 - y);
      else if (x < band && y >= size - band) color = cornerBlock(corners.sw, x, size - 1 - y);
      else if (y < band) color = edgeBlock("horizontal", corners.nw, corners.ne, x, y);
      else if (y >= size - band) color = edgeBlock("horizontal", corners.sw, corners.se, x, size - 1 - y);
      else if (x < band) color = edgeBlock("vertical", corners.nw, corners.sw, y, x);
      else if (x >= size - band) color = edgeBlock("vertical", corners.ne, corners.se, y, size - 1 - x);
      if (color) setPixel(rgb, size, x, y, color);
    }
  }
}

function edgeBlock(
  axis: "horizontal" | "vertical",
  start: CornerBit,
  end: CornerBit,
  along: number,
  inward: number
): readonly [number, number, number] {
  const axisSeed = axis === "horizontal" ? 0x4c4f414d : 0x534f494c;
  const pair = start * 2 + end;
  const t = along / 223;
  const endpoint = ((1 - t) * start + t * end) * 2 - 1;
  const packed = neutralValueNoise1d(along, 11, NEUTRAL_R7.materialSeed ^ axisSeed ^ pair * 0x27d4eb2d);
  const grain = deterministicUnit(NEUTRAL_R7.materialSeed ^ axisSeed, pair, along, inward) * 2 - 1;
  const tone = packed * 1.64 + grain * 0.42 + endpoint * 0.46;
  return [clampByte(77 + tone), clampByte(80 + tone * 1.03), clampByte(62 + tone * 0.76)];
}

function cornerBlock(bit: CornerBit, x: number, y: number): readonly [number, number, number] {
  const grain = deterministicUnit(NEUTRAL_R7.materialSeed + 131, bit, x, y) * 2 - 1;
  const tone = grain * 1.35 + (bit === 1 ? 0.7 : -0.7);
  return [clampByte(77 + tone), clampByte(80 + tone * 1.03), clampByte(62 + tone * 0.74)];
}

function drawQuietSoilMarks(rgb: Uint8Array, size: number, caseId: number): void {
  const seed = NEUTRAL_R7.materialSeed ^ Math.imul(caseId + 5, 0x51ed270b);
  for (let index = 0; index < 52; index += 1) {
    const x = 10 + deterministicUnit(seed, index, 1) * (size - 20);
    const y = 10 + deterministicUnit(seed, index, 2) * (size - 20);
    const rx = 1.2 + deterministicUnit(seed, index, 3) * 3.8;
    const ry = 1 + deterministicUnit(seed, index, 4) * 2.7;
    const moss = index % 7 === 0;
    const color = moss ? [67, 78, 56] as const : index % 3 === 0 ? [91, 88, 67] as const : [63, 67, 54] as const;
    drawSoftEllipse(rgb, size, x, y, rx, ry, color, moss ? 0.32 : 0.28);
  }
  for (let index = 0; index < 9; index += 1) {
    const x = 16 + deterministicUnit(seed, index, 11) * (size - 32);
    const y = 16 + deterministicUnit(seed, index, 12) * (size - 32);
    const length = 12 + deterministicUnit(seed, index, 13) * 28;
    const angle = deterministicUnit(seed, index, 14) * Math.PI * 2;
    drawSoftEllipse(rgb, size, x, y, length, 1.25, [88, 88, 67], 0.18, angle);
  }
}

function drawSoftEllipse(
  rgb: Uint8Array,
  size: number,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  color: readonly [number, number, number],
  opacity: number,
  angle = 0
): void {
  const radius = Math.max(rx, ry) + 2;
  const minX = Math.max(4, Math.floor(cx - radius));
  const maxX = Math.min(size - 5, Math.ceil(cx + radius));
  const minY = Math.max(4, Math.floor(cy - radius));
  const maxY = Math.min(size - 5, Math.ceil(cy + radius));
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  for (let y = minY; y <= maxY; y += 1) {
    for (let x = minX; x <= maxX; x += 1) {
      const dx = x - cx;
      const dy = y - cy;
      const nx = (dx * cos + dy * sin) / rx;
      const ny = (-dx * sin + dy * cos) / ry;
      const distance = Math.hypot(nx, ny);
      if (distance > 1.35) continue;
      const coverage = clamp(1.35 - distance, 0, 1) * opacity;
      const offset = (y * size + x) * 3;
      for (let channel = 0; channel < 3; channel += 1) {
        rgb[offset + channel] = clampByte(
          (rgb[offset + channel] ?? 0) * (1 - coverage) + (color[channel] ?? 0) * coverage
        );
      }
    }
  }
}

function setPixel(rgb: Uint8Array, width: number, x: number, y: number, color: readonly [number, number, number]): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = color[0];
  rgb[offset + 1] = color[1];
  rgb[offset + 2] = color[2];
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.max(minimum, Math.min(maximum, value));
}
