import type {
  GridBounds,
  ResourceNodeSnapshot
} from "@fluxloom/sim";
import type { VisibleCells } from "../camera/world-camera";
import {
  RESOURCE_GROUND_HALO_CELLS
} from "./resource-ground-model";

/**
 * Expands the actual camera window for read-only presentation projections.
 * Terrain/resource transitions and edge topology may consume the halo, while
 * visible object layers must continue to cull against the original window.
 */
export function worldSnapshotQueryBounds(
  visible: VisibleCells
): GridBounds {
  return {
    minX: visible.minX - RESOURCE_GROUND_HALO_CELLS,
    maxX: visible.maxX + RESOURCE_GROUND_HALO_CELLS,
    minY: visible.minY - RESOURCE_GROUND_HALO_CELLS,
    maxY: visible.maxY + RESOURCE_GROUND_HALO_CELLS
  };
}

export function resourceNodesInVisibleCells(
  resourceNodes: readonly ResourceNodeSnapshot[],
  visible: VisibleCells
): readonly ResourceNodeSnapshot[] {
  return resourceNodes.filter(({ position }) =>
    position.x >= visible.minX &&
    position.x <= visible.maxX &&
    position.y >= visible.minY &&
    position.y <= visible.maxY
  );
}
