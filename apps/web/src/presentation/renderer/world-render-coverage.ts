import type { GridBounds } from "@fluxloom/sim";
import type { VisibleCells } from "../camera/world-camera";

export const WORLD_RENDER_OVERSCAN_CELLS = 3;
export const WORLD_STRUCTURE_OVERSCAN_CELLS = 4;

export function expandedWorldRenderCoverage(
  visible: VisibleCells,
  overscan = WORLD_RENDER_OVERSCAN_CELLS
): VisibleCells {
  if (!Number.isSafeInteger(overscan) || overscan < 0) {
    throw new Error("World render overscan must be a non-negative integer");
  }
  return {
    minX: visible.minX - overscan,
    maxX: visible.maxX + overscan,
    minY: visible.minY - overscan,
    maxY: visible.maxY + overscan
  };
}

/**
 * Restricts presentation work to authoritative playable cells. A camera may
 * travel far enough to show the edge, but terrain/grid projection must not
 * turn cells outside the scenario into an apparently playable world.
 */
export function clipWorldRenderCoverage(
  coverage: VisibleCells,
  playableBounds: GridBounds | null
): VisibleCells | null {
  if (!playableBounds) return null;
  const clipped = {
    minX: Math.max(coverage.minX, playableBounds.minX),
    maxX: Math.min(coverage.maxX, playableBounds.maxX),
    minY: Math.max(coverage.minY, playableBounds.minY),
    maxY: Math.min(coverage.maxY, playableBounds.maxY)
  };
  return clipped.minX <= clipped.maxX && clipped.minY <= clipped.maxY
    ? clipped
    : null;
}

export function worldRenderCoverageContains(
  coverage: VisibleCells,
  visible: VisibleCells
): boolean {
  return (
    coverage.minX <= visible.minX &&
    coverage.maxX >= visible.maxX &&
    coverage.minY <= visible.minY &&
    coverage.maxY >= visible.maxY
  );
}

export function worldCacheTextureResolution(zoom: number): number {
  if (!Number.isFinite(zoom) || zoom <= 0) {
    throw new Error("World cache zoom must be positive and finite");
  }
  return Math.max(0.5, Math.min(1, zoom));
}
