import type {
  BuildingDefinitionId,
  BuildingOperatingState,
  GridPosition,
  ItemId,
  SplitterBranchStatus,
  SplitterOutputPortId
} from "@fluxloom/sim";

export type SplitterFlowPortId =
  | "input.back"
  | "input.left"
  | "input.right"
  | SplitterOutputPortId;

export interface SplitterFlowInput {
  readonly portId: "input.back" | "input.left" | "input.right";
  readonly target: GridPosition;
  readonly item: SplitterFlowCenterItem | null;
}

export interface SplitterFlowCenterItem {
  readonly id: number;
  readonly itemId: ItemId;
  readonly progress: number;
}

export interface SplitterFlowCenter {
  readonly position: GridPosition;
  readonly item: SplitterFlowCenterItem | null;
}

export interface SplitterFlowBranch {
  readonly portId: SplitterOutputPortId;
  readonly target: GridPosition;
  readonly targetKind: "empty" | "hub" | "building";
  readonly targetBuildingId: BuildingDefinitionId | null;
  readonly status: SplitterBranchStatus;
  readonly preferred: boolean;
}

interface SplitterFlowDiagnosticBase {
  readonly kind: "splitter";
  readonly inputs: readonly SplitterFlowInput[];
  readonly center: SplitterFlowCenter;
  readonly nextOutputPortId: SplitterOutputPortId;
  readonly branches: readonly [
    SplitterFlowBranch,
    SplitterFlowBranch
  ];
  readonly operatingState: BuildingOperatingState;
  readonly degraded: boolean;
  readonly currentRatePerMinute: number;
  readonly theoreticalRatePerMinute: number | null;
}

export interface ThreePhaseSplitterFlowDiagnostic
  extends SplitterFlowDiagnosticBase {
  readonly variant: "three-phase";
  readonly input: SplitterFlowInput & { readonly portId: "input.back" };
}

export interface FourPhaseSplitterFlowDiagnostic
  extends SplitterFlowDiagnosticBase {
  readonly variant: "four-phase";
  readonly nextPreferredInputPortId: "input.left" | "input.right";
  readonly distributionPhaseIndex: 0 | 1 | 2 | 3;
}

export type SplitterFlowDiagnostic =
  | ThreePhaseSplitterFlowDiagnostic
  | FourPhaseSplitterFlowDiagnostic;
