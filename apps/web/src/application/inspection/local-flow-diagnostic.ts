import type {
  GridPosition
} from "@fluxloom/sim";
import {
  buildingSlot,
  projectEdge,
  projectNextEdge,
  type LocalFlowSimulation
} from "./local-flow-edge-projection";
import {
  selectFirstLocalFlowFailure
} from "./local-flow-first-failure";
import type {
  LocalFlowDiagnostic
} from "./local-flow-model";

export type {
  LocalFlowConnection,
  LocalFlowConnectionReason,
  LocalFlowConnectionStatus,
  LocalFlowDiagnostic,
  LocalFlowEntity,
  LocalFlowFailure,
  LocalFlowFailureReason,
  LocalFlowSlot,
  LocalFlowSlotIndex
} from "./local-flow-model";

export function projectLocalFlowDiagnostic(
  simulation: LocalFlowSimulation,
  selectedPosition: GridPosition | null
): LocalFlowDiagnostic | null {
  if (!selectedPosition) return null;
  const selected = simulation.buildingSnapshot(
    selectedPosition
  );
  if (!selected) return null;

  const edgeA = projectEdge(simulation, selected);
  const edgeB = projectNextEdge(
    simulation,
    edgeA.targetSlot,
    edgeA.targetBuilding
  );

  return {
    slots: [
      buildingSlot(selected),
      edgeA.targetSlot,
      edgeB.targetSlot
    ],
    connections: [edgeA.connection, edgeB.connection],
    firstFailure: selectFirstLocalFlowFailure(
      selected,
      edgeA.inspection,
      edgeA.targetSlot,
      edgeA.targetBuilding,
      edgeB.inspection,
      edgeB.targetSlot,
      edgeB.targetBuilding
    )
  };
}

export function localFlowPositions(
  diagnostic: LocalFlowDiagnostic | null
): readonly GridPosition[] {
  if (!diagnostic) return [];
  const positions: GridPosition[] = [];
  for (const slot of diagnostic.slots) {
    const position = slot.position;
    if (
      position &&
      !positions.some((candidate) =>
        samePosition(candidate, position)
      )
    ) {
      positions.push({ ...position });
    }
  }
  return positions;
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
