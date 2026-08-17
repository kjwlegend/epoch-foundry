import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type CornerBit,
  type CornerBits
} from "./world-surface-r7-corner-model";
import { GOLD_R12 } from "./world-surface-gold-r12-config";
import { neutralR9ValueNoise1d } from "./world-surface-neutral-r9-fields";

/** Exact R12 edges carry continuity only; all recognizable gravel lives in world scatter. */
export function applyGoldR12SharedBoundary(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits,
  base: readonly [number, number, number]
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  applyTransition(rgb, size, corners, base, band);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color: readonly [number, number, number] | undefined;
      if (x < band && y < band) color = cornerColor(corners.nw, x, y, base);
      else if (x >= size - band && y < band) {
        color = cornerColor(corners.ne, size - 1 - x, y, base);
      } else if (x >= size - band && y >= size - band) {
        color = cornerColor(corners.se, size - 1 - x, size - 1 - y, base);
      } else if (x < band && y >= size - band) {
        color = cornerColor(corners.sw, x, size - 1 - y, base);
      } else if (y < band) {
        color = edgeColor("h", corners.nw, corners.ne, x, y, size, base);
      } else if (y >= size - band) {
        color = edgeColor("h", corners.sw, corners.se, x, size - 1 - y, size, base);
      } else if (x < band) {
        color = edgeColor("v", corners.nw, corners.sw, y, x, size, base);
      } else if (x >= size - band) {
        color = edgeColor("v", corners.ne, corners.se, y, size - 1 - x, size, base);
      }
      if (color) setPixel(rgb, size, x, y, color);
    }
  }
}

function applyTransition(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits,
  base: readonly [number, number, number],
  exactBand: number
): void {
  const transition = exactBand * 6;
  const endMargin = transition + exactBand;
  for (let along = endMargin; along < size - endMargin; along += 1) {
    for (let inward = exactBand; inward < transition; inward += 1) {
      const amount = 0.72 * smoothstep(transition, exactBand, inward);
      blendPixel(rgb, size, along, inward,
        edgeColor("h", corners.nw, corners.ne, along, inward, size, base), amount);
      blendPixel(rgb, size, along, size - 1 - inward,
        edgeColor("h", corners.sw, corners.se, along, inward, size, base), amount);
      blendPixel(rgb, size, inward, along,
        edgeColor("v", corners.nw, corners.sw, along, inward, size, base), amount);
      blendPixel(rgb, size, size - 1 - inward, along,
        edgeColor("v", corners.ne, corners.se, along, inward, size, base), amount);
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
  base: readonly [number, number, number]
): readonly [number, number, number] {
  const axisSeed = axis === "h" ? 0x52313248 : 0x52313256;
  const pair = start * 2 + end;
  const t = along / (size - 1);
  const endpoint = ((1 - t) * start + t * end) * 2 - 1;
  const broad = neutralR9ValueNoise1d(
    along, 17, GOLD_R12.materialSeed ^ axisSeed ^ Math.imul(pair + 1, 0x27d4eb2d)
  );
  const fine = neutralR9ValueNoise1d(
    along + 7, 6, GOLD_R12.materialSeed ^ axisSeed ^ Math.imul(pair + 5, 0x165667b1)
  );
  const grain = deterministicUnit(GOLD_R12.materialSeed ^ axisSeed, pair, along, inward) * 2 - 1;
  return toneColor(base, broad * 1.42 + fine * 0.94 + grain * 0.52 + endpoint * 0.22);
}

function cornerColor(
  bit: CornerBit,
  x: number,
  y: number,
  base: readonly [number, number, number]
): readonly [number, number, number] {
  const grain = deterministicUnit(GOLD_R12.materialSeed + 131, bit, x, y) * 2 - 1;
  return toneColor(base, grain * 0.52 + (bit === 1 ? 0.62 : -0.62));
}

function toneColor(
  base: readonly [number, number, number],
  tone: number
): readonly [number, number, number] {
  return [
    clampByte(base[0] + tone),
    clampByte(base[1] + tone),
    clampByte(base[2] + tone)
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
