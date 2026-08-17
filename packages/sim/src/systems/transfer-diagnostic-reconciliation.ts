import {
  ITEM_PROGRESS_MAX,
  REJECTION_DIAGNOSTIC_TICKS,
  type BuildingState,
  type GridPosition,
  type TransferRejection,
  type TransferRejectionReason
} from "../domain/simulation-model";
import { peekBuildingOutput } from "../domain/building-output";
import {
  resolveBuildingPortSourceCell,
  resolveBuildingPortTargets
} from "../domain/building-spatial-layout";
import type {
  CompiledSimulationContent
} from "../domain/simulation-content";
import {
  requireSimBuildingDefinition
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
  outputSourcePosition,
  outputTargetPosition,
  transferRejectionReason
} from "./transport-transfer-rules";

interface CurrentTransferRejection {
  readonly reason: TransferRejectionReason;
  readonly otherPosition: GridPosition | null;
}

export function reconcileTransferDiagnostic(
  building: BuildingState,
  runtime: BuildingRuntimeState,
  buildingAt: (position: GridPosition) => BuildingState | null,
  tick: number,
  compiledContent: CompiledSimulationContent
): void {
  if (
    building.kind === "splitter" ||
    building.kind === "splitter-four-phase"
  ) {
    reconcileSplitterTransferDiagnostic(
      building,
      runtime,
      buildingAt,
      tick,
      compiledContent
    );
    return;
  }
  if (
    runtime.blockedTicks === 0 &&
    runtime.lastRejection === null
  ) {
    return;
  }
  const currentSourceRejection = rejectionAsSource(
    building,
    buildingAt,
    compiledContent
  );
  if (
    runtime.blockedTicks > 0 &&
    currentSourceRejection?.reason !== "target-full"
  ) {
    runtime.blockedTicks = 0;
  }

  const rejection = runtime.lastRejection;
  if (!rejection) return;
  if (
    tick - rejection.tick >= REJECTION_DIAGNOSTIC_TICKS ||
    !rejectionIsStillCausal(
      building,
      rejection,
      currentSourceRejection,
      buildingAt,
      compiledContent
    )
  ) {
    runtime.lastRejection = null;
  }
}

function reconcileSplitterTransferDiagnostic(
  building: Extract<
    BuildingState,
    { readonly kind: "splitter" | "splitter-four-phase" }
  >,
  runtime: BuildingRuntimeState,
  buildingAt: (position: GridPosition) => BuildingState | null,
  tick: number,
  compiledContent: CompiledSimulationContent
): void {
  const outputPositions = splitterOutputPositions(
    building,
    compiledContent
  );
  const attempts = runtime.recentSplitterBranchAttempts;
  if (attempts) {
    for (const portId of [
      "output.left",
      "output.right"
    ] as const) {
      const attempt = attempts[portId];
      const position = outputPositions.get(portId);
      if (
        attempt &&
        (tick - attempt.tick >= REJECTION_DIAGNOSTIC_TICKS ||
          !position ||
          !samePosition(position, attempt.targetPosition))
      ) {
        delete attempts[portId];
      }
    }
    if (
      !attempts["output.left"] &&
      !attempts["output.right"]
    ) {
      delete runtime.recentSplitterBranchAttempts;
    }
  }

  if (
    runtime.blockedTicks > 0 &&
    !splitterIsCurrentlyFullyRejected(
      building,
      outputPositions,
      buildingAt,
      compiledContent
    )
  ) {
    runtime.blockedTicks = 0;
  }

  const rejection = runtime.lastRejection;
  if (!rejection) return;
  if (
    tick - rejection.tick >= REJECTION_DIAGNOSTIC_TICKS ||
    rejectionAsTarget(
      building,
      rejection.otherPosition,
      buildingAt,
      compiledContent
    ) !== rejection.reason
  ) {
    runtime.lastRejection = null;
  }
}

function splitterIsCurrentlyFullyRejected(
  building: Extract<
    BuildingState,
    { readonly kind: "splitter" | "splitter-four-phase" }
  >,
  outputPositions: ReadonlyMap<string, GridPosition>,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): boolean {
  const item = peekBuildingOutput(building);
  if (!item || item.progress < ITEM_PROGRESS_MAX) return false;
  const reasons = [
    "output.left",
    "output.right"
  ].map((portId) => {
    const position = outputPositions.get(portId);
    if (!position) {
      throw new Error(`Splitter is missing ${portId}`);
    }
    const targetIsHub = isHubReceiverPositionForContent(
      position,
      compiledContent
    );
    const target = targetIsHub ? null : buildingAt(position);
    const definition = requireSimBuildingDefinition(
      compiledContent,
      building.buildingId,
      "splitter-diagnostic.current-rejection"
    );
    const sourcePosition = resolveBuildingPortSourceCell(
      definition,
      building.position,
      building.direction,
      portId
    ) ?? building.position;
    return transferRejectionReason(
      sourcePosition,
      item.itemId,
      target ?? undefined,
      targetIsHub,
      target ? isReceiverOpen(target) : false,
      compiledContent
    );
  });
  return (
    reasons.every((reason) => reason !== null) &&
    reasons.some((reason) => reason !== "no-receiver")
  );
}

