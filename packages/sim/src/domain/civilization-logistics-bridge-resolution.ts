import type {
  CivilizationLogisticsBridgeDefinitionPort,
  CivilizationReceiverBindingDefinition,
  PhysicalReceiverEndpoint,
  TransportDeliveryCandidate
} from "./civilization-logistics-bridge-contract";
import type { SupplyTargetId } from "./civilization-model";
import type { GridPosition, ItemId } from "./civilization-types";
import type { ItemState } from "./simulation-model";

export type BridgeDeliveryFailureReason =
  | "wrong-item"
  | "target-unknown"
  | "target-missing"
  | "target-unavailable"
  | "overdelivery"
  | "item-not-at-source";

export type BridgeItemAvailability =
  | "at-source"
  | "already-consumed"
  | "missing";

export type BridgeSourceItemDisposition =
  | "retained"
  | "already-consumed"
  | "missing";

export interface ResolvedDeliveryIdentity {
  readonly itemInstanceId: ItemState["id"];
  readonly itemId: ItemId;
  readonly source: TransportDeliveryCandidate["source"];
  readonly target: PhysicalReceiverEndpoint;
  readonly targetId: SupplyTargetId;
}

export interface BridgeDeliveryResolutionSuccess {
  readonly ok: true;
  readonly identity: ResolvedDeliveryIdentity;
}

export interface BridgeDeliveryResolutionFailure {
  readonly ok: false;
  readonly reason: Exclude<BridgeDeliveryFailureReason, "wrong-item">;
  readonly candidate: TransportDeliveryCandidate | null;
  readonly sourceItemDisposition: "retained";
  readonly legacyFallback: false;
}

export type BridgeDeliveryResolution =
  | BridgeDeliveryResolutionSuccess
  | BridgeDeliveryResolutionFailure;

/** Resolves only the physical endpoint to its semantic target identity. */
export function resolveBridgeDelivery(
  definition: CivilizationLogisticsBridgeDefinitionPort,
  candidate: TransportDeliveryCandidate
): BridgeDeliveryResolution {
  if (!candidateShapeIsClosed(candidate)) {
    return resolutionFailure(null, "target-unknown");
  }
  const matchingBindings = definition.receiverBindings.filter((binding) =>
    sameReceiverEndpoint(binding, candidate.receiver)
  );
  if (matchingBindings.length !== 1) {
    return resolutionFailure(candidate, "target-unknown");
  }

  const binding = matchingBindings[0];
  if (!binding) return resolutionFailure(candidate, "target-unknown");
  return {
    ok: true,
    identity: {
      itemInstanceId: candidate.item.id,
      itemId: candidate.item.itemId,
      source: candidate.source,
      target: candidate.receiver,
      targetId: binding.targetId
    }
  };
}

export function sameReceiverEndpoint(
  binding: CivilizationReceiverBindingDefinition,
  endpoint: PhysicalReceiverEndpoint
): boolean {
  return (
    binding.receiverDefinitionId === endpoint.receiverDefinitionId &&
    samePosition(binding.anchor, endpoint.anchor) &&
    binding.inputPortId === endpoint.inputPortId
  );
}

function candidateShapeIsClosed(
  candidate: unknown
): candidate is TransportDeliveryCandidate {
  if (!isRecord(candidate)) return false;
  const source = candidate.source;
  const receiver = candidate.receiver;
  const item = candidate.item;
  if (!isRecord(source) || !isRecord(receiver) || !isRecord(item)) return false;
  const position = source.position;
  const anchor = receiver.anchor;
  if (!isRecord(position) || !isRecord(anchor)) return false;
  return (
    hasExactKeys(candidate, ["item", "receiver", "source"]) &&
    hasExactKeys(source, ["portId", "position"]) &&
    hasExactKeys(position, ["x", "y"]) &&
    hasExactKeys(receiver, [
      "anchor",
      "inputPortId",
      "receiverDefinitionId"
    ]) &&
    hasExactKeys(anchor, ["x", "y"]) &&
    hasExactKeys(item, ["id", "itemId"]) &&
    typeof item.id === "number" &&
    Number.isSafeInteger(item.id) &&
    item.id > 0 &&
    Number.isSafeInteger(position.x) &&
    Number.isSafeInteger(position.y) &&
    Number.isSafeInteger(anchor.x) &&
    Number.isSafeInteger(anchor.y) &&
    typeof source.portId === "string" &&
    source.portId.length > 0 &&
    typeof receiver.receiverDefinitionId === "string" &&
    receiver.receiverDefinitionId.length > 0 &&
    typeof receiver.inputPortId === "string" &&
    receiver.inputPortId.length > 0 &&
    typeof item.itemId === "string" &&
    item.itemId.length > 0
  );
}

function samePosition(first: GridPosition, second: GridPosition): boolean {
  return first.x === second.x && first.y === second.y;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function hasExactKeys(
  value: Record<string, unknown>,
  expected: readonly string[]
): boolean {
  const actual = Object.keys(value).sort();
  const sortedExpected = [...expected].sort();
  return (
    actual.length === sortedExpected.length &&
    actual.every((key, index) => key === sortedExpected[index])
  );
}

function resolutionFailure(
  candidate: TransportDeliveryCandidate | null,
  reason: Exclude<BridgeDeliveryFailureReason, "wrong-item">
): BridgeDeliveryResolutionFailure {
  return {
    ok: false,
    reason,
    candidate,
    sourceItemDisposition: "retained",
    legacyFallback: false
  };
}
