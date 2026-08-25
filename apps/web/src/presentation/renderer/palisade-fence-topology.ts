import type {
  BuildingSnapshot,
  GridPosition
} from "@fluxloom/sim";

export const PALISADE_FENCE_BUILDING_ID =
  "building.fireseed.palisade-fence" as const;

export const PALISADE_FENCE_CONNECTION = {
  north: 1,
  east: 2,
  south: 4,
  west: 8
} as const;

export type PalisadeFenceConnectionMask = number;

export interface PalisadeFenceTopologySegment {
  readonly position: GridPosition;
  readonly connectionMask: PalisadeFenceConnectionMask;
}

/**
 * Projects the visual fence network from authoritative building anchors.
 * Nothing is persisted: old saves and newly placed fences use the same
 * deterministic four-neighbour rule.
 */
export function projectPalisadeFenceTopology(
  buildings: readonly Pick<
    BuildingSnapshot,
    "buildingId" | "position"
  >[]
): ReadonlyMap<string, PalisadeFenceTopologySegment> {
  const positions = new Map<string, GridPosition>();
  for (const building of buildings) {
    if (building.buildingId !== PALISADE_FENCE_BUILDING_ID) continue;
    positions.set(gridKey(building.position), { ...building.position });
  }

  const topology = new Map<string, PalisadeFenceTopologySegment>();
  for (const position of positions.values()) {
    let connectionMask = 0;
    for (const neighbour of NEIGHBOURS) {
      if (!positions.has(gridKey({
        x: position.x + neighbour.dx,
        y: position.y + neighbour.dy
      }))) continue;
      connectionMask |= neighbour.mask;
    }
    topology.set(gridKey(position), {
      position: { ...position },
      connectionMask
    });
  }
  return topology;
}

export function hasPalisadeFenceConnection(
  segment: PalisadeFenceTopologySegment,
  connection: keyof typeof PALISADE_FENCE_CONNECTION
): boolean {
  return (
    segment.connectionMask & PALISADE_FENCE_CONNECTION[connection]
  ) !== 0;
}

const NEIGHBOURS = [
  { dx: 0, dy: -1, mask: PALISADE_FENCE_CONNECTION.north },
  { dx: 1, dy: 0, mask: PALISADE_FENCE_CONNECTION.east },
  { dx: 0, dy: 1, mask: PALISADE_FENCE_CONNECTION.south },
  { dx: -1, dy: 0, mask: PALISADE_FENCE_CONNECTION.west }
] as const;

function gridKey(position: GridPosition): string {
  return `${position.x}:${position.y}`;
}
