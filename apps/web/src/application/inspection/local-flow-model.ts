import type {
  BuildingDefinitionId,
  BuildingOperatingState,
  BuildingRuntimeKind,
  Direction,
  GridPosition,
  ItemId,
  TransferRejectionReason
} from "@fluxloom/sim";

export type LocalFlowEntity =
  | {
      readonly kind: "building";
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: BuildingRuntimeKind;
      readonly operatingState: BuildingOperatingState;
      readonly itemId: ItemId | null;
      readonly direction: Direction;
    }
  | { readonly kind: "hub" }
  | { readonly kind: "empty" }
  | { readonly kind: "unknown" }
  | { readonly kind: "terminal" };

export interface LocalFlowSlot {
  readonly position: GridPosition | null;
  readonly entity: LocalFlowEntity;
}

export type LocalFlowConnectionStatus =
  | "accepting"
  | "rejected"
  | "disconnected"
  | "unknown"
  | "terminal";

export type LocalFlowConnectionReason =
  | TransferRejectionReason
  | "no-current-output-item"
  | null;

export interface LocalFlowConnection {
  readonly status: LocalFlowConnectionStatus;
  readonly itemId: ItemId | null;
  readonly reason: LocalFlowConnectionReason;
}

export type LocalFlowSlotIndex = 0 | 1 | 2;

export type LocalFlowFailureReason =
  | TransferRejectionReason
  | "missing-input"
  | "disconnected-output"
  | "blocked-output";

export interface LocalFlowFailure {
  readonly slotIndex: LocalFlowSlotIndex;
  readonly reason: LocalFlowFailureReason;
  readonly position: GridPosition;
  readonly relatedPosition: GridPosition | null;
}

export interface LocalFlowDiagnostic {
  readonly slots: readonly [
    LocalFlowSlot,
    LocalFlowSlot,
    LocalFlowSlot
  ];
  readonly connections: readonly [
    LocalFlowConnection,
    LocalFlowConnection
  ];
  readonly firstFailure: LocalFlowFailure | null;
}
