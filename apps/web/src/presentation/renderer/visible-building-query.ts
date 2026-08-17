import type { VisibleCells } from "../camera/world-camera";

interface Positioned {
  readonly position: {
    readonly x: number;
    readonly y: number;
  };
}

interface VisibilityProjection<T> {
  readonly occupiedCells: (
    value: T
  ) => readonly Positioned["position"][];
  readonly maximumAnchorReach: number;
}

/**
 * Returns the visible subset of a y-then-x ordered building snapshot without
 * scanning rows that are outside the camera bounds.
 */
export function queryVisibleBuildings<T extends Positioned>(
  orderedBuildings: readonly T[],
  visible: VisibleCells,
  projection?: VisibilityProjection<T>
): readonly T[] {
  const reach = projection?.maximumAnchorReach ?? 0;
  const start = firstBuildingAtOrBelowY(
    orderedBuildings,
    visible.minY - reach
  );
  const result: T[] = [];

  for (let index = start; index < orderedBuildings.length; index += 1) {
    const building = orderedBuildings[index];
    if (!building) break;
    if (building.position.y > visible.maxY + reach) break;
    const occupiedCells = projection
      ? projection.occupiedCells(building)
      : [building.position];
    if (occupiedCells.some((position) =>
      isVisible(position, visible)
    )) {
      result.push(building);
    }
  }

  return result;
}

function isVisible(
  position: Positioned["position"],
  visible: VisibleCells
): boolean {
  return (
    position.x >= visible.minX &&
    position.x <= visible.maxX &&
    position.y >= visible.minY &&
    position.y <= visible.maxY
  );
}

function firstBuildingAtOrBelowY<T extends Positioned>(
  orderedBuildings: readonly T[],
  minimumY: number
): number {
  let low = 0;
  let high = orderedBuildings.length;

  while (low < high) {
    const middle = low + Math.floor((high - low) / 2);
    const building = orderedBuildings[middle];
    if (!building) {
      high = middle;
    } else if (building.position.y < minimumY) {
      low = middle + 1;
    } else {
      high = middle;
    }
  }

  return low;
}
