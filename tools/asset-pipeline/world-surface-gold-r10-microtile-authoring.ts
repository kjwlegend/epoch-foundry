import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { blitNeutralR7 } from "./world-surface-neutral-r7-images";
import { applyGoldR10SharedBoundary } from "./world-surface-gold-r10-boundary";
import { GOLD_R10 } from "./world-surface-gold-r10-config";
import { drawGoldR10EdgeGravel } from "./world-surface-gold-r10-edge-gravel";
import {
  drawGoldR10AlluvialStriations,
  drawGoldR10RoundedGravel,
  drawGoldR10SparkleTroughs
} from "./world-surface-gold-r10-drawing";
import { normalizeGoldR10Interior } from "./world-surface-gold-r10-normalize";
import { neutralR9ValueNoise } from "./world-surface-neutral-r9-fields";
import type { GoldR10SourceAnalysis } from "./world-surface-gold-r10-source-inputs";

export function renderGoldR10MicrotileMaster(
  caseId: number,
  analysis: GoldR10SourceAnalysis
): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const profile = analysis.reconstructionProfile;
  const base = profile.baseRgb;
  const seed = GOLD_R10.materialSeed ^ Math.imul(caseId + 1, 0x632be59b);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const packed = neutralR9ValueNoise(x + 7, y - 11, 31, seed + 17);
      const fines = neutralR9ValueNoise(x - 13, y + 5, 15, seed + 37);
      const chips = neutralR9ValueNoise(x + 3, y + 17, 6, seed + 53);
      const grain = deterministicUnit(seed + 73, x, y) * 2 - 1;
      const tone = (packed * 1.5 + fines * 1.12 + chips * 0.68 + grain * 0.48) * profile.contrastScale;
      setPixel(rgb, size, x, y, [
        clampByte(base[0] + tone * 1.1),
        clampByte(base[1] + tone),
        clampByte(base[2] + tone * 0.72)
      ]);
    }
  }
  drawGoldR10AlluvialStriations(rgb, size, seed + 101, profile);
  drawGoldR10RoundedGravel(rgb, size, seed + 211, profile);
  drawGoldR10SparkleTroughs(rgb, size, seed + 307, profile);
  normalizeGoldR10Interior(rgb, size, base, caseId);
  const corners = cornersFromCaseId(caseId);
  drawGoldR10EdgeGravel(rgb, size, corners, GOLD_R10.materialSeed, profile);
  applyGoldR10SharedBoundary(rgb, size, corners, base, profile.contrastScale);
  return { width: size, height: size, rgb };
}

export function renderGoldR10MicrotileMasterSheet(
  analysis: GoldR10SourceAnalysis
): R7RgbImage {
  const frame = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frame * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    blitNeutralR7(
      renderGoldR10MicrotileMaster(caseId, analysis),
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
