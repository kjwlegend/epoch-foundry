import type {
  BuildingSnapshot,
  GridPosition,
  SplitterBranchDiagnostic,
  SplitterOutputPortId
} from "@fluxloom/sim";

export type PrecisionSplitterBranchVisualState =
  | "ready"
  | "untried"
  | "disconnected"
  | "blocked"
  | "wrong-side"
  | "unsupported";

export interface PrecisionSplitterBranchRenderModel {
  readonly portId: SplitterOutputPortId;
  readonly targetPosition: GridPosition;
  readonly preferred: boolean;
  readonly state: PrecisionSplitterBranchVisualState;
  readonly hasReceiver: boolean;
  readonly isFault: boolean;
}

export type PrecisionSplitterOverallVisualState =
  | "waiting-input"
  | "moving"
  | "degraded"
  | "disconnected"
  | "blocked"
  | "wrong-input";

export interface PrecisionSplitterRenderModel {
  readonly preferredPortId: SplitterOutputPortId;
  readonly itemProgress: number | null;
  readonly overallState: PrecisionSplitterOverallVisualState;
  readonly left: PrecisionSplitterBranchRenderModel;
  readonly right: PrecisionSplitterBranchRenderModel;
}

export function precisionSplitterRenderModel(
  building: BuildingSnapshot
): PrecisionSplitterRenderModel {
  if (building.kind !== "splitter") {
    throw new Error(
      `Precision splitter rendering received ${building.kind}`
    );
  }
  const left = branchRenderModel(
    requiredBranch(building.branchDiagnostics, "output.left")
  );
  const right = branchRenderModel(
    requiredBranch(building.branchDiagnostics, "output.right")
  );
  const faultCount = Number(left.isFault) + Number(right.isFault);
  return {
    preferredPortId: building.nextOutputPortId,
    itemProgress:
      building.item === null
        ? null
        : clamp(building.item.progress / 1_000, 0, 1),
    overallState:
      building.diagnostic.state === "invalid-input"
        ? "wrong-input"
        : building.diagnostic.state === "blocked-output"
          ? "blocked"
          : left.state === "disconnected" &&
              right.state === "disconnected"
            ? "disconnected"
            : faultCount === 2 && building.item
              ? "blocked"
            : faultCount === 1
              ? "degraded"
              : building.item
                ? "moving"
                : "waiting-input",
    left,
    right
  };
}

function requiredBranch(
  branches: readonly SplitterBranchDiagnostic[],
  portId: SplitterOutputPortId
): SplitterBranchDiagnostic {
  const matches = branches.filter(
    (branch) => branch.portId === portId
  );
  if (matches.length !== 1 || !matches[0]) {
    throw new Error(
      `Precision splitter rendering requires one ${portId} diagnostic`
    );
  }
  return matches[0];
}

function branchRenderModel(
  branch: SplitterBranchDiagnostic
): PrecisionSplitterBranchRenderModel {
  const state = branchVisualState(branch);
  return {
    portId: branch.portId,
    targetPosition: { ...branch.targetPosition },
    preferred: branch.preferred,
    state,
    hasReceiver: branch.targetKind !== "empty",
    isFault:
      state === "disconnected" ||
      state === "blocked" ||
      state === "wrong-side" ||
      state === "unsupported"
  };
}

function branchVisualState(
  branch: SplitterBranchDiagnostic
): PrecisionSplitterBranchVisualState {
  if (
    branch.status === "disconnected" ||
    branch.targetKind === "empty"
  ) {
    return "disconnected";
  }
  if (branch.status === "target-full") return "blocked";
  if (branch.status === "wrong-input-side") {
    return "wrong-side";
  }
  if (branch.status === "unsupported-item") {
    return "unsupported";
  }
  return branch.status === "accepting" ? "ready" : "untried";
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(Math.max(value, minimum), maximum);
}
