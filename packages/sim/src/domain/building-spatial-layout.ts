import type {
  Direction,
  GridOffset,
  GridPosition,
  RelativePortDefinition,
  SimBuildingDefinition
} from "./simulation-model";
import { DIRECTION_VECTORS } from "./simulation-model";

export interface ResolvedBuildingSpatialLayout {
  readonly anchor: GridPosition;
  readonly direction: Direction;
  readonly footprint: readonly GridPosition[];
  readonly portTargets: readonly ResolvedBuildingPortTarget[];
  /**
   * Compatibility projection for the existing linear presentation path.
   * It is null for definitions with zero or multiple output ports.
   */
  readonly outputTarget: GridPosition | null;
}

export interface ResolvedBuildingPortTarget {
  readonly portId: string;
  readonly kind: RelativePortDefinition["kind"];
  readonly side: RelativePortDefinition["side"];
  readonly position: GridPosition;
}

export type BuildingSpatialLayoutResult =
  | {
      readonly ok: true;
      readonly layout: ResolvedBuildingSpatialLayout;
    }
  | {
      readonly ok: false;
      readonly reason: "unsafe-coordinate";
      readonly position: GridPosition;
    };

export function resolveGridOffset(
  anchor: GridPosition,
  direction: Direction,
  offset: GridOffset
): GridPosition {
  const forward = DIRECTION_VECTORS[direction];
  const right =
    DIRECTION_VECTORS[((direction + 1) % 4) as Direction];
  return {
    x: canonicalGridCoordinate(
      anchor.x +
      offset.right * right.x -
      offset.back * forward.x
    ),
    y: canonicalGridCoordinate(
      anchor.y +
      offset.right * right.y -
      offset.back * forward.y
    )
  };
}

export function resolveBuildingFootprint(
  definition: Pick<SimBuildingDefinition, "footprint">,
  anchor: GridPosition,
  direction: Direction
): readonly GridPosition[] {
  return definition.footprint.map((offset) =>
    resolveGridOffset(anchor, direction, offset)
  );
}

export function findRelativeOutputPort(
  definition: Pick<SimBuildingDefinition, "ports">
): RelativePortDefinition | null {
  const outputs = definition.ports.filter(
    (port) => port.kind === "output"
  );
  return outputs.length === 1 ? outputs[0] ?? null : null;
}

export function resolveBuildingOutputTarget(
  definition: Pick<SimBuildingDefinition, "ports">,
  anchor: GridPosition,
  direction: Direction
): GridPosition | null {
  const output = findRelativeOutputPort(definition);
  return output
    ? resolveGridOffset(anchor, direction, output.offset)
    : null;
}

export function resolveBuildingPortTargets(
  definition: Pick<SimBuildingDefinition, "ports">,
  anchor: GridPosition,
  direction: Direction
): readonly ResolvedBuildingPortTarget[] {
  return definition.ports.map((port) => ({
    portId: port.id,
    kind: port.kind,
    side: port.side,
    position: resolveGridOffset(anchor, direction, port.offset)
  }));
}

export function resolveBuildingPortSourceCell(
  definition: Pick<SimBuildingDefinition, "footprint" | "ports">,
  anchor: GridPosition,
  direction: Direction,
  portId: string
): GridPosition | null {
  const port = resolveBuildingPortTargets(
    definition,
    anchor,
    direction
  ).find((candidate) => candidate.portId === portId);
  if (!port) return null;
  const adjacent = resolveBuildingFootprint(
    definition,
    anchor,
    direction
  ).filter(
    (cell) =>
      Math.abs(cell.x - port.position.x) +
        Math.abs(cell.y - port.position.y) === 1
  );
  return adjacent.length === 1 ? adjacent[0] ?? null : null;
}

export function resolveBuildingSpatialLayout(
  definition: Pick<SimBuildingDefinition, "footprint" | "ports">,
  anchor: GridPosition,
  direction: Direction
): BuildingSpatialLayoutResult {
  if (!isSafeGridPosition(anchor)) {
    return {
      ok: false,
      reason: "unsafe-coordinate",
      position: { ...anchor }
    };
  }
  const canonicalAnchor = canonicalGridPosition(anchor);

  const footprint = resolveBuildingFootprint(
    definition,
    canonicalAnchor,
    direction
  );
  for (const position of footprint) {
    if (!isSafeGridPosition(position)) {
      return {
        ok: false,
        reason: "unsafe-coordinate",
        position
      };
    }
  }

  const portTargets = resolveBuildingPortTargets(
    definition,
    canonicalAnchor,
    direction
  );
  for (const portTarget of portTargets) {
    if (!isSafeGridPosition(portTarget.position)) {
      return {
        ok: false,
        reason: "unsafe-coordinate",
        position: portTarget.position
      };
    }
  }

  const outputTarget = resolveBuildingOutputTarget(
    definition,
    canonicalAnchor,
    direction
  );

  return {
    ok: true,
    layout: {
      anchor: canonicalAnchor,
      direction,
      footprint,
      portTargets,
      outputTarget
    }
  };
}

function isSafeGridPosition(position: GridPosition): boolean {
  return (
    Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y)
  );
}

function canonicalGridPosition(
  position: GridPosition
): GridPosition {
  return {
    x: canonicalGridCoordinate(position.x),
    y: canonicalGridCoordinate(position.y)
  };
}

function canonicalGridCoordinate(value: number): number {
  return value === 0 ? 0 : value;
}
