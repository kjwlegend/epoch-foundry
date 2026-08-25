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
  const grid = worldBounds
    ? createExplorationGrid(worldBounds, revealAreas)
    : null;
  return {
    worldBounds: worldBounds ? { ...worldBounds } : null,
    revealAreas,
    revision: explorationRevision(worldBounds, revealAreas),
    grid
  };
}

export function isWorldPositionRevealed(
  position: GridPosition,
  exploration: WorldExplorationSnapshot
): boolean {
  const grid = exploration.grid;
  if (grid) {
    if (position.x < grid.bounds.minX || position.x > grid.bounds.maxX ||
        position.y < grid.bounds.minY || position.y > grid.bounds.maxY) {
      return false;
    }
    const index = (position.y - grid.bounds.minY) * grid.width +
      position.x - grid.bounds.minX;
    return grid.revealedCells[index] === 1;
  }
  return exploration.revealAreas.some(({ bounds }) =>
    position.x >= bounds.minX && position.x <= bounds.maxX &&
    position.y >= bounds.minY && position.y <= bounds.maxY
  );
}

function createExplorationGrid(
  bounds: GridBounds,
  revealAreas: readonly WorldExplorationRevealArea[]
) {
  const width = bounds.maxX - bounds.minX + 1;
  const height = bounds.maxY - bounds.minY + 1;
  const revealedCells = new Uint8Array(width * height);
  for (const area of revealAreas) {
    const minX = Math.max(bounds.minX, area.bounds.minX);
    const maxX = Math.min(bounds.maxX, area.bounds.maxX);
    const minY = Math.max(bounds.minY, area.bounds.minY);
    const maxY = Math.min(bounds.maxY, area.bounds.maxY);
    for (let y = minY; y <= maxY; y += 1) {
      const rowStart = (y - bounds.minY) * width;
      revealedCells.fill(
        1,
        rowStart + minX - bounds.minX,
        rowStart + maxX - bounds.minX + 1
      );
    }
  }
  return {
    bounds: { ...bounds },
    width,
    height,
    revealedCells
  };
}

function explorationRevision(
  worldBounds: GridBounds | null,
  revealAreas: readonly WorldExplorationRevealArea[]
): string {
  let hash = 0x811c9dc5;
  const mixNumber = (value: number): void => {
    hash ^= value >>> 0;
    hash = Math.imul(hash, 0x01000193) >>> 0;
  };
  const mixText = (value: string): void => {
    for (let index = 0; index < value.length; index += 1) {
      mixNumber(value.charCodeAt(index));
    }
  };
  if (worldBounds) {
    mixNumber(worldBounds.minX);
    mixNumber(worldBounds.maxX);
    mixNumber(worldBounds.minY);
    mixNumber(worldBounds.maxY);
  }
  for (const area of revealAreas) {
    mixText(area.sourceBuildingId);
    mixNumber(area.anchor.x);
    mixNumber(area.anchor.y);
    mixNumber(area.bounds.minX);
    mixNumber(area.bounds.maxX);
    mixNumber(area.bounds.minY);
    mixNumber(area.bounds.maxY);
  }
  return hash.toString(16).padStart(8, "0");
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
