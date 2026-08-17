import {
  type BuildingState,
  type GridPosition
} from "./simulation-model";
import { isBufferedTuner } from "./buffered-processor-state";

export function normalizePosition(position: GridPosition): GridPosition {
  if (
    !Number.isSafeInteger(position.x) ||
    !Number.isSafeInteger(position.y)
  ) {
    throw new Error(
      "Grid positions must use safe integer coordinates"
    );
  }
  return {
    x: canonicalGridCoordinate(position.x),
    y: canonicalGridCoordinate(position.y)
  };
}

export function cloneBuilding(building: BuildingState): BuildingState {
  const base = {
    buildingId: building.buildingId,
    kind: building.kind,
    position: { ...building.position },
    direction: building.direction
  };

  if (building.kind === "extractor") {
    return {
      ...base,
      kind: "extractor",
      sourceStates: building.sourceStates.map((source) => ({
        position: { ...source.position },
        cycleTicks: source.cycleTicks
      })),
      outputQueue: building.outputQueue.map((item) => ({
        ...item
      }))
    };
  }
  if (building.kind === "tuner") {
    if (isBufferedTuner(building)) {
      return {
        ...base,
        kind: "tuner",
        item: null,
        processingTicks: building.processingTicks,
        selectedRecipeId: building.selectedRecipeId,
        activeRecipeId: building.activeRecipeId,
        inputBuffer: building.inputBuffer.map((item) => ({ ...item })),
        activeInputItems: building.activeInputItems.map((item) => ({ ...item })),
        outputQueue: building.outputQueue.map((item) => ({ ...item }))
      };
    }
    return {
      ...base,
      kind: "tuner",
      item: building.item ? { ...building.item } : null,
      processingTicks: building.processingTicks
    };
  }
  if (building.kind === "splitter") {
    return {
      ...base,
      kind: "splitter",
      item: building.item ? { ...building.item } : null,
      nextOutputPortId: building.nextOutputPortId
    };
  }
  if (building.kind === "splitter-four-phase") {
    return {
      ...base,
      kind: "splitter-four-phase",
      inputLeftItem: building.inputLeftItem
        ? { ...building.inputLeftItem }
        : null,
      inputRightItem: building.inputRightItem
        ? { ...building.inputRightItem }
        : null,
      nextPreferredInputPortId:
        building.nextPreferredInputPortId,
      distributionPhaseIndex: building.distributionPhaseIndex
    };
  }
  if (building.kind === "passive") {
    return {
      ...base,
      kind: "passive",
      item: null
    };
  }
  return {
    ...base,
    kind: "belt",
    item: building.item ? { ...building.item } : null
  };
}

function canonicalGridCoordinate(value: number): number {
  return value === 0 ? 0 : value;
}
