import type {
  BuildingState,
  ItemState
} from "./simulation-model";
import { isBufferedTuner } from "./buffered-processor-state";

export function peekBuildingOutput(
  building: BuildingState
): ItemState | null {
  if (building.kind === "passive") return null;
  if (building.kind === "splitter-four-phase") {
    const preferred = building.nextPreferredInputPortId === "input.left"
      ? building.inputLeftItem
      : building.inputRightItem;
    const other = building.nextPreferredInputPortId === "input.left"
      ? building.inputRightItem
      : building.inputLeftItem;
    return preferred ?? other;
  }
  if (building.kind === "extractor") {
    return building.outputQueue[0] ?? null;
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    return building.outputQueue[0] ?? null;
  }
  return building.item;
}

export function removeBuildingOutput(
  building: BuildingState
): ItemState | null {
  if (building.kind === "passive") return null;
  if (building.kind === "splitter-four-phase") {
    throw new Error(
      "Four-phase splitter output removal requires an explicit input port"
    );
  }
  if (building.kind === "extractor") {
    return building.outputQueue.shift() ?? null;
  }
  if (building.kind === "tuner" && isBufferedTuner(building)) {
    return building.outputQueue.shift() ?? null;
  }
  const item = building.item;
  building.item = null;
  return item;
}
