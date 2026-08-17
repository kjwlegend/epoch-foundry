import type {
  CivilizationLogisticsBridgeDefinitionPort,
  PhysicalReceiverEndpoint
} from "./civilization-logistics-bridge-contract";
import type {
  BridgeDeliveryFailureReason,
  BridgeItemAvailability,
  BridgeSourceItemDisposition,
  ResolvedDeliveryIdentity
} from "./civilization-logistics-bridge-resolution";
import { sameReceiverEndpoint } from "./civilization-logistics-bridge-resolution";
import type {
  CivilizationItemStack,
  SupplyTargetId
} from "./civilization-model";
import type { GridPosition, ItemId } from "./civilization-types";

export type BridgeBindingState = "inactive" | "active" | "completed";

export type BridgeTargetRuntimeState =
  | {
      readonly targetId: SupplyTargetId;
      readonly phase: "unavailable";
      readonly available: false;
    }
  | {
      readonly targetId: SupplyTargetId;
      readonly phase: "construction";
      readonly available: boolean;
      readonly remainingItems: readonly CivilizationItemStack[];
    }
  | {
      readonly targetId: SupplyTargetId;
      readonly phase: "sustained";
      readonly available: boolean;
    };

export interface BridgeReceiverRuntimeState {
  readonly receiverDefinitionId: string;
  readonly anchor: GridPosition;
  readonly inputPortId: string;
  readonly bindingState: BridgeBindingState;
  readonly target: BridgeTargetRuntimeState;
}

export interface BridgeDeliveryClassificationContext {
  readonly receiverStates: readonly BridgeReceiverRuntimeState[];
  readonly legacyHubAvailable: boolean;
  readonly itemAvailability: BridgeItemAvailability;
}

export type BridgeAccountingPath =
  | "legacy-hub"
  | "construction"
  | "sustained";

export interface BridgeDeliveryClassificationSuccess {
  readonly ok: true;
  readonly identity: ResolvedDeliveryIdentity;
  readonly phase: "legacy" | "construction" | "sustained";
  readonly accountingPath: BridgeAccountingPath;
  readonly legacyFallback: false;
}

export interface BridgeDeliveryClassificationFailure {
  readonly ok: false;
  readonly identity: ResolvedDeliveryIdentity;
  readonly reason: BridgeDeliveryFailureReason;
  readonly sourceItemDisposition: BridgeSourceItemDisposition;
  readonly legacyFallback: false;
}

export type BridgeDeliveryClassification =
  | BridgeDeliveryClassificationSuccess
  | BridgeDeliveryClassificationFailure;

/** Applies item, availability, phase and exclusive accounting policy. */
export function classifyBridgeDelivery(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  identity: ResolvedDeliveryIdentity,
  context: BridgeDeliveryClassificationContext
): BridgeDeliveryClassification {
  if (context.itemAvailability !== "at-source") {
    return classificationFailure(
      identity,
      "item-not-at-source",
      sourceDisposition(context.itemAvailability)
    );
  }

  const binding = definition.receiverBindings.find((candidate) =>
    sameReceiverEndpoint(candidate, identity.target)
  );
  if (!binding || binding.targetId !== identity.targetId) {
    return classificationFailure(identity, "target-unknown", "retained");
  }

  const receiverState = context.receiverStates.find((state) =>
    sameReceiverRuntime(state, identity.target, identity.targetId)
  );
  if (!receiverState) {
    return classificationFailure(identity, "target-missing", "retained");
  }

  const isHeadquartersBinding =
    identity.target.receiverDefinitionId === definition.headquarters.buildingId &&
    samePosition(identity.target.anchor, definition.headquarters.position);
  if (
    isHeadquartersBinding &&
    (receiverState.bindingState === "inactive" ||
      receiverState.bindingState === "completed")
  ) {
    if (!context.legacyHubAvailable) {
      return classificationFailure(identity, "target-unavailable", "retained");
    }
    return {
      ok: true,
      identity,
      phase: "legacy",
      accountingPath: "legacy-hub",
      legacyFallback: false
    };
  }

  if (!binding.acceptedItemIds.includes(identity.itemId)) {
    return classificationFailure(identity, "wrong-item", "retained");
  }

  if (!receiverState.target.available) {
    return classificationFailure(identity, "target-unavailable", "retained");
  }
  if (
    receiverState.target.phase === "construction" &&
    remainingAmount(receiverState.target.remainingItems, identity.itemId) < 1
  ) {
    return classificationFailure(identity, "overdelivery", "retained");
  }

  const accountingPath = receiverState.target.phase;
  return {
    ok: true,
    identity,
    phase: accountingPath,
    accountingPath,
    legacyFallback: false
  };
}

function sameReceiverRuntime(
  state: BridgeReceiverRuntimeState,
  endpoint: PhysicalReceiverEndpoint,
  targetId: SupplyTargetId
): boolean {
  return (
    state.receiverDefinitionId === endpoint.receiverDefinitionId &&
    samePosition(state.anchor, endpoint.anchor) &&
    state.inputPortId === endpoint.inputPortId &&
    state.target.targetId === targetId
  );
}

function samePosition(first: GridPosition, second: GridPosition): boolean {
  return first.x === second.x && first.y === second.y;
}

function classificationFailure(
  identity: ResolvedDeliveryIdentity,
  reason: BridgeDeliveryFailureReason,
  sourceItemDisposition: BridgeSourceItemDisposition
): BridgeDeliveryClassificationFailure {
  return {
    ok: false,
    identity,
    reason,
    sourceItemDisposition,
    legacyFallback: false
  };
}

function sourceDisposition(
  availability: BridgeItemAvailability
): BridgeSourceItemDisposition {
  return availability === "at-source" ? "retained" : availability;
}

function remainingAmount(
  items: readonly CivilizationItemStack[],
  itemId: ItemId
): number {
  return items.find((item) => item.itemId === itemId)?.amount ?? 0;
}
