import {
  WORLD_SURFACE_R7,
  clampByte,
  cornersFromCaseId,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { blitNeutralR7 } from "./world-surface-neutral-r7-images";
import { applyNeutralR9SharedBoundary } from "./world-surface-neutral-r9-boundary";
import { NEUTRAL_R9 } from "./world-surface-neutral-r9-config";
import {
  drawNeutralR9AggregateClusters,
  drawNeutralR9CompactedFacets,
  drawNeutralR9FineParticles
} from "./world-surface-neutral-r9-drawing";
import { neutralR9ValueNoise } from "./world-surface-neutral-r9-fields";
import { normalizeNeutralR9Interior } from "./world-surface-neutral-r9-normalize";
import type { NeutralR9SourceAnalysis } from "./world-surface-neutral-r9-source-inputs";

export function renderNeutralR9MicrotileMaster(
  caseId: number,
  analysis: NeutralR9SourceAnalysis
): R7RgbImage {
  const size = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const rgb = new Uint8Array(size * size * 3);
  const profile = analysis.reconstructionProfile;
  const base = profile.baseRgb;
  const seed = NEUTRAL_R9.materialSeed ^ Math.imul(caseId + 1, 0x632be59b);
  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const packed = neutralR9ValueNoise(x + 7, y - 11, 31, seed + 17);
      const crumbs = neutralR9ValueNoise(x - 13, y + 5, 15, seed + 37);
      const particles = neutralR9ValueNoise(x + 3, y + 17, 6, seed + 53);
      const grain = deterministicUnit(seed + 73, x, y) * 2 - 1;
      const tone = (
        packed * 1.75 + crumbs * 1.25 + particles * 0.72 + grain * 0.52
      ) * profile.contrastScale;
      setPixel(rgb, size, x, y, [
        clampByte(base[0] + tone * 1.05),
        clampByte(base[1] + tone),
        clampByte(base[2] + tone * 0.88)
      ]);
    }
  }
  drawNeutralR9CompactedFacets(rgb, size, seed + 101, profile);
  drawNeutralR9AggregateClusters(rgb, size, seed + 211, profile);
  drawNeutralR9FineParticles(rgb, size, seed + 307, profile);
  normalizeNeutralR9Interior(rgb, size, base, caseId);
  applyNeutralR9SharedBoundary(rgb, size, cornersFromCaseId(caseId), base, profile.contrastScale);
  return { width: size, height: size, rgb };
}

export function renderNeutralR9MicrotileMasterSheet(
  analysis: NeutralR9SourceAnalysis
): R7RgbImage {
  const frame = WORLD_SURFACE_R7.logicalCellSize * WORLD_SURFACE_R7.sourceScale;
  const size = frame * 4;
  const rgb = new Uint8Array(size * size * 3);
  for (let caseId = 0; caseId < WORLD_SURFACE_R7.caseCount; caseId += 1) {
    blitNeutralR7(
      renderNeutralR9MicrotileMaster(caseId, analysis),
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
