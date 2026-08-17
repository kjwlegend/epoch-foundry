import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type CornerBit,
  type CornerBits
} from "./world-surface-r7-corner-model";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import { neutralR9ValueNoise1d } from "./world-surface-neutral-r9-fields";

export function applyNeutralR9SharedBoundary(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits,
  base: readonly [number, number, number],
  contrastScale: number
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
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
  const axisSeed = axis === "h" ? 0x4c4f414d : 0x534f494c;
  const pair = start * 2 + end;
  const t = along / (size - 1);
  const endpoint = ((1 - t) * start + t * end) * 2 - 1;
  const packed = neutralR9ValueNoise1d(
    along,
    9,
    NEUTRAL_R9.materialSeed ^ axisSeed ^ Math.imul(pair, 0x27d4eb2d)
  );
  const fine = neutralR9ValueNoise1d(
    along + 3,
    3,
    NEUTRAL_R9.materialSeed ^ axisSeed ^ Math.imul(pair + 5, 0x165667b1)
  );
  const grain = deterministicUnit(NEUTRAL_R9.materialSeed ^ axisSeed, pair, along, inward) * 2 - 1;
  const tone = (packed * 2.5 + fine * 1.1 + grain * 1.35 + endpoint * 0.65) * contrastScale;
  return toneColor(base, tone);
}

function cornerColor(
  bit: CornerBit,
  x: number,
  y: number,
  base: readonly [number, number, number],
  contrastScale: number
): readonly [number, number, number] {
  const grain = deterministicUnit(NEUTRAL_R9.materialSeed + 131, bit, x, y) * 2 - 1;
  return toneColor(base, (grain * 2.3 + (bit === 1 ? 0.8 : -0.8)) * contrastScale);
}

function toneColor(
  base: readonly [number, number, number],
  tone: number
): readonly [number, number, number] {
  return [
    clampByte(base[0] + tone * 1.04),
    clampByte(base[1] + tone),
    clampByte(base[2] + tone * 0.9)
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
