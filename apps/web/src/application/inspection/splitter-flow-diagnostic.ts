import {
  type BuildingDefinitionId,
  type BuildingOperatingState,
  type BuildingPortTargetSnapshot,
  type BuildingSnapshot,
  type GridPosition,
  type ItemId,
  type SplitterBranchDiagnostic as SplitterBranchSnapshot,
  type SplitterBranchStatus,
  type SplitterOutputPortId
} from "@fluxloom/sim";
import type {
  SplitterFlowBranch,
  SplitterFlowCenterItem,
  SplitterFlowDiagnostic,
  SplitterFlowPortId
} from "./splitter-flow-model";

export type {
  SplitterFlowBranch,
  SplitterFlowCenter,
  SplitterFlowCenterItem,
  SplitterFlowDiagnostic,
  SplitterFlowInput,
  SplitterFlowPortId
} from "./splitter-flow-model";

const BRANCH_STATUSES: readonly SplitterBranchStatus[] = [
  "not-attempted",
  "accepting",
  "target-full",
  "disconnected",
  "wrong-input-side",
  "unsupported-item"
];

const OPERATING_STATES: readonly BuildingOperatingState[] = [
  "ready",
  "collecting",
  "regrowing",
  "deep-extracting",
  "moving",
  "waiting-input",
  "processing",
  "ready-to-output",
  "disconnected-output",
  "blocked-output",
  "invalid-input"
];

export function projectSplitterFlowDiagnostic(
  snapshot: BuildingSnapshot | null
): SplitterFlowDiagnostic | null {
  if (!snapshot) return null;
  if (snapshot.kind === "splitter-four-phase") {
    return projectFourPhaseSplitter(snapshot);
  }
  if (snapshot.kind !== "splitter") return null;
  if (
    !isGridPosition(snapshot.position) ||
    snapshot.item === undefined ||
    !isSplitterOutputPortId(snapshot.nextOutputPortId) ||
    !Array.isArray(snapshot.portTargets) ||
    snapshot.portTargets.length !== 3 ||
    !Array.isArray(snapshot.branchDiagnostics) ||
    snapshot.branchDiagnostics.length !== 2 ||
    !snapshot.diagnostic ||
    !isOperatingState(snapshot.diagnostic.state) ||
    !Number.isFinite(
      snapshot.diagnostic.currentRatePerMinute
    ) ||
    !isNullableFiniteNumber(
      snapshot.diagnostic.theoreticalRatePerMinute
    )
  ) {
    return null;
  }

  const input = uniquePortTarget(
    snapshot.portTargets,
    "input.back",
    "input",
    "back"
  );
  const leftOutput = uniquePortTarget(
    snapshot.portTargets,
    "output.left",
    "output",
    "left"
  );
  const rightOutput = uniquePortTarget(
    snapshot.portTargets,
    "output.right",
    "output",
    "right"
  );
  if (!input || !leftOutput || !rightOutput) return null;

  const left = uniqueBranch(
    snapshot.branchDiagnostics,
    "output.left",
    snapshot.nextOutputPortId,
    leftOutput.position
  );
  const right = uniqueBranch(
    snapshot.branchDiagnostics,
    "output.right",
    snapshot.nextOutputPortId,
    rightOutput.position
  );
  if (!left || !right) return null;

  const item = projectCenterItem(snapshot.item);
  if (snapshot.item !== null && !item) return null;

  const projectedInput = {
    portId: "input.back" as const,
    target: clonePosition(input.position),
    item: null
  };
  return {
    kind: "splitter",
    variant: "three-phase",
    input: projectedInput,
    inputs: [projectedInput],
    center: {
      position: clonePosition(snapshot.position),
      item
    },
    nextOutputPortId: snapshot.nextOutputPortId,
    branches: [left, right],
    operatingState: snapshot.diagnostic.state,
    degraded:
      (isFailedBranch(left.status) &&
        right.status === "accepting") ||
      (isFailedBranch(right.status) &&
        left.status === "accepting"),
    currentRatePerMinute:
      snapshot.diagnostic.currentRatePerMinute,
    theoreticalRatePerMinute:
      snapshot.diagnostic.theoreticalRatePerMinute
  };
}

