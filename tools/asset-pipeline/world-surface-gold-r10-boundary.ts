import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type CornerBit,
  type CornerBits
} from "./world-surface-r7-corner-model";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import { neutralR9ValueNoise1d } from "./world-surface-neutral-r9-fields";

export function applyGoldR10SharedBoundary(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits,
  base: readonly [number, number, number],
  contrastScale: number
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  applySharedTransition(rgb, size, corners, base, contrastScale, band);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color: readonly [number, number, number] | undefined;
      if (x < band && y < band) color = cornerColor(corners.nw, x, y, base, contrastScale);
      else if (x >= size - band && y < band) {
        color = cornerColor(corners.ne, size - 1 - x, y, base, contrastScale);
      } else if (x >= size - band && y >= size - band) {
        color = cornerColor(corners.se, size - 1 - x, size - 1 - y, base, contrastScale);
      } else if (x < band && y >= size - band) {
        color = cornerColor(corners.sw, x, size - 1 - y, base, contrastScale);
      } else if (y < band) {
        color = edgeColor("h", corners.nw, corners.ne, x, y, size, base, contrastScale);
      } else if (y >= size - band) {
        color = edgeColor("h", corners.sw, corners.se, x, size - 1 - y, size, base, contrastScale);
      } else if (x < band) {
        color = edgeColor("v", corners.nw, corners.sw, y, x, size, base, contrastScale);
      } else if (x >= size - band) {
        color = edgeColor("v", corners.ne, corners.se, y, size - 1 - x, size, base, contrastScale);
      }
      if (color) setPixel(rgb, size, x, y, color);
    }
  }
}

function applySharedTransition(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits,
  base: readonly [number, number, number],
  contrastScale: number,
  exactBand: number
): void {
  const transition = exactBand * 4;
  const endMargin = transition + exactBand;
  for (let along = endMargin; along < size - endMargin; along += 1) {
    for (let inward = exactBand; inward < transition; inward += 1) {
      const amount = 0.78 * smoothstep(transition, exactBand, inward);
      blendPixel(
        rgb,
        size,
        along,
        inward,
        edgeColor("h", corners.nw, corners.ne, along, inward, size, base, contrastScale),
        amount
      );
      blendPixel(
        rgb,
        size,
        along,
        size - 1 - inward,
        edgeColor("h", corners.sw, corners.se, along, inward, size, base, contrastScale),
        amount
      );
      blendPixel(
        rgb,
        size,
        inward,
        along,
        edgeColor("v", corners.nw, corners.sw, along, inward, size, base, contrastScale),
        amount
      );
      blendPixel(
        rgb,
        size,
        size - 1 - inward,
        along,
        edgeColor("v", corners.ne, corners.se, along, inward, size, base, contrastScale),
        amount
      );
    }
  }
}

function edgeColor(
  axis: "h" | "v",
  start: CornerBit,
  end: CornerBit,
  along: number,
  inward: number,
  size: number,
  base: readonly [number, number, number],
  contrastScale: number
): readonly [number, number, number] {
  const axisSeed = axis === "h" ? 0x47524156 : 0x41555255;
  const pair = start * 2 + end;
  const t = along / (size - 1);
  const endpoint = ((1 - t) * start + t * end) * 2 - 1;
  const packed = neutralR9ValueNoise1d(
    along,
    9,
    GOLD_R10.materialSeed ^ axisSeed ^ Math.imul(pair, 0x27d4eb2d)
  );
  const fine = neutralR9ValueNoise1d(
    along + 3,
    3,
    GOLD_R10.materialSeed ^ axisSeed ^ Math.imul(pair + 5, 0x165667b1)
  );
  const grain = deterministicUnit(GOLD_R10.materialSeed ^ axisSeed, pair, along, inward) * 2 - 1;
  const tone = (packed * 1.9 + fine * 1.7 + grain * 2.6 + endpoint * 0.35) * contrastScale;
  return toneColor(base, tone);
}

function cornerColor(
  bit: CornerBit,
  x: number,
  y: number,
  base: readonly [number, number, number],
  contrastScale: number
): readonly [number, number, number] {
  const grain = deterministicUnit(GOLD_R10.materialSeed + 131, bit, x, y) * 2 - 1;
  return toneColor(base, (grain * 3.15 + (bit === 1 ? 2 : -2)) * contrastScale);
}

function toneColor(
  base: readonly [number, number, number],
  tone: number
): readonly [number, number, number] {
  return [
    clampByte(base[0] + tone * 1.08),
    clampByte(base[1] + tone),
    clampByte(base[2] + tone * 0.76)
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

function blendPixel(
  rgb: Uint8Array,
  width: number,
  x: number,
  y: number,
  color: readonly [number, number, number],
  amount: number
): void {
  const offset = (y * width + x) * 3;
  rgb[offset] = clampByte((rgb[offset] ?? 0) * (1 - amount) + color[0] * amount);
  rgb[offset + 1] = clampByte((rgb[offset + 1] ?? 0) * (1 - amount) + color[1] * amount);
  rgb[offset + 2] = clampByte((rgb[offset + 2] ?? 0) * (1 - amount) + color[2] * amount);
}

function smoothstep(edge0: number, edge1: number, value: number): number {
  const t = Math.max(0, Math.min(1, (value - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}
