import {
  WORLD_SURFACE_R7,
  clampByte,
  deterministicUnit,
  type CornerBit,
  type CornerBits
} from "./world-surface-r7-corner-model";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";
import { neutralR8ValueNoise1d } from "./world-surface-neutral-r8-fields";

export function applyNeutralR8SharedBoundary(
  rgb: Uint8Array,
  size: number,
  corners: CornerBits
): void {
  const band = WORLD_SURFACE_R7.sourceScale;
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      let color: readonly [number, number, number] | null = null;
      if (x < band && y < band) color = cornerBlock(corners.nw, x, y);
      else if (x >= size - band && y < band) {
        color = cornerBlock(corners.ne, size - 1 - x, y);
      } else if (x >= size - band && y >= size - band) {
        color = cornerBlock(corners.se, size - 1 - x, size - 1 - y);
      } else if (x < band && y >= size - band) {
        color = cornerBlock(corners.sw, x, size - 1 - y);
      } else if (y < band) {
        color = edgeBlock("horizontal", corners.nw, corners.ne, x, y, size);
      } else if (y >= size - band) {
        color = edgeBlock("horizontal", corners.sw, corners.se, x, size - 1 - y, size);
      } else if (x < band) {
        color = edgeBlock("vertical", corners.nw, corners.sw, y, x, size);
      } else if (x >= size - band) {
        color = edgeBlock("vertical", corners.ne, corners.se, y, size - 1 - x, size);
      }
      if (color) setPixel(rgb, size, x, y, color);
    }
  }
}

function edgeBlock(
  axis: "horizontal" | "vertical",
  start: CornerBit,
  end: CornerBit,
  along: number,
  inward: number,
  size: number
): readonly [number, number, number] {
  const axisSeed = axis === "horizontal" ? 0x4c4f414d : 0x534f494c;
  const pair = start * 2 + end;
  const t = along / (size - 1);
  const endpoint = ((1 - t) * start + t * end) * 2 - 1;
  const packed = neutralR8ValueNoise1d(
    along,
    11,
    NEUTRAL_R8.materialSeed ^ axisSeed ^ pair * 0x27d4eb2d
  );
  const grain = deterministicUnit(
    NEUTRAL_R8.materialSeed ^ axisSeed,
    pair,
    along,
    inward
  ) * 2 - 1;
  const tone = packed * 1.68 + grain * 0.46 + endpoint * 0.42;
  return [
    clampByte(79 + tone * 1.02),
    clampByte(74 + tone * 0.97),
    clampByte(64 + tone * 0.86)
  ];
}

function cornerBlock(
  bit: CornerBit,
  x: number,
  y: number
): readonly [number, number, number] {
  const grain = deterministicUnit(NEUTRAL_R8.materialSeed + 131, bit, x, y) * 2 - 1;
  const tone = grain * 1.35 + (bit === 1 ? 0.65 : -0.65);
  return [
    clampByte(79 + tone),
    clampByte(74 + tone * 0.98),
    clampByte(64 + tone * 0.84)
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