function projectFourPhaseSplitter(
  snapshot: Extract<BuildingSnapshot, { readonly kind: "splitter-four-phase" }>
): SplitterFlowDiagnostic | null {
  if (
    !isGridPosition(snapshot.position) ||
    !isSplitterInputPortId(snapshot.nextPreferredInputPortId) ||
    !isSplitterOutputPortId(snapshot.currentPhasePreferredOutputPortId) ||
    !isDistributionPhaseIndex(snapshot.distributionPhaseIndex) ||
    snapshot.currentPhasePreferredOutputPortId !==
      outputForPhase(snapshot.distributionPhaseIndex) ||
    !Array.isArray(snapshot.heldItemIds) ||
    snapshot.heldItemIds.length !== 2 ||
    !Array.isArray(snapshot.portTargets) ||
    snapshot.portTargets.length !== 4 ||
    !Array.isArray(snapshot.branchDiagnostics) ||
    snapshot.branchDiagnostics.length !== 2 ||
    !snapshot.diagnostic ||
    !isOperatingState(snapshot.diagnostic.state) ||
    !Number.isFinite(snapshot.diagnostic.currentRatePerMinute) ||
    !isNullableFiniteNumber(snapshot.diagnostic.theoreticalRatePerMinute)
  ) {
    return null;
  }
  const inputLeft = uniquePortTarget(
    snapshot.portTargets,
    "input.left",
    "input",
    "back"
  );
  const inputRight = uniquePortTarget(
    snapshot.portTargets,
    "input.right",
    "input",
    "back"
  );
  const outputLeft = uniquePortTarget(
    snapshot.portTargets,
    "output.left",
    "output",
    "front"
  );
  const outputRight = uniquePortTarget(
    snapshot.portTargets,
    "output.right",
    "output",
    "front"
  );
  if (!inputLeft || !inputRight || !outputLeft || !outputRight) return null;

  const left = uniqueBranch(
    snapshot.branchDiagnostics,
    "output.left",
    snapshot.currentPhasePreferredOutputPortId,
    outputLeft.position
  );
  const right = uniqueBranch(
    snapshot.branchDiagnostics,
    "output.right",
    snapshot.currentPhasePreferredOutputPortId,
    outputRight.position
  );
  if (!left || !right) return null;

  const leftItem = projectCenterItem(snapshot.inputLeftItem);
  const rightItem = projectCenterItem(snapshot.inputRightItem);
  if (
    (snapshot.inputLeftItem !== null && !leftItem) ||
    (snapshot.inputRightItem !== null && !rightItem)
  ) {
    return null;
  }
  if (
    snapshot.heldItemIds[0] !== (leftItem?.itemId ?? null) ||
    snapshot.heldItemIds[1] !== (rightItem?.itemId ?? null)
  ) {
    return null;
  }
  return {
    kind: "splitter",
    variant: "four-phase",
    inputs: [
      {
        portId: "input.left",
        target: clonePosition(inputLeft.position),
        item: leftItem
      },
      {
        portId: "input.right",
        target: clonePosition(inputRight.position),
        item: rightItem
      }
    ],
    center: {
      position: footprintCenter(snapshot.resolvedFootprint),
      item: null
    },
    nextOutputPortId: snapshot.currentPhasePreferredOutputPortId,
    nextPreferredInputPortId: snapshot.nextPreferredInputPortId,
    distributionPhaseIndex: snapshot.distributionPhaseIndex,
    branches: [left, right],
    operatingState: snapshot.diagnostic.state,
    degraded:
      (isFailedBranch(left.status) && right.status === "accepting") ||
      (isFailedBranch(right.status) && left.status === "accepting"),
    currentRatePerMinute: snapshot.diagnostic.currentRatePerMinute,
    theoreticalRatePerMinute: snapshot.diagnostic.theoreticalRatePerMinute
  };
}

export function splitterFlowFocusPosition(
  diagnostic: SplitterFlowDiagnostic,
  portId: SplitterFlowPortId
): GridPosition | null {
  if (portId.startsWith("input.")) {
    const input = diagnostic.inputs.find(
      (candidate) => candidate.portId === portId
    );
    return input ? clonePosition(input.target) : null;
  }
  const branch = diagnostic.branches.find(
    (candidate) => candidate.portId === portId
  );
  return branch ? clonePosition(branch.target) : null;
}

