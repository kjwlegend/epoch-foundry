import {
  DIRECTION_VECTORS,
  type BuildingSnapshot,
  type Direction,
  type GridPosition
} from "@fluxloom/sim";

export type BeltOutputConnectionKind =
  | "none"
  | "belt"
  | "processor"
  | "splitter"
  | "hub"
  | "incompatible";

export type BeltRenderMode =
  | "cell-v0"
  | "continuous-v1";

export type BeltPathKind =
  | "straight"
  | "corner"
  | "merge"
  | "opposed";

export interface BeltTopologySegment {
  readonly position: GridPosition;
  readonly outputDirection: Direction;
  /**
   * Directions from this cell's center toward real upstream belt cells.
   * The array is always in cardinal order (north, east, south, west).
   */
  readonly incomingSides: readonly Direction[];
  readonly pathKind: BeltPathKind;
  readonly outputConnection: BeltOutputConnectionKind;
  readonly outputConnected: boolean;
}

export interface BeltExternalInputEdge {
  readonly targetPosition: GridPosition;
  /** Direction from the target belt center toward the emitting machine. */
  readonly incomingSide?: Direction;
  /**
   * Optional direct output seam for a non-building receiver. The source is a
   * belt cell and the target comes from the published physical receiver
   * endpoint; the renderer never infers a receiver from an anchor coordinate.
   */
  readonly sourcePosition?: GridPosition;
  readonly outputConnection?: BeltOutputConnectionKind;
}

type TopologyBuilding = Pick<
  BuildingSnapshot,
  "kind" | "position" | "direction"
>;
type CoordinateIndex<T> = Map<number, Map<number, T>>;

/**
 * Projects visual belt connectivity from actual directed neighbours.
 * Merely adjacent belts never form a visual connection.
 */
export function projectBeltTopology(
  buildings: readonly TopologyBuilding[],
  externalInputs: readonly BeltExternalInputEdge[] = []
): ReadonlyMap<string, BeltTopologySegment> {
  const buildingAt: CoordinateIndex<TopologyBuilding> =
    new Map();
  for (const building of buildings) {
    const key = gridKey(building.position);
    if (valueAt(buildingAt, building.position)) {
      throw new Error(
        `Duplicate building position in belt topology: ${key}`
      );
    }
    setValueAt(buildingAt, building.position, building);
  }

  const incomingMaskByTarget: CoordinateIndex<number> =
    new Map();
  const externalOutputBySource: CoordinateIndex<BeltExternalInputEdge> =
    new Map();
  for (const building of buildings) {
    if (building.kind !== "belt") continue;
    const output = offsetInDirection(
      building.position,
      building.direction
    );
    if (valueAt(buildingAt, output)?.kind !== "belt") {
      continue;
    }
    const incomingSide = oppositeDirection(
      building.direction
    );
    const mask =
      valueAt(incomingMaskByTarget, output) ?? 0;
    setValueAt(
      incomingMaskByTarget,
      output,
      mask | (1 << incomingSide)
    );
  }
  for (const edge of externalInputs) {
    if (edge.incomingSide !== undefined) {
      if (
        valueAt(buildingAt, edge.targetPosition)?.kind !== "belt"
      ) {
        continue;
      }
      const mask =
        valueAt(
          incomingMaskByTarget,
          edge.targetPosition
        ) ?? 0;
      setValueAt(
        incomingMaskByTarget,
        edge.targetPosition,
        mask | (1 << edge.incomingSide)
      );
    }
    if (edge.sourcePosition && edge.outputConnection) {
      setValueAt(
        externalOutputBySource,
        edge.sourcePosition,
        edge
      );
    }
  }

  const result = new Map<string, BeltTopologySegment>();
  for (const building of buildings) {
    if (building.kind !== "belt") continue;
    const key = gridKey(building.position);
    const incomingSides = directionsFromMask(
      valueAt(
        incomingMaskByTarget,
        building.position
      ) ?? 0
    );
    const outputPosition = offsetInDirection(
      building.position,
      building.direction
    );
    const externalOutput = valueAt(
      externalOutputBySource,
      building.position
    );
    const outputConnection = outputConnectionKind(
      building.position,
      outputPosition,
      valueAt(buildingAt, outputPosition),
      externalOutput
    );
    result.set(
      key,
      {
        position: { ...building.position },
        outputDirection: building.direction,
        incomingSides,
        pathKind: pathKind(
          incomingSides,
          building.direction
        ),
        outputConnection,
        outputConnected:
          outputConnection !== "none" &&
          outputConnection !== "incompatible"
      }
    );
  }
  return result;
}

