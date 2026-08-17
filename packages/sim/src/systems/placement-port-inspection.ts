import {
  type BuildingState,
  type Direction,
  type GridPosition,
  type PlacementPortConnectionStatus,
  type PlacementPortInspection,
  type SimBuildingDefinition
} from "../domain/simulation-model";
import {
  resolveBuildingPortSourceCell,
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import {
  samePosition
} from "../world/world-query";
import {
  isHubReceiverPositionForContent
} from "../domain/hub-spatial-authority";
import {
  isReceiverOpen,
  outputEdgeTarget,
  staticTransferConnectionStatus
} from "./transport-transfer-rules";

export function inspectBuildingPlacementPorts(
  definition: SimBuildingDefinition,
  anchor: GridPosition,
  direction: Direction,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): readonly PlacementPortInspection[] {
  return resolveBuildingPortTargets(
    definition,
    anchor,
    direction
  ).map((port) => {
    const neighborIsHub = isHubReceiverPositionForContent(
      port.position,
      compiledContent
    );
    const neighborBuilding = neighborIsHub
      ? null
      : buildingAt(port.position);
    return {
      portId: port.portId,
      kind: port.kind,
      side: port.side,
      position: { ...port.position },
      status:
        port.kind === "output"
          ? staticTransferConnectionStatus(
              resolveBuildingPortSourceCell(
                definition,
                anchor,
                direction,
                port.portId
              ) ?? anchor,
              neighborBuilding ?? undefined,
              neighborIsHub,
              neighborBuilding
                ? isReceiverOpen(neighborBuilding)
                : false,
              compiledContent
            )
          : inspectInputConnection(
              definition,
              resolveBuildingPortSourceCell(
                definition,
                anchor,
                direction,
                port.portId
              ) ?? anchor,
              neighborBuilding,
              neighborIsHub,
              compiledContent
            ),
      neighbor: outputEdgeTarget(
        port.position,
        neighborBuilding ?? undefined,
        neighborIsHub
      )
    };
  });
}

function inspectInputConnection(
  receiverDefinition: SimBuildingDefinition,
  receiverAnchor: GridPosition,
  source: BuildingState | null,
  sourceIsHub: boolean,
  compiledContent: CompiledSimulationContent
): PlacementPortConnectionStatus {
  if (sourceIsHub) return "incompatible";
  if (!source) return "empty";

  const sourceDefinition = requireSimBuildingDefinition(
    compiledContent,
    source.buildingId,
    "simulation.inspect-placement-input"
  );
  const reachesReceiver = resolveBuildingPortTargets(
    sourceDefinition,
    source.position,
    source.direction
  ).some(
    (port) =>
      port.kind === "output" &&
      samePosition(port.position, receiverAnchor)
  );
  if (!reachesReceiver) return "incompatible";

  if (
    receiverDefinition.runtimeKind === "belt" ||
    receiverDefinition.runtimeKind === "splitter" ||
    receiverDefinition.runtimeKind === "splitter-four-phase"
  ) {
    return "connectable";
  }
  if (receiverDefinition.runtimeKind === "tuner") {
    return "unverified";
  }
  return "incompatible";
}