function splitterOutputPositions(
  building: Extract<
    BuildingState,
    { readonly kind: "splitter" | "splitter-four-phase" }
  >,
  compiledContent: CompiledSimulationContent
): ReadonlyMap<string, GridPosition> {
  const definition = requireSimBuildingDefinition(
    compiledContent,
    building.buildingId,
    "splitter-diagnostic"
  );
  return new Map(
    resolveBuildingPortTargets(
      definition,
      building.position,
      building.direction
    )
      .filter((port) => port.kind === "output")
      .map((port) => [port.portId, port.position])
  );
}

function rejectionIsStillCausal(
  building: BuildingState,
  rejection: TransferRejection,
  currentSourceRejection: CurrentTransferRejection | null,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): boolean {
  if (
    sameRejection(currentSourceRejection, rejection)
  ) {
    return true;
  }
  if (
    rejection.reason !== "wrong-input-side" &&
    rejection.reason !== "unsupported-item"
  ) {
    return false;
  }
  return (
    rejectionAsTarget(
      building,
      rejection.otherPosition,
      buildingAt,
      compiledContent
    ) === rejection.reason
  );
}

function rejectionAsTarget(
  target: BuildingState,
  sourcePosition: GridPosition | null,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): TransferRejectionReason | null {
  if (!sourcePosition) return null;
  const source = buildingAt(sourcePosition);
  if (
    !source ||
    !samePosition(source.position, sourcePosition) ||
    !sourceOutputsToTarget(
      source,
      target.position,
      compiledContent
    )
  ) {
    return null;
  }
  if (
    source.kind === "splitter" ||
    source.kind === "splitter-four-phase"
  ) {
    const item = peekBuildingOutput(source);
    if (!item || item.progress < ITEM_PROGRESS_MAX) return null;
    const targetIsHub = isHubReceiverPositionForContent(
      target.position,
      compiledContent
    );
    const definition = requireSimBuildingDefinition(
      compiledContent,
      source.buildingId,
      "transfer-rejection.target"
    );
    const sourcePosition = resolveBuildingPortTargets(
      definition,
      source.position,
      source.direction
    ).find(
      (port) =>
        port.kind === "output" &&
        samePosition(port.position, target.position)
    );
    const physicalSource = sourcePosition
      ? resolveBuildingPortSourceCell(
          definition,
          source.position,
          source.direction,
          sourcePosition.portId
        ) ?? source.position
      : source.position;
    return transferRejectionReason(
      physicalSource,
      item.itemId,
      targetIsHub ? undefined : target,
      targetIsHub,
      isReceiverOpen(target),
      compiledContent
    );
  }
  return rejectionAsSource(
    source,
    buildingAt,
    compiledContent
  )?.reason ?? null;
}

function sourceOutputsToTarget(
  source: BuildingState,
  targetPosition: GridPosition,
  compiledContent: CompiledSimulationContent
): boolean {
  if (
    source.kind !== "splitter" &&
    source.kind !== "splitter-four-phase"
  ) {
    return samePosition(
      outputTargetPosition(source, compiledContent),
      targetPosition
    );
  }
  const definition = requireSimBuildingDefinition(
    compiledContent,
    source.buildingId,
    "transfer-rejection.source"
  );
  return resolveBuildingPortTargets(
    definition,
    source.position,
    source.direction
  ).some(
    (port) =>
      port.kind === "output" &&
      samePosition(port.position, targetPosition)
  );
}

function rejectionAsSource(
  source: BuildingState,
  buildingAt: (position: GridPosition) => BuildingState | null,
  compiledContent: CompiledSimulationContent
): CurrentTransferRejection | null {
  const item = peekBuildingOutput(source);
  if (!item || item.progress < ITEM_PROGRESS_MAX) return null;
  const targetPosition = outputTargetPosition(source, compiledContent);
  const targetIsHub = isHubReceiverPositionForContent(
    targetPosition,
    compiledContent
  );
  const target = targetIsHub
    ? null
    : buildingAt(targetPosition);
  const reason = transferRejectionReason(
    outputSourcePosition(source, compiledContent),
    item.itemId,
    target ?? undefined,
    targetIsHub,
    target ? isReceiverOpen(target) : false,
    compiledContent
  );
  return reason
    ? {
        reason,
        otherPosition: target
          ? { ...target.position }
          : null
      }
    : null;
}

function sameRejection(
  current: CurrentTransferRejection | null,
  recorded: TransferRejection
): boolean {
  if (!current || current.reason !== recorded.reason) return false;
  if (!current.otherPosition || !recorded.otherPosition) {
    return (
      current.otherPosition === null &&
      recorded.otherPosition === null
    );
  }
  return samePosition(
    current.otherPosition,
    recorded.otherPosition
  );
}
