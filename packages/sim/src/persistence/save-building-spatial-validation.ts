import { resolveBuildingSpatialLayout } from "../domain/building-spatial-layout";
import type {
  BuildingState,
  GridPosition
} from "../domain/simulation-model";
import {
  deriveHubSpatialAuthority,
  isHubFootprintPosition,
  isPositionInsideBounds
} from "../domain/hub-spatial-authority";
import {
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import {
  positionKey,
} from "../world/world-query";

/**
 * Validates geometry derived from current content rather than persisting it.
 * `occupiedCellOwners` is separate from the anchor set used by runtime state.
 */
export function validateSavedBuildingSpatialLayout(
  building: BuildingState,
  compiledContent: CompiledSimulationContent,
  occupiedCellOwners: Map<string, string>,
  bounds: { readonly minX: number; readonly maxX: number; readonly minY: number; readonly maxY: number } | null = null
): readonly GridPosition[] {
  const anchorKey = positionKey(building.position);
  const definition = requireSimBuildingDefinition(
    compiledContent,
    building.buildingId,
    `save.buildings[${anchorKey}].buildingId`
  );
  const resolved = resolveBuildingSpatialLayout(
    definition,
    building.position,
    building.direction
  );
  if (!resolved.ok) {
    throw new Error(
      `save.buildings[${anchorKey}].position/direction resolves unsafe coordinate ${positionKey(
        resolved.position
      )}`
    );
  }

  const hub = deriveHubSpatialAuthority(compiledContent);

  for (const cell of resolved.layout.footprint) {
    const cellKey = positionKey(cell);
    if (isHubFootprintPosition(cell, hub)) {
      throw new Error(
        `save.buildings[${anchorKey}].footprint overlaps hub at ${cellKey}`
      );
    }
    if (bounds && !isPositionInsideBounds(cell, bounds)) {
      throw new Error(
        `save.buildings[${anchorKey}].footprint is outside scenario bounds at ${cellKey}`
      );
    }
    const owner = occupiedCellOwners.get(cellKey);
    if (owner) {
      throw new Error(
        `save.buildings[${anchorKey}].footprint overlaps ${owner} at ${cellKey}`
      );
    }
  }
  for (const cell of resolved.layout.footprint) {
    occupiedCellOwners.set(positionKey(cell), anchorKey);
  }
  if (bounds) {
    for (const port of resolved.layout.portTargets) {
      if (!isPositionInsideBounds(port.position, bounds)) {
        throw new Error(
          `save.buildings[${anchorKey}].port ${port.portId} is outside scenario bounds at ${positionKey(port.position)}`
        );
      }
    }
  }
  return resolved.layout.footprint;
}
