import {
  ITEM_PROGRESS_MAX,
  type BuildingState,
  type GridPosition,
  type OutputEdgeInspection,
  type OutputPortInspection
} from "../domain/simulation-model";
import { peekBuildingOutput } from "../domain/building-output";
import {
  resolveBuildingPortSourceCell
} from "../domain/building-spatial-layout";
import type {
  CompiledSimulationContent
} from "../domain/simulation-content";
import {
  isReceiverOpen,
  outputEdgeTarget,
  outputSourcePosition,
  outputTargetPosition,
  transferRejectionReason
} from "./transport-transfer-rules";

export function inspectBuildingOutputEdge(
  source: BuildingState,
  target: BuildingState | undefined,
  targetIsHub: boolean,
  compiledContent: CompiledSimulationContent
): OutputEdgeInspection {
  if (
    source.kind === "splitter" ||
    source.kind === "splitter-four-phase"
  ) {
    throw new Error(
      "Multiple-output buildings require inspectBuildingOutputPort"
    );
  }
  return inspectBuildingOutputAt(
    source,
    outputTargetPosition(source, compiledContent),
    target,
    targetIsHub,
    compiledContent
  );
}

export function inspectBuildingOutputPort(
  source: BuildingState,
  portId: string,
  targetPosition: GridPosition,
  target: BuildingState | undefined,
  targetIsHub: boolean,
  compiledContent: CompiledSimulationContent
): OutputPortInspection {
  return {
    ...inspectBuildingOutputAt(
      source,
      targetPosition,
      target,
      targetIsHub,
      compiledContent
    ),
    portId
  };
}

function inspectBuildingOutputAt(
  source: BuildingState,
  targetPosition: GridPosition,
  target: BuildingState | undefined,
  targetIsHub: boolean,
  compiledContent: CompiledSimulationContent
): OutputEdgeInspection {
  const inspectedTarget = outputEdgeTarget(
    targetPosition,
    target,
    targetIsHub
  );
  const sourcePosition = source.kind === "splitter-four-phase"
    ? resolveFourPhaseSourcePosition(
        source,
        targetPosition,
        compiledContent
      )
    : source.kind === "splitter"
      ? { ...source.position }
      : outputSourcePosition(source, compiledContent);
  const item = peekBuildingOutput(source);
  if (!item || item.progress < ITEM_PROGRESS_MAX) {
    return {
      status: "unknown",
      sourcePosition,
      itemId: null,
      target: inspectedTarget,
      reason: "no-current-output-item"
    };
  }

  const rejection = transferRejectionReason(
    sourcePosition,
    item.itemId,
    target,
    targetIsHub,
    target ? isReceiverOpen(target) : false,
    compiledContent
  );
  if (!rejection) {
    if (inspectedTarget.kind === "empty") {
      throw new Error(
        "An empty output target cannot accept a transfer"
      );
    }
    return {
      status: "accepting",
      sourcePosition,
      itemId: item.itemId,
      target: inspectedTarget
    };
  }
  if (
    rejection === "no-receiver" ||
    inspectedTarget.kind === "empty"
  ) {
    if (inspectedTarget.kind === "hub") {
      throw new Error("The hub cannot be disconnected");
    }
    return {
      status: "disconnected",
      sourcePosition,
      itemId: item.itemId,
      target: inspectedTarget,
      reason: "no-receiver"
    };
  }
  if (inspectedTarget.kind !== "building") {
    throw new Error(
      "Only a building can reject an output item"
    );
  }
  return {
    status: "rejected",
    sourcePosition,
    itemId: item.itemId,
    target: inspectedTarget,
    reason: rejection
  };
}

function resolveFourPhaseSourcePosition(
  source: Extract<BuildingState, { readonly kind: "splitter-four-phase" }>,
  targetPosition: GridPosition,
  compiledContent: CompiledSimulationContent
): GridPosition {
  const definition = compiledContent.buildingDefinitionById.get(
    source.buildingId
  );
  if (!definition) return { ...source.position };
  const port = definition.ports.find((candidate) => {
    if (candidate.kind !== "output") return false;
    const sourceCell = resolveBuildingPortSourceCell(
      definition,
      source.position,
      source.direction,
      candidate.id
    );
    return sourceCell !== null &&
      Math.abs(sourceCell.x - targetPosition.x) +
        Math.abs(sourceCell.y - targetPosition.y) === 1;
  });
  return port
    ? resolveBuildingPortSourceCell(
        definition,
        source.position,
        source.direction,
        port.id
      ) ?? { ...source.position }
    : { ...source.position };
}
