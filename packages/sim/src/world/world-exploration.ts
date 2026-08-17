import type {
  BuildingDefinitionId,
  BuildingState,
  GridBounds,
  GridPosition,
  SimBuildingDefinition,
  WorldExplorationRevealArea,
  WorldExplorationSnapshot
} from "../domain/simulation-model";

const HEADQUARTERS_ANCHOR = Object.freeze({ x: 0, y: 0 });

export function projectWorldExploration(
  definitions: readonly SimBuildingDefinition[],
  buildings: readonly BuildingState[],
  worldBounds: GridBounds | null
): WorldExplorationSnapshot {
  const definitionById = new Map(
    definitions.map((definition) => [definition.id, definition] as const)
  );
  const revealAreas: WorldExplorationRevealArea[] = [];
  const headquarters = definitions.find(
    (definition) => definition.runtimeKind === "hub"
  );
  if (headquarters?.explorationRevealRadiusCells) {
    revealAreas.push(revealArea(
      headquarters.id,
      HEADQUARTERS_ANCHOR,
      headquarters.explorationRevealRadiusCells,
      worldBounds
    ));
  }
  for (const building of buildings) {
    const definition = definitionById.get(building.buildingId);
    if (!definition?.explorationRevealRadiusCells) continue;
    revealAreas.push(revealArea(
      definition.id,
      building.position,
      definition.explorationRevealRadiusCells,
      worldBounds
    ));
  }
  revealAreas.sort(compareRevealAreas);
  return {
    worldBounds: worldBounds ? { ...worldBounds } : null,
    revealAreas
  };
}

export function isWorldPositionRevealed(
  position: GridPosition,
  exploration: WorldExplorationSnapshot
): boolean {
  return exploration.revealAreas.some(({ bounds }) =>
    position.x >= bounds.minX && position.x <= bounds.maxX &&
    position.y >= bounds.minY && position.y <= bounds.maxY
  );
}

function revealArea(
  sourceBuildingId: BuildingDefinitionId,
  anchor: GridPosition,
  radius: number,
  worldBounds: GridBounds | null
): WorldExplorationRevealArea {
  const raw = {
    minX: anchor.x - radius,
    maxX: anchor.x + radius,
    minY: anchor.y - radius,
    maxY: anchor.y + radius
  };
  return {
    sourceBuildingId,
    anchor: { ...anchor },
    bounds: worldBounds ? {
      minX: Math.max(raw.minX, worldBounds.minX),
      maxX: Math.min(raw.maxX, worldBounds.maxX),
      minY: Math.max(raw.minY, worldBounds.minY),
      maxY: Math.min(raw.maxY, worldBounds.maxY)
    } : raw
  };
}

function compareRevealAreas(
  left: WorldExplorationRevealArea,
  right: WorldExplorationRevealArea
): number {
  return left.anchor.y - right.anchor.y ||
    left.anchor.x - right.anchor.x ||
    (left.sourceBuildingId < right.sourceBuildingId
      ? -1
      : left.sourceBuildingId > right.sourceBuildingId ? 1 : 0);
}
