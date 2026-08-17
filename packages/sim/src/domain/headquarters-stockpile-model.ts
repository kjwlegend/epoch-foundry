import type {
  BuildingDefinitionId,
  GridPosition,
  ItemId,
  SimItemStackDefinition
} from "./simulation-model";
import type { TechnologyId } from "./technology-model";

export type HeadquartersReservationId = `reservation.v1.${string}`;
export type HeadquartersDispatchOrderId = `dispatch-order.v1.${string}`;

export type HeadquartersReservationPurpose =
  | { readonly kind: "technology"; readonly technologyId: TechnologyId }
  | { readonly kind: "civilization-project"; readonly projectId: string }
  | { readonly kind: "headquarters-upgrade"; readonly upgradeId: string }
  | {
      readonly kind: "building-placement";
      readonly buildingId: BuildingDefinitionId;
      readonly position: GridPosition;
    }
  | { readonly kind: "supply-order"; readonly orderId: HeadquartersDispatchOrderId };

export type HeadquartersReservationStatus =
  | "funding"
  | "funded"
  | "committed"
  | "completed"
  | "cancelled";

export interface HeadquartersReservationState {
  readonly reservationId: HeadquartersReservationId;
  readonly createdTick: number;
  readonly purpose: HeadquartersReservationPurpose;
  readonly requiredItems: readonly SimItemStackDefinition[];
  readonly reservedItems: readonly SimItemStackDefinition[];
  readonly legacyConsumedItems: readonly SimItemStackDefinition[];
  readonly status: HeadquartersReservationStatus;
}

export interface HeadquartersDispatchOrderState {
  readonly orderId: HeadquartersDispatchOrderId;
  readonly reservationId: HeadquartersReservationId;
  readonly createdTick: number;
  readonly targetId: string;
  readonly requestedItems: readonly SimItemStackDefinition[];
  readonly dispatchedItems: readonly SimItemStackDefinition[];
  readonly status: "funding" | "funded" | "dispatching" | "completed" | "cancelled";
}

export interface BootstrapBuildingTokenState {
  readonly buildingId: BuildingDefinitionId;
  readonly issued: number;
  readonly available: number;
}

export interface BootstrapBuildingProvenanceState {
  readonly buildingId: BuildingDefinitionId;
  readonly position: GridPosition;
}

export interface HeadquartersStockpileJournalEntry {
  readonly journalId: number;
  readonly tick: number;
  readonly kind: "received" | "reserved" | "released" | "consumed" | "dispatched";
  readonly itemId: ItemId;
  readonly amount: number;
  readonly reservationId: HeadquartersReservationId | null;
}

export interface HeadquartersStockpileState {
  readonly cumulativeDeliveredByItem: Readonly<Record<string, number>>;
  /** Historical V10 deliveries preserved without minting V11 inventory. */
  readonly openingHistoricalDeliveredByItem: Readonly<Record<string, number>>;
  readonly onHandByItem: Readonly<Record<string, number>>;
  readonly reservations: readonly HeadquartersReservationState[];
  readonly dispatchOrders: readonly HeadquartersDispatchOrderState[];
  readonly nextReservationOrdinal: number;
  readonly nextDispatchOrderOrdinal: number;
  readonly nextEventId: number;
  readonly nextJournalId: number;
  readonly consumedByItem: Readonly<Record<string, number>>;
  readonly dispatchedByItem: Readonly<Record<string, number>>;
  readonly journal: readonly HeadquartersStockpileJournalEntry[];
  readonly bootstrapTokens: readonly BootstrapBuildingTokenState[];
  readonly bootstrapBuildingProvenance: readonly BootstrapBuildingProvenanceState[];
}

export interface HeadquartersStockpileItemSnapshot {
  readonly itemId: ItemId;
  readonly cumulativeDelivered: number;
  readonly onHand: number;
  readonly available: number;
  readonly reserved: number;
  readonly consumed: number;
  readonly dispatched: number;
}

export interface HeadquartersStockpileSnapshot {
  readonly capacity: null;
  readonly items: readonly HeadquartersStockpileItemSnapshot[];
  readonly bootstrapTokens: readonly BootstrapBuildingTokenState[];
}

export interface HeadquartersReservationSnapshot extends HeadquartersReservationState {
  readonly missingItems: readonly SimItemStackDefinition[];
}

export interface BuildingAffordabilitySnapshot {
  readonly buildingId: BuildingDefinitionId;
  readonly buildCost: readonly SimItemStackDefinition[];
  readonly affordable: boolean;
  readonly bootstrapTokenAvailable: boolean;
  readonly missingItems: readonly SimItemStackDefinition[];
}

export interface HeadquartersDispatchOrderSnapshot extends HeadquartersDispatchOrderState {
  readonly remainingItems: readonly SimItemStackDefinition[];
}

export type HeadquartersStockpileEvent =
  | { readonly type: "headquarters.stockpile-received"; readonly itemId: ItemId; readonly amount: number }
  | { readonly type: "headquarters.stockpile-reserved"; readonly reservationId: HeadquartersReservationId; readonly itemId: ItemId; readonly amount: number }
  | { readonly type: "headquarters.stockpile-released"; readonly reservationId: HeadquartersReservationId; readonly itemId: ItemId; readonly amount: number }
  | { readonly type: "headquarters.stockpile-consumed"; readonly reservationId: HeadquartersReservationId; readonly itemId: ItemId; readonly amount: number }
  | { readonly type: "headquarters.stockpile-dispatched"; readonly reservationId: HeadquartersReservationId; readonly orderId: HeadquartersDispatchOrderId; readonly itemId: ItemId; readonly amount: number }
  | { readonly type: "building.cost-consumed"; readonly reservationId: HeadquartersReservationId; readonly buildingId: BuildingDefinitionId; readonly position: GridPosition; readonly costs: readonly SimItemStackDefinition[]; readonly funding: "stockpile" | "bootstrap-token" };

export interface HeadquartersStockpileEventEnvelope {
  readonly eventId: number;
  readonly tick: number;
  readonly sequenceInTransaction: number;
  readonly event: HeadquartersStockpileEvent;
}

export type ReservationCancelResult =
  | { readonly ok: true; readonly reservation: HeadquartersReservationSnapshot; readonly events: readonly HeadquartersStockpileEventEnvelope[] }
  | { readonly ok: false; readonly reason: "unknown-reservation" | "reservation-not-cancellable" };

export type DispatchOrderCommand =
  | { readonly type: "headquarters.dispatch-create"; readonly targetId: string; readonly items: readonly SimItemStackDefinition[] }
  | { readonly type: "headquarters.dispatch-cancel"; readonly orderId: HeadquartersDispatchOrderId };

export type HeadquartersReservationCommand = {
  readonly type: "reservation.cancel";
  readonly reservationId: HeadquartersReservationId;
};

export type DispatchOrderCommandResult =
  | {
      readonly ok: true;
      readonly order: HeadquartersDispatchOrderSnapshot;
      readonly events: readonly HeadquartersStockpileEventEnvelope[];
    }
  | {
      readonly ok: false;
      readonly reason:
        | "invalid-target"
        | "invalid-items"
        | "unknown-order"
        | "order-not-cancellable";
    };
