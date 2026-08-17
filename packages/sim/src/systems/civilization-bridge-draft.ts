import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type {
  CivilizationLogisticsBridgeDefinitionPort,
  TransportDeliveryCandidate
} from "../domain/civilization-logistics-bridge-contract";
import type {
  CivilizationCommandFailureReason,
  CivilizationEvent,
  CivilizationState,
  ConstructionProjectId
} from "../domain/civilization-model";
import { cloneCivilizationState, type MutableCivilizationState } from "./civilization-state";
import { validateCivilizationState, type ValidatedCivilizationState } from "./civilization-state-validation";
import {
  applyBridgeDelivery,
  type BridgeDeliveryDiagnostic
} from "../domain/civilization-bridge-delivery";
import { authorizeConstruction } from "./civilization-construction";
import { authorizeEraTransition } from "./civilization-era";

export interface CivilizationBridgeDraft {
  readonly state: MutableCivilizationState;
  readonly consumedItemIds: Set<number>;
  readonly events: CivilizationEvent[];
  readonly diagnostics: BridgeDeliveryDiagnostic[];
}

export function createCivilizationBridgeDraft(
  state: CivilizationState
): CivilizationBridgeDraft {
  return {
    state: cloneCivilizationState(state) as MutableCivilizationState,
    consumedItemIds: new Set<number>(),
    events: [],
    diagnostics: []
  };
}

export function applyCandidateToDraft(
  draft: CivilizationBridgeDraft,
  civilizationDefinition: CivilizationDefinitionPort,
  bridgeDefinition: CivilizationLogisticsBridgeDefinitionPort,
  candidate: TransportDeliveryCandidate,
  legacyHubAvailable: boolean,
  tick = 0,
  order = draft.diagnostics.length,
  headquartersStockpileOwnsConstruction = false
): BridgeDeliveryDiagnostic {
  const diagnostic = applyBridgeDelivery(
    {
      definition: bridgeDefinition,
      civilizationDefinition,
      state: draft.state,
      consumedItemIds: draft.consumedItemIds,
      events: draft.events,
      legacyHubAvailable,
      tick,
      order,
      headquartersStockpileOwnsConstruction
    },
    candidate
  );
  draft.diagnostics.push(diagnostic);
  return diagnostic;
}

export function validateCivilizationBridgeDraft(
  draft: CivilizationBridgeDraft,
  definition: CivilizationDefinitionPort
): ValidatedCivilizationState {
  return validateCivilizationState(draft.state, definition);
}

export type CivilizationCommandDraft =
  | { readonly ok: false; readonly reason: CivilizationCommandFailureReason }
  | { readonly ok: true; readonly state: MutableCivilizationState; readonly events: readonly CivilizationEvent[] };

export function prepareConstructionCommand(
  state: CivilizationState,
  definition: CivilizationDefinitionPort,
  projectId: ConstructionProjectId
): CivilizationCommandDraft {
  const targetId = projectId === definition.headquarters.project.projectId
    ? definition.headquarters.project.targetId
    : projectId === definition.settlement.project.projectId
      ? definition.settlement.project.targetId
      : null;
  if (!targetId) return { ok: false, reason: "unknown-project" };
  const working = cloneCivilizationState(state) as MutableCivilizationState;
  const result = authorizeConstruction(working, definition, projectId, targetId);
  return result.ok ? { ok: true, state: working, events: [] } : result;
}

export function prepareEraTransitionCommand(
  state: CivilizationState,
  definition: CivilizationDefinitionPort
): CivilizationCommandDraft {
  const working = cloneCivilizationState(state) as MutableCivilizationState;
  const events: CivilizationEvent[] = [];
  const result = authorizeEraTransition(
    working,
    definition,
    definition.transition.fromEraId,
    definition.transition.toEraId,
    events
  );
  return result.ok ? { ok: true, state: working, events } : result;
}

