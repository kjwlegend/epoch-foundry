import type {
  BuildingState,
  GridPosition,
  ItemState,
  Simulation
} from "../../src";

export function outputItemOf(
  building: BuildingState | null | undefined
): ItemState | null {
  if (!building) return null;
  if (building.kind === "extractor") {
    return building.outputQueue[0] ?? null;
  }
  if (building.kind === "splitter-four-phase") {
    return building.inputLeftItem ?? building.inputRightItem;
  }
  return building.item;
}

export function outputItemAt(
  simulation: Simulation,
  position: GridPosition
): ItemState | null {
  return outputItemOf(simulation.getBuilding(position));
}
