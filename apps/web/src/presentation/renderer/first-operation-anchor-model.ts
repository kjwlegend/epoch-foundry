import type {
  BuildingSnapshot,
  Direction,
  GridPosition
} from "@fluxloom/sim";
import { CELL_SIZE } from "../camera/world-camera";
import { directionVector } from "./machine-geometry-drawing";

export interface FirstOperationAnchorPlacement {
  readonly receiverCell: GridPosition;
  readonly worldEdge: {
    readonly x: number;
    readonly y: number;
  };
  readonly rotation: number;
}

export function resolveFirstOperationAnchor(
  buildings: readonly BuildingSnapshot[],
  selectedPosition: GridPosition | null,
  candidateArt: boolean
): FirstOperationAnchorPlacement | null {
  if (!candidateArt || !selectedPosition) return null;
  const selected = buildings.find(
    (building) =>
      building.position.x === selectedPosition.x &&
      building.position.y === selectedPosition.y
  );
  if (
    !selected ||
    selected.kind !== "extractor" ||
    selected.diagnostic.state !== "blocked-output"
  ) {
    return null;
  }
  return firstOperationAnchorPlacement(
    selected.position,
    selected.direction
  );
}

export function firstOperationAnchorPlacement(
  machinePosition: GridPosition,
  direction: Direction
): FirstOperationAnchorPlacement {
  const [dx, dy] = directionVector(direction);
  const receiverCell = {
    x: machinePosition.x + dx,
    y: machinePosition.y + dy
  };
  const sideX = dy;
  const sideY = -dx;
  return {
    receiverCell,
    worldEdge: {
      x: receiverCell.x * CELL_SIZE + sideX * CELL_SIZE / 2,
      y: receiverCell.y * CELL_SIZE + sideY * CELL_SIZE / 2
    },
    rotation: Math.atan2(sideX, -sideY)
  };
}

export function inverseWorldZoom(zoom: number): number {
  return Number.isFinite(zoom) && zoom > 0 ? 1 / zoom : 1;
}