/** Validates draft diagnostics before the whole-tick commit can publish them. */
export function isValidBridgeDeliveryDiagnostic(
  diagnostic: BridgeDeliveryDiagnostic,
  order: number,
  tick: number,
  bridge: CivilizationLogisticsBridgeDefinitionPort | null
): boolean {
  const record = isRecord(diagnostic)
    ? diagnostic as unknown as Record<string, unknown>
    : undefined;
  if (!record || !hasExactDiagnosticKeys(record, diagnostic)) return false;
  if (typeof diagnostic.ok !== "boolean" || diagnostic.tick !== tick || diagnostic.order !== order ||
      typeof diagnostic.itemId !== "string" || diagnostic.itemId.length === 0 ||
      !Number.isSafeInteger(diagnostic.itemInstanceId) || diagnostic.itemInstanceId < 0 ||
      typeof diagnostic.sourceRetained !== "boolean") return false;
  const resolved = diagnostic.targetId !== null;
  if (resolved !== (diagnostic.source !== null && diagnostic.receiver !== null)) return false;
  if (resolved && (typeof diagnostic.targetId !== "string" || diagnostic.targetId.length === 0 ||
      !validSourceIdentity(diagnostic.source) || !validReceiverIdentity(diagnostic.receiver) ||
      !matchesBridgeBinding(diagnostic, bridge))) return false;
  if (!resolved && diagnostic.ok) return false;
  if (diagnostic.ok) {
    return !diagnostic.sourceRetained && diagnostic.reason === undefined &&
      diagnostic.accountingPath !== undefined;
  }
  if (!diagnostic.sourceRetained || diagnostic.reason === undefined ||
      !isFailureReason(diagnostic.reason)) return false;
  return diagnostic.accountingPath === undefined;
}

function hasExactDiagnosticKeys(
  record: Record<string, unknown>,
  diagnostic: BridgeDeliveryDiagnostic
): boolean {
  const expected = ["ok", "source", "receiver", "targetId", "itemInstanceId", "itemId", "sourceRetained", "tick", "order"];
  if (diagnostic.reason !== undefined) expected.push("reason");
  if (diagnostic.accountingPath !== undefined) expected.push("accountingPath");
  const actual = Object.keys(record).sort();
  expected.sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function validSourceIdentity(source: BridgeDeliveryDiagnostic["source"]): boolean {
  return source !== null && hasExactKeys(source as unknown as Record<string, unknown>, ["position", "portId"]) &&
    validPosition(source.position) && typeof source.portId === "string" && source.portId.length > 0;
}

function validReceiverIdentity(receiver: BridgeDeliveryDiagnostic["receiver"]): boolean {
  return receiver !== null && hasExactKeys(receiver as unknown as Record<string, unknown>, ["receiverDefinitionId", "anchor", "inputPortId"]) &&
    validPosition(receiver.anchor) && typeof receiver.receiverDefinitionId === "string" && receiver.receiverDefinitionId.length > 0 &&
    typeof receiver.inputPortId === "string" && receiver.inputPortId.length > 0;
}

function validPosition(value: unknown): boolean {
  const position = isRecord(value) ? value : undefined;
  return Boolean(position && hasExactKeys(position, ["x", "y"]) &&
    Number.isSafeInteger(position.x) && Number.isSafeInteger(position.y));
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function isFailureReason(value: unknown): boolean {
  return value === "wrong-item" || value === "target-unknown" || value === "target-missing" ||
    value === "target-unavailable" || value === "overdelivery" || value === "item-not-at-source";
}

function matchesBridgeBinding(
  diagnostic: BridgeDeliveryDiagnostic,
  bridge: CivilizationLogisticsBridgeDefinitionPort | null
): boolean {
  if (!bridge || !diagnostic.receiver || diagnostic.targetId === null) return false;
  return bridge.receiverBindings.some((binding) =>
    binding.receiverDefinitionId === diagnostic.receiver!.receiverDefinitionId &&
    binding.targetId === diagnostic.targetId &&
    binding.inputPortId === diagnostic.receiver!.inputPortId &&
    binding.anchor.x === diagnostic.receiver!.anchor.x &&
    binding.anchor.y === diagnostic.receiver!.anchor.y);
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
