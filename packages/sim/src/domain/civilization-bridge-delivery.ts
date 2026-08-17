import type { CivilizationDefinitionPort } from "./civilization-definition";
import type {
  CivilizationLogisticsBridgeDefinitionPort,
  PhysicalReceiverEndpoint,
  TransportDeliveryCandidate
} from "./civilization-logistics-bridge-contract";
import type {
  CivilizationCommandFailureReason,
  CivilizationEvent,
  CivilizationState,
  SupplyTargetId
} from "./civilization-model";
import type { GridPosition } from "./civilization-types";
import {
  classifyBridgeDelivery,
  type BridgeReceiverRuntimeState
} from "./civilization-logistics-bridge-classification";
import { resolveBridgeDelivery } from "./civilization-logistics-bridge-resolution";
import { contributeToProject, findProjectByTarget } from "../systems/civilization-construction";
import { acceptSustainedDelivery } from "../systems/civilization-supply";
import type { MutableCivilizationState } from "../systems/civilization-state";

export type BridgeTransactionFailureReason =
  | "wrong-item"
  | "target-unknown"
  | "target-missing"
  | "target-unavailable"
  | "overdelivery"
  | "item-not-at-source";

export interface BridgeDeliverySourceIdentity {
  readonly position: GridPosition;
  readonly portId: string;
}

export interface BridgeDeliveryReceiverIdentity {
  readonly receiverDefinitionId: string;
  readonly anchor: GridPosition;
  readonly inputPortId: string;
}

export interface BridgeDeliveryDiagnostic {
  readonly ok: boolean;
  readonly source: BridgeDeliverySourceIdentity | null;
  readonly receiver: BridgeDeliveryReceiverIdentity | null;
  readonly targetId: SupplyTargetId | null;
  readonly itemInstanceId: number;
  readonly itemId: string;
  readonly reason?: BridgeTransactionFailureReason;
  readonly accountingPath?:
    | "legacy-hub"
    | "construction"
    | "sustained"
    | "research";
  readonly sourceRetained: boolean;
  readonly tick: number;
  readonly order: number;
}

export interface BridgeDeliveryDraftContext {
  readonly definition: CivilizationLogisticsBridgeDefinitionPort;
  readonly civilizationDefinition: CivilizationDefinitionPort;
  readonly state: MutableCivilizationState;
  readonly consumedItemIds: Set<number>;
  readonly events: CivilizationEvent[];
  readonly legacyHubAvailable: boolean;
  readonly tick: number;
  readonly order: number;
  readonly headquartersStockpileOwnsConstruction?: boolean;
}

export function receiverRuntimeStates(
  state: CivilizationState,
  definition: CivilizationDefinitionPort,
  bridge: CivilizationLogisticsBridgeDefinitionPort
): readonly BridgeReceiverRuntimeState[] {
  return bridge.receiverBindings.map((binding) => {
    const target = state.supplyTargets.find((candidate) => candidate.targetId === binding.targetId);
    const project = findProjectByTarget(state, binding.targetId);
    const isHeadquarters = binding.targetId === definition.headquarters.project.targetId;
    const completed = isHeadquarters
      ? state.headquarters.levelId !== definition.headquarters.initialLevelId
      : state.settlement.stageId !== definition.settlement.dormantStageId;
    const bindingState = completed ? "completed" : project ? "active" : "inactive";
    if (!target || target.phase === "unavailable") {
      return {
        receiverDefinitionId: binding.receiverDefinitionId,
        anchor: { ...binding.anchor },
        inputPortId: binding.inputPortId,
        bindingState,
        target: { targetId: binding.targetId, phase: "unavailable", available: false }
      } satisfies BridgeReceiverRuntimeState;
    }
    if (target.phase === "construction") {
      const construction = project?.project;
      const remainingItems = construction
        ? construction.cost.map((cost) => ({
            itemId: cost.itemId,
            amount: Math.max(0, cost.amount - (construction.contributedItems.find((item) => item.itemId === cost.itemId)?.amount ?? 0))
          }))
        : [];
      return {
        receiverDefinitionId: binding.receiverDefinitionId,
        anchor: { ...binding.anchor },
        inputPortId: binding.inputPortId,
        bindingState,
        target: { targetId: binding.targetId, phase: "construction", available: Boolean(construction), remainingItems }
      } satisfies BridgeReceiverRuntimeState;
    }
    return {
      receiverDefinitionId: binding.receiverDefinitionId,
      anchor: { ...binding.anchor },
      inputPortId: binding.inputPortId,
      bindingState,
      target: { targetId: binding.targetId, phase: "sustained", available: true }
    } satisfies BridgeReceiverRuntimeState;
  });
}

export function applyBridgeDelivery(
  context: BridgeDeliveryDraftContext,
  candidate: TransportDeliveryCandidate
): BridgeDeliveryDiagnostic {
  const resolved = resolveBridgeDelivery(context.definition, candidate);
  if (!resolved.ok) {
    return malformedCandidateDiagnostic(candidate, resolved.reason, context);
  }
  const itemAvailability = context.consumedItemIds.has(candidate.item.id)
    ? "already-consumed"
    : "at-source";
  const classification = classifyBridgeDelivery(context.definition, resolved.identity, {
    receiverStates: receiverRuntimeStates(context.state, context.civilizationDefinition, context.definition),
    legacyHubAvailable: context.legacyHubAvailable,
    itemAvailability
  });
  if (!classification.ok) {
    return failedDiagnostic(resolved.identity, classification.reason, context);
  }
  if (classification.accountingPath === "construction") {
    if (!context.headquartersStockpileOwnsConstruction) {
      const result = contributeToProject(context.state, resolved.identity.targetId, resolved.identity.itemId, 1);
      if (!result.ok) return failedDiagnostic(resolved.identity, mapFailure(result.reason), context);
      context.events.push({ type: "item.delivered", targetId: resolved.identity.targetId, itemId: resolved.identity.itemId, amount: 1 });
    }
  } else if (classification.accountingPath === "sustained") {
    const result = acceptSustainedDelivery(context.state, context.civilizationDefinition, resolved.identity.targetId, resolved.identity.itemId, 1);
    if (!result.ok) return failedDiagnostic(resolved.identity, mapFailure(result.reason), context);
    context.events.push({ type: "item.delivered", targetId: resolved.identity.targetId, itemId: resolved.identity.itemId, amount: 1 });
  }
  context.consumedItemIds.add(candidate.item.id);
  return diagnosticFromIdentity(resolved.identity, context, {
    ok: true,
    accountingPath: classification.accountingPath,
    sourceRetained: false
  });
}

