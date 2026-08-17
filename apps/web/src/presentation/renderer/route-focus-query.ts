import {
  HUB_POSITION,
  type BuildingOperatingState,
  type BuildingSnapshot,
  type GridPosition
} from "@fluxloom/sim";
import {
  buildingSpatialRenderModel,
  type BuildingRenderCatalog
} from "./building-spatial-render-model";

const HUB_KEY = positionKey(HUB_POSITION);

export interface FocusedRouteConnection {
  readonly from: GridPosition;
  readonly to: GridPosition;
  readonly sourcePortId: string;
  readonly sourceState: BuildingOperatingState;
  readonly targetPresent: boolean;
  readonly reachesHub: boolean;
}

export interface FocusedRoute {
  readonly positions: readonly GridPosition[];
  readonly connections: readonly FocusedRouteConnection[];
  readonly includesHub: boolean;
}

export function queryFocusedRoute(
  buildings: readonly BuildingSnapshot[],
  selectedPosition: GridPosition | null,
  catalog: BuildingRenderCatalog
): FocusedRoute | null {
  if (!selectedPosition) return null;

  const buildingsByKey = new Map<string, BuildingSnapshot>();
  const anchorByOccupiedCell = new Map<string, string>();
  const outgoing: {
    readonly sourceKey: string;
    readonly targetKey: string;
    readonly targetPosition: GridPosition;
    readonly sourcePortId: string;
    readonly source: BuildingSnapshot;
  }[] = [];
  const neighbors = new Map<string, Set<string>>();

  for (const building of buildings) {
    const sourceKey = positionKey(building.position);
    buildingsByKey.set(sourceKey, building);
    const spatial = buildingSpatialRenderModel(
      building,
      catalog
    );
    for (const occupied of spatial.footprint) {
      anchorByOccupiedCell.set(positionKey(occupied), sourceKey);
    }
  }

  for (const building of buildings) {
    const sourceKey = positionKey(building.position);
    const spatial = buildingSpatialRenderModel(
      building,
      catalog
    );
    for (const port of spatial.portTargets) {
      if (port.kind !== "output") continue;
      const positionTargetKey = positionKey(port.position);
      const targetKey =
        positionTargetKey === HUB_KEY
          ? HUB_KEY
          : anchorByOccupiedCell.get(positionTargetKey) ??
            positionTargetKey;
      outgoing.push({
        sourceKey,
        targetKey,
        targetPosition: port.position,
        sourcePortId: port.portId,
        source: building
      });
      if (
        buildingsByKey.has(targetKey) ||
        targetKey === HUB_KEY
      ) {
        connect(neighbors, sourceKey, targetKey);
      }
    }
  }

  const selectedPositionKey = positionKey(selectedPosition);
  const selectedKey =
    selectedPositionKey === HUB_KEY
      ? HUB_KEY
      : anchorByOccupiedCell.get(selectedPositionKey) ??
        selectedPositionKey;
  if (
    selectedKey !== HUB_KEY &&
    !buildingsByKey.has(selectedKey)
  ) {
    return null;
  }

  const visited = new Set<string>([selectedKey]);
  const queue = [selectedKey];
  while (queue.length > 0) {
    const current = queue.shift();
    if (!current) break;
    for (const neighbor of neighbors.get(current) ?? []) {
      if (visited.has(neighbor)) continue;
      visited.add(neighbor);
      queue.push(neighbor);
    }
  }

  const positions = buildings
    .filter((building) =>
      visited.has(positionKey(building.position))
    )
    .map((building) => ({ ...building.position }));
  const connections: FocusedRouteConnection[] = [];

  for (const edge of outgoing) {
    const sourceKey = edge.sourceKey;
    if (!visited.has(sourceKey)) continue;
    const targetPresent =
      buildingsByKey.has(edge.targetKey) ||
      edge.targetKey === HUB_KEY;
    if (targetPresent && !visited.has(edge.targetKey)) continue;
    connections.push({
      from: { ...edge.source.position },
      sourcePortId: edge.sourcePortId,
      to: edge.targetPosition,
      sourceState: edge.source.diagnostic.state,
      targetPresent,
      reachesHub: edge.targetKey === HUB_KEY
    });
  }

  return {
    positions,
    connections,
    includesHub: visited.has(HUB_KEY)
  };
}

function connect(
  neighbors: Map<string, Set<string>>,
  first: string,
  second: string
): void {
  addNeighbor(neighbors, first, second);
  addNeighbor(neighbors, second, first);
}

function addNeighbor(
  neighbors: Map<string, Set<string>>,
  from: string,
  to: string
): void {
  const current = neighbors.get(from);
  if (current) current.add(to);
  else neighbors.set(from, new Set([to]));
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}
