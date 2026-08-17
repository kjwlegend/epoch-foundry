import type {
  BuildingSnapshot,
  ItemState
} from "@fluxloom/sim";

export function currentBuildingOutput(
  building: BuildingSnapshot
): ItemState | null {
  if (building.kind === "passive") return null;
  if (building.kind === "extractor") return building.outputQueue[0] ?? null;
  if (building.kind === "splitter-four-phase") {
    const preferred = building.nextPreferredInputPortId === "input.left"
      ? building.inputLeftItem
      : building.inputRightItem;
    const other = building.nextPreferredInputPortId === "input.left"
      ? building.inputRightItem
      : building.inputLeftItem;
    return preferred ?? other;
  }
  return building.item;
}