function malformedCandidateDiagnostic(
  candidate: unknown,
  reason: BridgeTransactionFailureReason,
  context: Pick<BridgeDeliveryDraftContext, "tick" | "order">
): BridgeDeliveryDiagnostic {
  const candidateRecord = isRecord(candidate) ? candidate : undefined;
  const itemValue = candidateRecord?.item;
  const item = isRecord(itemValue) ? itemValue : undefined;
  return {
    ok: false,
    source: partialSource(candidate),
    receiver: partialReceiver(candidate),
    targetId: null,
    itemInstanceId: item && typeof item.id === "number" && Number.isSafeInteger(item.id) ? item.id : 0,
    itemId: item && typeof item.itemId === "string" ? item.itemId : "item.unknown",
    reason,
    sourceRetained: true,
    tick: context.tick,
    order: context.order
  };
}

function failedDiagnostic(
  identity: import("./civilization-logistics-bridge-resolution").ResolvedDeliveryIdentity,
  reason: BridgeTransactionFailureReason,
  context: Pick<BridgeDeliveryDraftContext, "tick" | "order">
): BridgeDeliveryDiagnostic {
  return diagnosticFromIdentity(identity, context, {
    ok: false,
    reason,
    sourceRetained: true
  });
}

function diagnosticFromIdentity(
  identity: import("./civilization-logistics-bridge-resolution").ResolvedDeliveryIdentity,
  context: Pick<BridgeDeliveryDraftContext, "tick" | "order">,
  result: Pick<BridgeDeliveryDiagnostic, "ok" | "reason" | "accountingPath" | "sourceRetained">
): BridgeDeliveryDiagnostic {
  return {
    ...result,
    source: cloneSource(identity.source),
    receiver: cloneReceiver(identity.target),
    targetId: identity.targetId,
    itemInstanceId: identity.itemInstanceId,
    itemId: identity.itemId,
    tick: context.tick,
    order: context.order
  };
}

function partialSource(candidate: unknown): BridgeDeliverySourceIdentity | null {
  const candidateRecord = isRecord(candidate) ? candidate : undefined;
  const sourceValue = candidateRecord?.source;
  const source = isRecord(sourceValue) ? sourceValue : undefined;
  const position = isRecord(source?.position) ? source.position : undefined;
  if (!position || typeof position.x !== "number" || typeof position.y !== "number" ||
      !Number.isSafeInteger(position.x) || !Number.isSafeInteger(position.y) || typeof source?.portId !== "string") {
    return null;
  }
  return {
    position: { x: position.x, y: position.y },
    portId: source.portId
  };
}

function partialReceiver(candidate: unknown): BridgeDeliveryReceiverIdentity | null {
  const candidateRecord = isRecord(candidate) ? candidate : undefined;
  const receiverValue = candidateRecord?.receiver;
  const receiver = isRecord(receiverValue) ? receiverValue : undefined;
  const anchor = isRecord(receiver?.anchor) ? receiver.anchor : undefined;
  if (!anchor || typeof anchor.x !== "number" || typeof anchor.y !== "number" ||
      !Number.isSafeInteger(anchor.x) || !Number.isSafeInteger(anchor.y) ||
      typeof receiver?.receiverDefinitionId !== "string" || typeof receiver?.inputPortId !== "string") {
    return null;
  }
  return {
    receiverDefinitionId: receiver.receiverDefinitionId,
    anchor: { x: anchor.x, y: anchor.y },
    inputPortId: receiver.inputPortId
  };
}

function cloneSource(source: TransportDeliveryCandidate["source"]): BridgeDeliverySourceIdentity {
  return { position: { ...source.position }, portId: source.portId };
}

function cloneReceiver(receiver: PhysicalReceiverEndpoint): BridgeDeliveryReceiverIdentity {
  return {
    receiverDefinitionId: receiver.receiverDefinitionId,
    anchor: { ...receiver.anchor },
    inputPortId: receiver.inputPortId
  };
}

function mapFailure(reason: CivilizationCommandFailureReason): BridgeTransactionFailureReason {
  if (reason === "unsupported-delivery-item") return "wrong-item";
  if (reason === "invalid-delivery-amount") return "overdelivery";
  return "target-unavailable";
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function cloneBridgeDeliveryDiagnostic(
  diagnostic: BridgeDeliveryDiagnostic
): BridgeDeliveryDiagnostic {
  return {
    ...diagnostic,
    source: diagnostic.source
      ? { position: { ...diagnostic.source.position }, portId: diagnostic.source.portId }
      : null,
    receiver: diagnostic.receiver
      ? {
          receiverDefinitionId: diagnostic.receiver.receiverDefinitionId,
          anchor: { ...diagnostic.receiver.anchor },
          inputPortId: diagnostic.receiver.inputPortId
        }
      : null
  };
}
