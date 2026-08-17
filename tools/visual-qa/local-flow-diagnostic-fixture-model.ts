import type {
  BuildingDefinitionId,
  BuildingOperatingState,
  GridPosition,
  ItemId
} from "@fluxloom/sim";

export type LocalFlowDiagnosticFixtureId =
  | "extractor-regrowing"
  | "extractor-ready-to-output"
  | "extractor-disconnected-output"
  | "extractor-blocked-output"
  | "belt-ready"
  | "belt-moving"
  | "belt-disconnected-output"
  | "belt-blocked-output"
  | "processor-waiting-input"
  | "processor-processing"
  | "processor-invalid-input"
  | "processor-blocked-output";

export type LocalFlowEntityKind =
  | "building"
  | "hub"
  | "empty"
  | "unknown"
  | "terminal";

export type LocalFlowConnectionStatus =
  | "accepting"
  | "rejected"
  | "disconnected"
  | "unknown"
  | "terminal";

export type LocalFlowFailureReason =
  | "missing-input"
  | "wrong-input-side"
  | "unsupported-item"
  | "target-full"
  | "no-receiver"
  | "disconnected-output"
  | "blocked-output";

export interface LocalFlowFixtureGroundTruth {
  readonly selectedBuildingId: BuildingDefinitionId;
  readonly selectedOperatingState: BuildingOperatingState;
  readonly selectedItemId: ItemId | null;
  readonly expectedSlotEntityKinds: readonly [
    LocalFlowEntityKind,
    LocalFlowEntityKind,
    LocalFlowEntityKind
  ];
  readonly expectedConnectionStatuses: readonly [
    LocalFlowConnectionStatus,
    LocalFlowConnectionStatus
  ];
  readonly firstFailureIndex: 0 | 1 | 2 | null;
  readonly failureReason: LocalFlowFailureReason | null;
  readonly invalidInputUpstream: GridPosition | null;
}

export interface LocalFlowDiagnosticFixtureDefinition {
  readonly id: LocalFlowDiagnosticFixtureId;
  readonly label: string;
  readonly family: "extractor" | "belt" | "processor";
  readonly focusPosition: GridPosition;
  readonly groundTruth: LocalFlowFixtureGroundTruth;
}

export interface LocalFlowDiagnosticFixture
  extends LocalFlowDiagnosticFixtureDefinition {
  readonly seed: number;
  readonly tick: number;
  readonly serialized: string;
  readonly saveSha256: string;
}

export const LOCAL_FLOW_FIXTURE_SEED = 0;
export const LOCAL_FLOW_FIXTURE_TICK = 2_400;
export const LOCAL_FLOW_EXTRACTOR_POSITION = {
  x: -6,
  y: 0
} as const;
export const LOCAL_FLOW_BELT_POSITION = {
  x: -5,
  y: 2
} as const;
export const LOCAL_FLOW_PROCESSOR_POSITION = {
  x: -4,
  y: 4
} as const;
export const LOCAL_FLOW_INVALID_INPUT_UPSTREAM = {
  x: -5,
  y: 4
} as const;