function uniquePortTarget(
  portTargets: readonly BuildingPortTargetSnapshot[],
  portId: SplitterFlowPortId,
  kind: "input" | "output",
  side: "back" | "front" | "left" | "right"
) {
  const matches = portTargets.filter(
    (candidate) => candidate?.portId === portId
  );
  const port = matches[0];
  if (
    matches.length !== 1 ||
    !port ||
    port.kind !== kind ||
    port.side !== side ||
    !isGridPosition(port.position)
  ) {
    return null;
  }
  return port;
}

function uniqueBranch(
  branches: readonly SplitterBranchSnapshot[],
  portId: SplitterOutputPortId,
  nextOutputPortId: SplitterOutputPortId,
  portTarget: GridPosition
): SplitterFlowBranch | null {
  const matches = branches.filter(
    (candidate) => candidate?.portId === portId
  );
  const branch = matches[0];
  if (
    matches.length !== 1 ||
    !branch ||
    !isGridPosition(branch.targetPosition) ||
    !samePosition(branch.targetPosition, portTarget) ||
    typeof branch.preferred !== "boolean" ||
    branch.preferred !== (nextOutputPortId === portId) ||
    !isBranchStatus(branch.status) ||
    !isTargetKind(branch.targetKind) ||
    !hasConsistentTargetIdentity(branch)
  ) {
    return null;
  }
  return {
    portId,
    target: clonePosition(branch.targetPosition),
    targetKind: branch.targetKind,
    targetBuildingId: branch.targetBuildingId,
    status: branch.status,
    preferred: branch.preferred
  };
}

function projectCenterItem(
  item: { readonly id: number; readonly itemId: ItemId; readonly progress: number } | null
): SplitterFlowCenterItem | null {
  if (!item) return null;
  if (
    !Number.isInteger(item.id) ||
    typeof item.itemId !== "string" ||
    !Number.isFinite(item.progress)
  ) {
    return null;
  }
  return {
    id: item.id,
    itemId: item.itemId,
    progress: item.progress
  };
}

function footprintCenter(
  footprint: readonly GridPosition[]
): GridPosition {
  if (footprint.length === 0 || footprint.some((position) => !isGridPosition(position))) {
    return { x: 0, y: 0 };
  }
  const ordered = [...footprint].sort((a, b) => a.y - b.y || a.x - b.x);
  return clonePosition(ordered[Math.floor((ordered.length - 1) / 2)]!);
}

function hasConsistentTargetIdentity(
  branch: {
    readonly targetKind: "empty" | "hub" | "building";
    readonly targetBuildingId: BuildingDefinitionId | null;
  }
): boolean {
  return branch.targetKind === "building"
    ? typeof branch.targetBuildingId === "string"
    : branch.targetBuildingId === null;
}

function isFailedBranch(
  status: SplitterBranchStatus
): boolean {
  return status !== "accepting" && status !== "not-attempted";
}

function isSplitterOutputPortId(
  value: unknown
): value is SplitterOutputPortId {
  return value === "output.left" || value === "output.right";
}

function isSplitterInputPortId(
  value: unknown
): value is "input.left" | "input.right" {
  return value === "input.left" || value === "input.right";
}

function isDistributionPhaseIndex(
  value: unknown
): value is 0 | 1 | 2 | 3 {
  return Number.isInteger(value) && Number(value) >= 0 && Number(value) <= 3;
}

function outputForPhase(
  phase: 0 | 1 | 2 | 3
): SplitterOutputPortId {
  return phase === 0 || phase === 3 ? "output.left" : "output.right";
}

function isBranchStatus(
  value: unknown
): value is SplitterBranchStatus {
  return BRANCH_STATUSES.includes(
    value as SplitterBranchStatus
  );
}

function isOperatingState(
  value: unknown
): value is BuildingOperatingState {
  return OPERATING_STATES.includes(
    value as BuildingOperatingState
  );
}

function isTargetKind(
  value: unknown
): value is "empty" | "hub" | "building" {
  return (
    value === "empty" ||
    value === "hub" ||
    value === "building"
  );
}

function isGridPosition(
  value: unknown
): value is GridPosition {
  if (!value || typeof value !== "object") return false;
  const position = value as Partial<GridPosition>;
  return (
    Number.isInteger(position.x) &&
    Number.isInteger(position.y)
  );
}

function isNullableFiniteNumber(
  value: unknown
): value is number | null {
  return value === null || Number.isFinite(value);
}

function clonePosition(
  position: GridPosition
): GridPosition {
  return { x: position.x, y: position.y };
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}
