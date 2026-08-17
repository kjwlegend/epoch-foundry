import type { GridPosition } from "@fluxloom/sim";
import type {
  LocalFlowDiagnostic,
  LocalFlowSlotIndex
} from "../../application/inspection/local-flow-diagnostic";

export interface InspectionLocatorState {
  readonly slotIndex: LocalFlowSlotIndex;
  readonly selectedPosition: GridPosition;
  readonly targetPosition: GridPosition;
}

export function createInspectionLocatorState(
  slotIndex: LocalFlowSlotIndex,
  selectedPosition: GridPosition,
  targetPosition: GridPosition
): InspectionLocatorState {
  return {
    slotIndex,
    selectedPosition: { ...selectedPosition },
    targetPosition: { ...targetPosition }
  };
}

export function isInspectionLocatorCurrent(
  locator: InspectionLocatorState | null,
  selectedPosition: GridPosition | null,
  diagnostic: LocalFlowDiagnostic | null
): boolean {
  if (!locator || !selectedPosition || !diagnostic) return false;
  const currentTarget =
    diagnostic.slots[locator.slotIndex].position;
  return (
    sameCell(locator.selectedPosition, selectedPosition) &&
    currentTarget !== null &&
    sameCell(currentTarget, locator.targetPosition)
  );
}

function sameCell(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
