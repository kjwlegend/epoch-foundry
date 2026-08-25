import {
  DELIVERY_RATE_WINDOW_TICKS,
  ITEM_PROGRESS_MAX,
  type BuildingDefinitionId,
  type BuildingOperatingState,
  type BuildingState,
  type DomainEvent,
  type GridPosition,
  type ItemId,
  type RecentSplitterBranchAttempt,
  type SimulationContent,
  type TransferRejectionReason
} from "../domain/simulation-model";
import {
  peekBuildingOutput
} from "../domain/building-output";
import type { CompiledSimulationContent } from "../domain/simulation-content";
import type { BuildingRuntimeState } from "../domain/runtime-state";
import { positionKey } from "../world/world-query";
import {
  buildingDiagnostic,
  deriveOperatingState
} from "./operating-state";
import {
  reconcileTransferDiagnostic
} from "./transfer-diagnostic-reconciliation";

export { buildingDiagnostic };

export function createBuildingRuntimeState(
  position: GridPosition,
  tick: number,
  operatingState: BuildingOperatingState = "ready"
): BuildingRuntimeState {
  return {
    position: { ...position },
    blockedTicks: 0,
    operatingState,
    stateSinceTick: tick,
    lastRejection: null,
    outputTicks: []
  };
}

export function applyTransferSuccess(
  source: BuildingRuntimeState
): void {
  source.blockedTicks = 0;
  source.lastRejection = null;
}

export function applyTransferInputSuccess(
  target: BuildingRuntimeState
): void {
  if (
    target.lastRejection?.reason === "wrong-input-side" ||
    target.lastRejection?.reason === "unsupported-item"
  ) {
    target.lastRejection = null;
  }
}

export function applyTransferRejection(
  sourcePosition: GridPosition,
  targetPosition: GridPosition | null,
  targetBuildingId: BuildingDefinitionId | null,
  source: BuildingRuntimeState,
  target: BuildingRuntimeState | null,
  itemId: ItemId,
  reason: TransferRejectionReason,
  tick: number,
  emit: (event: DomainEvent) => void,
  content: SimulationContent
): void {
  source.lastRejection = {
    reason,
    tick,
    otherPosition: targetPosition
      ? { ...targetPosition }
      : null
  };
  source.blockedTicks =
    reason === "target-full"
      ? source.blockedTicks + 1
      : 0;

  applyTransferInputRejection(
    sourcePosition,
    targetPosition,
    targetBuildingId,
    target,
    itemId,
    reason,
    tick,
    emit
  );
}

export function applyTransferInputRejection(
  sourcePosition: GridPosition,
  targetPosition: GridPosition | null,
  targetBuildingId: BuildingDefinitionId | null,
  target: BuildingRuntimeState | null,
  itemId: ItemId,
  reason: TransferRejectionReason,
  tick: number,
  emit: (event: DomainEvent) => void
): void {
  if (
    !targetPosition ||
    !targetBuildingId ||
    !target ||
    (reason !== "wrong-input-side" &&
      reason !== "unsupported-item")
  ) {
    return;
  }
  target.lastRejection = {
    reason,
    tick,
    otherPosition: { ...sourcePosition }
  };
  emit({
    type: "building.input-rejected",
    buildingId: targetBuildingId,
    position: { ...targetPosition },
    itemId,
    reason
  });
}

export function recordRecentSplitterBranchAttempt(
  runtime: BuildingRuntimeState,
  attempt: RecentSplitterBranchAttempt
): void {
  const attempts =
    runtime.recentSplitterBranchAttempts ??
    (runtime.recentSplitterBranchAttempts = {});
  attempts[attempt.portId] = {
    ...attempt,
    targetPosition: { ...attempt.targetPosition }
  };
}

export function recordBuildingOutput(
  runtime: BuildingRuntimeState,
  tick: number
): void {
  runtime.outputTicks.push(tick);
}

export function updateBuildingDiagnostics(
  seed: number,
  tick: number,
  buildings: readonly BuildingState[],
  buildingAt: (position: GridPosition) => BuildingState | null,
  orderedRuntime: readonly BuildingRuntimeState[],
  content: SimulationContent,
  compiledContent: CompiledSimulationContent,
  emit: (event: DomainEvent) => void,
  buildingIndexes?: readonly number[]
): void {
  const indexes = buildingIndexes ?? buildings.keys();
  for (const index of indexes) {
    const building = buildings[index];
    const runtime = orderedRuntime[index];
    if (!building || !runtime) {
      throw new Error(
        "Building/runtime topology order is inconsistent"
      );
    }
    if (isCleanMovingBelt(building, runtime)) {
      const next = building.item ? "moving" : "ready";
      if (runtime.operatingState !== next) {
        runtime.operatingState = next;
        runtime.stateSinceTick = tick;
      }
      continue;
    }
    pruneOutputTicks(
      runtime.outputTicks,
      tick - DELIVERY_RATE_WINDOW_TICKS
    );

    const outputItem = peekBuildingOutput(building);
    if (!outputItem || outputItem.progress < ITEM_PROGRESS_MAX) {
      runtime.blockedTicks = 0;
    }
    reconcileTransferDiagnostic(
      building,
      runtime,
      buildingAt,
      tick,
      compiledContent
    );

    const previous = runtime.operatingState;
    const next = deriveOperatingState(
      building,
      runtime,
      buildingAt,
      tick,
      content,
      compiledContent,
      seed
    );
    if (next !== previous) {
      runtime.operatingState = next;
      runtime.stateSinceTick = tick;
      if (
        next === "blocked-output" &&
        previous !== "blocked-output"
      ) {
        emit({
          type: "building.output-blocked",
          buildingId: building.buildingId,
          position: { ...building.position }
        });
      } else if (
        previous === "blocked-output" &&
        next !== "blocked-output"
      ) {
        emit({
          type: "building.output-unblocked",
          buildingId: building.buildingId,
          position: { ...building.position }
        });
      }
    }
  }
}

function isCleanMovingBelt(
  building: BuildingState,
  runtime: BuildingRuntimeState
): building is Extract<BuildingState, { readonly kind: "belt" }> {
  return building.kind === "belt" &&
    (!building.item || building.item.progress < ITEM_PROGRESS_MAX) &&
    runtime.blockedTicks === 0 &&
    runtime.lastRejection === null &&
    runtime.outputTicks.length === 0 &&
    runtime.recentSplitterBranchAttempts === undefined &&
    runtime.operatingState !== "blocked-output";
}

function pruneOutputTicks(
  outputTicks: number[],
  cutoffTick: number
): void {
  let expired = 0;
  while (
    expired < outputTicks.length &&
    (outputTicks[expired] ?? Number.POSITIVE_INFINITY) <= cutoffTick
  ) {
    expired += 1;
  }
  if (expired > 0) outputTicks.splice(0, expired);
}

function requiredRuntime(
  states: Map<string, BuildingRuntimeState>,
  position: GridPosition,
  tick: number
): BuildingRuntimeState {
  const key = positionKey(position);
  const existing = states.get(key);
  if (existing) return existing;
  const created = createBuildingRuntimeState(position, tick);
  states.set(key, created);
  return created;
}
