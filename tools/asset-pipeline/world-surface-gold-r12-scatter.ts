import {
  WORLD_SURFACE_R7,
  deterministicUnit,
  type R7RgbImage
} from "./world-surface-r7-corner-model";
import { renderR7CompositeWindow, type R7Window } from "./world-surface-r7-mosaic";
import { GOLD_R12 } from "./world-surface-gold-r12-config";
import {
  createGoldR12StampDefinitions,
  drawGoldR12Stamp,
  type GoldR12StampDefinition
} from "./world-surface-gold-r12-stamps";

export interface GoldR12ScatterCandidate {
  readonly ownerX: number;
  readonly ownerY: number;
  readonly worldX: number;
  readonly worldY: number;
  readonly priority: number;
  readonly rejectionRadius: number;
  readonly stampIndex: number;
  readonly rotation: number;
  readonly scale: number;
  readonly brightness: number;
}

export function renderGoldR12CompositeWindow(
  bed: R7RgbImage,
  microtiles: readonly R7RgbImage[],
  window: R7Window,
  stamps: readonly GoldR12StampDefinition[] = createGoldR12StampDefinitions()
): R7RgbImage {
  const image = renderR7CompositeWindow(bed, microtiles, window, GOLD_R12.microtileWeight);
  applyScatter(image, window, stamps);
  return image;
}

export function renderGoldR12ScatterOnlyWindow(
  window: R7Window,
  stamps: readonly GoldR12StampDefinition[] = createGoldR12StampDefinitions()
): R7RgbImage {
  const width = window.widthCells * WORLD_SURFACE_R7.logicalCellSize;
  const height = window.heightCells * WORLD_SURFACE_R7.logicalCellSize;
  const image = { width, height, rgb: new Uint8Array(width * height * 3) };
  for (let offset = 0; offset < image.rgb.length; offset += 3) {
    image.rgb[offset] = 108;
    image.rgb[offset + 1] = 91;
    image.rgb[offset + 2] = 57;
  }
  applyScatter(image, window, stamps);
  return image;
}

export function collectGoldR12ScatterCandidates(
  seed: number,
  minimumWorldX: number,
  minimumWorldY: number,
  maximumWorldX: number,
  maximumWorldY: number
): readonly GoldR12ScatterCandidate[] {
  const spacing = GOLD_R12.scatterOwnerSpacingPixels;
  const margin = GOLD_R12.scatterMaximumExtentPixels;
  const ownerMinX = Math.floor((minimumWorldX - margin) / spacing);
  const ownerMinY = Math.floor((minimumWorldY - margin) / spacing);
  const ownerMaxX = Math.floor((maximumWorldX + margin) / spacing);
  const ownerMaxY = Math.floor((maximumWorldY + margin) / spacing);
  const accepted: GoldR12ScatterCandidate[] = [];
  for (let ownerY = ownerMinY; ownerY <= ownerMaxY; ownerY += 1) {
    for (let ownerX = ownerMinX; ownerX <= ownerMaxX; ownerX += 1) {
      const candidate = candidateAt(seed, ownerX, ownerY);
      if (isAccepted(seed, candidate)) accepted.push(candidate);
    }
  }
  return accepted;
}

function applyScatter(
  image: R7RgbImage,
  window: R7Window,
  stamps: readonly GoldR12StampDefinition[]
): void {
  if (stamps.length < 24) throw new Error("Gold R12 requires at least 24 analytic stamps");
  const cell = WORLD_SURFACE_R7.logicalCellSize;
  const originWorldX = window.originCellX * cell;
  const originWorldY = window.originCellY * cell;
  const candidates = collectGoldR12ScatterCandidates(
    window.seed,
    originWorldX,
    originWorldY,
    originWorldX + image.width - 1,
    originWorldY + image.height - 1
  );
  for (const candidate of candidates) {
    const stamp = stamps[candidate.stampIndex];
    if (!stamp) throw new Error(`Missing Gold R12 stamp ${candidate.stampIndex}`);
    drawGoldR12Stamp(image, stamp, {
      cx: candidate.worldX - originWorldX,
      cy: candidate.worldY - originWorldY,
      rotation: candidate.rotation,
      scale: candidate.scale,
      brightness: candidate.brightness
    });
  }
}

function candidateAt(seed: number, ownerX: number, ownerY: number): GoldR12ScatterCandidate {
  const spacing = GOLD_R12.scatterOwnerSpacingPixels;
  const salt = (seed ^ GOLD_R12.materialSeed) >>> 0;
  const jitterX = 0.12 + deterministicUnit(salt, ownerX, ownerY, 1) * 0.76;
  const jitterY = 0.12 + deterministicUnit(salt, ownerX, ownerY, 2) * 0.76;
  return {
    ownerX,
    ownerY,
    worldX: ownerX * spacing + jitterX * spacing,
    worldY: ownerY * spacing + jitterY * spacing,
    priority: deterministicUnit(salt, ownerX, ownerY, 3),
    rejectionRadius: 17.5 + deterministicUnit(salt, ownerX, ownerY, 4) * 5,
    stampIndex: Math.floor(
      deterministicUnit(salt, ownerX, ownerY, 5) * GOLD_R12.scatterStampCount
    ),
    rotation: deterministicUnit(salt, ownerX, ownerY, 6) * Math.PI * 2,
    scale: 0.82 + deterministicUnit(salt, ownerX, ownerY, 7) * 0.36,
    brightness: 0.9 + deterministicUnit(salt, ownerX, ownerY, 8) * 0.2
  };
}

function isAccepted(seed: number, candidate: GoldR12ScatterCandidate): boolean {
  for (let offsetY = -2; offsetY <= 2; offsetY += 1) {
    for (let offsetX = -2; offsetX <= 2; offsetX += 1) {
      if (offsetX === 0 && offsetY === 0) continue;
      const neighbor = candidateAt(seed, candidate.ownerX + offsetX, candidate.ownerY + offsetY);
      const distance = Math.hypot(
        candidate.worldX - neighbor.worldX,
        candidate.worldY - neighbor.worldY
      );
      if (distance >= Math.max(candidate.rejectionRadius, neighbor.rejectionRadius)) continue;
      if (neighbor.priority < candidate.priority) return false;
      if (
        neighbor.priority === candidate.priority &&
        (neighbor.ownerY < candidate.ownerY ||
          (neighbor.ownerY === candidate.ownerY && neighbor.ownerX < candidate.ownerX))
      ) return false;
    }
  }
  return true;
}
