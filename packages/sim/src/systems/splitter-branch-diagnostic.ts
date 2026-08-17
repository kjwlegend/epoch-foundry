import {
  ITEM_PROGRESS_MAX,
  REJECTION_DIAGNOSTIC_TICKS,
  type BuildingPortTargetSnapshot,
  type BuildingState,
  type GridPosition,
  type ItemId,
  type SplitterBranchDiagnostic,
  type SplitterBranchStatus,
  type SplitterBuilding,
  type SplitterOutputPortId,
  type TransferRejectionReason
} from "../domain/simulation-model";
import {
  resolveBuildingFootprint,
  resolveBuildingPortSourceCell,
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import {
  requireSimBuildingDefinition,
  type CompiledSimulationContent
} from "../domain/simulation-content";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import {
  samePosition
} from "../world/world-query";
import {
  isHubReceiverPositionForContent
} from "../domain/hub-spatial-authority";
import {
  isReceiverOpen,
  transferRejectionReason
} from "./transport-transfer-rules";
import { phaseOutput } from "./transport-system";

export interface SplitterSnapshotProjection {
  readonly resolvedFootprint: readonly GridPosition[];
  readonly portTargets: readonly BuildingPortTargetSnapshot[];
  readonly branchDiagnostics: readonly [
    SplitterBranchDiagnostic,
    SplitterBranchDiagnostic
  ];
  readonly currentPhasePreferredOutputPortId?: SplitterOutputPortId;
  readonly heldItemIds?: readonly [ItemId | null, ItemId | null];
}

export function projectSplitterSnapshot(
  building: SplitterBuilding | Extract<
    BuildingState,
    { readonly kind: "splitter-four-phase" }
  >,
  runtime: BuildingRuntimeState,
  tick: number,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): SplitterSnapshotProjection {
  const definition = requireSimBuildingDefinition(
    compiledContent,
    building.buildingId,
    "snapshot.splitter"
  );
  const resolved = resolveBuildingPortTargets(
    definition,
    building.position,
    building.direction
  );
  const portTargets = resolved.map((port) => ({
    portId: port.portId,
    kind: port.kind,
    side: port.side,
    position: { ...port.position }
  }));
  const preferredOutput = building.kind === "splitter-four-phase"
    ? phaseOutput(building.distributionPhaseIndex)
    : building.nextOutputPortId;
  const branch = (portId: SplitterOutputPortId) => {
    const target = resolved.find(
      (candidate) =>
        candidate.portId === portId &&
        candidate.kind === "output"
    );
    if (!target) {
      throw new Error(`Splitter snapshot is missing ${portId}`);
    }
    return projectBranch(
      building,
      runtime,
      tick,
      portId,
      resolveBuildingPortSourceCell(
        definition,
        building.position,
        building.direction,
        portId
      ) ?? building.position,
      target.position,
      buildingAt,
      compiledContent
    );
  };
  return {
    resolvedFootprint: resolveBuildingFootprint(
      definition,
      building.position,
      building.direction
    ),
    portTargets,
    branchDiagnostics: [
      branch("output.left"),
      branch("output.right")
    ],
    ...(building.kind === "splitter-four-phase"
      ? {
          currentPhasePreferredOutputPortId: preferredOutput,
          heldItemIds: [
            building.inputLeftItem?.itemId ?? null,
            building.inputRightItem?.itemId ?? null
          ] as const
        }
      : {})
  };
}

function projectBranch(
  building: SplitterBuilding | Extract<
    BuildingState,
    { readonly kind: "splitter-four-phase" }
  >,
  runtime: BuildingRuntimeState,
  tick: number,
  portId: SplitterOutputPortId,
  sourcePosition: GridPosition,
  targetPosition: GridPosition,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): SplitterBranchDiagnostic {
  const targetIsHub = isHubReceiverPositionForContent(
    targetPosition,
    compiledContent
  );
  const targetBuilding = targetIsHub
    ? null
    : buildingAt(targetPosition);
  const item = building.kind === "splitter-four-phase"
    ? building.nextPreferredInputPortId === "input.left"
      ? building.inputLeftItem ?? building.inputRightItem
      : building.inputRightItem ?? building.inputLeftItem
    : building.item;
  let status: SplitterBranchStatus;
  if (item?.progress === ITEM_PROGRESS_MAX) {
    const reason = transferRejectionReason(
      sourcePosition,
      item.itemId,
      targetBuilding ?? undefined,
      targetIsHub,
      targetBuilding ? isReceiverOpen(targetBuilding) : false,
      compiledContent
    );
    status = statusFromReason(reason);
  } else {
    const attempt =
      runtime.recentSplitterBranchAttempts?.[portId];
    status =
      attempt &&
      tick - attempt.tick < REJECTION_DIAGNOSTIC_TICKS &&
      samePosition(attempt.targetPosition, targetPosition)
        ? attempt.outcome === "accepted"
          ? "accepting"
          : statusFromReason(attempt.reason)
        : "not-attempted";
  }
  return {
    portId,
    targetPosition: { ...targetPosition },
    preferred: (building.kind === "splitter-four-phase"
      ? phaseOutput(building.distributionPhaseIndex)
      : building.nextOutputPortId) === portId,
    status,
    targetKind: targetIsHub
      ? "hub"
      : targetBuilding
        ? "building"
        : "empty",
    targetBuildingId: targetBuilding?.buildingId ?? null
  };
}

function statusFromReason(
  reason: TransferRejectionReason | null
): SplitterBranchStatus {
  if (reason === null) return "accepting";
  if (reason === "no-receiver") return "disconnected";
  return reason;
}
