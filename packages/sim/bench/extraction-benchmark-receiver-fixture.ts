import {
  ITEM_PROGRESS_MAX,
  type BuildingOperatingState,
  type BuildingState,
  type Direction,
  type GridPosition,
  type ItemId,
  type SavedBuildingRuntimeState
} from "../src";

export function createFullReceiverBelt(
  position: GridPosition,
  direction: Direction,
  id: number,
  itemId: ItemId
): BuildingState {
  return {
    buildingId: "building.belt",
    kind: "belt",
    position: { ...position },
    direction,
    item: {
      id,
      itemId,
      progress: ITEM_PROGRESS_MAX
    }
  };
}

export function createReceiverRuntime(
  position: GridPosition,
  operatingState: BuildingOperatingState,
  reason: "target-full" | "no-receiver",
  otherPosition: GridPosition | null
): SavedBuildingRuntimeState {
  return {
    position: { ...position },
    blockedTicks: 0,
    operatingState,
    stateSinceTick: 0,
    lastRejection: {
      reason,
      tick: 0,
      otherPosition: otherPosition
        ? { ...otherPosition }
        : null
    },
    outputTicks: []
  };
}