export function beltTopologyAt(
  topology: ReadonlyMap<string, BeltTopologySegment>,
  position: GridPosition
): BeltTopologySegment | null {
  return topology.get(gridKey(position)) ?? null;
}

export function beltDisplayInputSide(
  segment: BeltTopologySegment
): Direction | null {
  if (segment.incomingSides.length === 0) {
    return oppositeDirection(segment.outputDirection);
  }
  if (segment.incomingSides.length === 1) {
    return segment.incomingSides[0] ?? null;
  }
  return null;
}

export function oppositeDirection(
  direction: Direction
): Direction {
  return ((direction + 2) % 4) as Direction;
}

function pathKind(
  incomingSides: readonly Direction[],
  outputDirection: Direction
): BeltPathKind {
  if (incomingSides.length > 1) return "merge";
  const input =
    incomingSides[0] ?? oppositeDirection(outputDirection);
  if (input === outputDirection) return "opposed";
  return input === oppositeDirection(outputDirection)
    ? "straight"
    : "corner";
}

function outputConnectionKind(
  sourcePosition: GridPosition,
  outputPosition: GridPosition,
  target: TopologyBuilding | undefined,
  externalOutput: BeltExternalInputEdge | undefined
): BeltOutputConnectionKind {
  if (
    externalOutput?.outputConnection &&
    externalOutput.targetPosition &&
    samePosition(outputPosition, externalOutput.targetPosition)
  ) {
    return externalOutput.outputConnection;
  }
  if (!target) return "none";
  if (target.kind === "belt") return "belt";
  if (
    (target.kind === "tuner" ||
      target.kind === "splitter") &&
    !entersReceiverFromBack(sourcePosition, target)
  ) {
    return "incompatible";
  }
  if (target.kind === "tuner") return "processor";
  if (target.kind === "splitter") return "splitter";
  return "incompatible";
}

function entersReceiverFromBack(
  sourcePosition: GridPosition,
  target: TopologyBuilding
): boolean {
  const facing = DIRECTION_VECTORS[target.direction];
  return (
    sourcePosition.x === target.position.x - facing.x &&
    sourcePosition.y === target.position.y - facing.y
  );
}

function offsetInDirection(
  position: GridPosition,
  direction: Direction
): GridPosition {
  const vector = DIRECTION_VECTORS[direction];
  return {
    x: position.x + vector.x,
    y: position.y + vector.y
  };
}

function samePosition(
  left: GridPosition,
  right: GridPosition
): boolean {
  return left.x === right.x && left.y === right.y;
}

function gridKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}

function valueAt<T>(
  index: CoordinateIndex<T>,
  position: GridPosition
): T | undefined {
  return index.get(position.x)?.get(position.y);
}

function setValueAt<T>(
  index: CoordinateIndex<T>,
  position: GridPosition,
  value: T
): void {
  let column = index.get(position.x);
  if (!column) {
    column = new Map();
    index.set(position.x, column);
  }
  column.set(position.y, value);
}

function directionsFromMask(
  mask: number
): readonly Direction[] {
  const directions: Direction[] = [];
  for (let value = 0; value < 4; value += 1) {
    const direction = value as Direction;
    if ((mask & (1 << direction)) !== 0) {
      directions.push(direction);
    }
  }
  return directions;
}
