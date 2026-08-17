import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { blitNeutralR7 } from "./world-surface-neutral-r7-images";
import { applyNeutralR8SharedBoundary } from "./world-surface-neutral-r8-boundary";
import { NEUTRAL_R8 } from "./world-surface-neutral-r8-config";
import {
  drawNeutralR8AggregateClusters,
  drawNeutralR8CompactionFacets
} from "./world-surface-neutral-r8-drawing";
import { neutralR8ValueNoise } from "./world-surface-neutral-r8-fields";
import {
  normalizeNeutralR8CompletedFrame,
  normalizeNeutralR8Interior
} from "./world-surface-neutral-r8-normalize";

export function renderNeutralR8MicrotileMaster(caseId: number): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const seed = NEUTRAL_R8.materialSeed ^ Math.imul(caseId + 1, 0x632be59b);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const packed = neutralR8ValueNoise(x, y, 41, seed + 17);
      const crumbs = neutralR8ValueNoise(x, y, 13, seed + 37);
      const fine = neutralR8ValueNoise(x + 11, y - 7, 7, seed + 53);
      const grain = deterministicUnit(seed + 73, x, y) * 2 - 1;
      const tone = packed * 2.25 + crumbs * 1.42 + fine * 0.62 + grain * 0.54;
      setPixel(rgb, size, x, y, [
        clampByte(79 + tone * 1.04),
        clampByte(74 + tone * 0.98),
        clampByte(64 + tone * 0.85)
      ]);
    }
  }
  drawNeutralR8CompactionFacets(rgb, size, seed + 101);
  drawNeutralR8AggregateClusters(rgb, size, seed + 211);
  normalizeNeutralR8Interior(rgb, size, caseId);
  applyNeutralR8SharedBoundary(rgb, size, cornersFromCaseId(caseId));
  normalizeNeutralR8CompletedFrame(rgb, size, caseId);
  return { width: size, height: size, rgb };
}

export function renderNeutralR8MicrotileMasterSheet(): R7RgbImage {
  const frame = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frame * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    blitNeutralR7(
      renderNeutralR8MicrotileMaster(caseId),
      rgb,
      size,
      (caseId % 4) * frame,
      Math.floor(caseId / 4) * frame
    );
  }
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
