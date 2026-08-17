import type { CivilizationDefinitionPort } from "../domain/civilization-definition";
import type {
  CivilizationLogisticsBridgeDefinitionPort,
  TransportDeliveryCandidate
} from "../domain/civilization-logistics-bridge-contract";
import type {
  CivilizationEvent,
  CivilizationEventEnvelope,
  CivilizationState
} from "../domain/civilization-model";
import type { BridgeDeliveryDiagnostic } from "../domain/civilization-bridge-delivery";
import {
  applyCandidateToDraft,
  createCivilizationBridgeDraft,
  validateCivilizationBridgeDraft,
  type CivilizationBridgeDraft
} from "./civilization-bridge-draft";
import type { ObjectiveTechnologyMappingPort } from "../domain/civilization-logistics-bridge-composition";
import { validateCivilizationState } from "./civilization-state-validation";
import type { MutableCivilizationState } from "./civilization-state";

export interface CivilizationBridgeTransactionInput {
  readonly state: CivilizationState;
  readonly definition: CivilizationDefinitionPort;
  readonly bridge: CivilizationLogisticsBridgeDefinitionPort;
  readonly candidates: readonly TransportDeliveryCandidate[];
  readonly legacyHubAvailable: boolean;
  readonly tick?: number;
  readonly afterPhysicalAccounting?: (draft: CivilizationBridgeDraft) => void;
  readonly forceValidationFailure?: boolean;
}

export interface CivilizationBridgeTransactionSuccess {
  readonly ok: true;
  readonly state: CivilizationState;
  readonly diagnostics: readonly BridgeDeliveryDiagnostic[];
  readonly events: readonly CivilizationEvent[];
}

export interface CivilizationBridgeTransactionFailure {
  readonly ok: false;
  readonly reason: "whole-tick-invariant-failed";
  readonly diagnostics: readonly BridgeDeliveryDiagnostic[];
  readonly events: readonly [];
}

export type CivilizationBridgeTransactionResult =
  | CivilizationBridgeTransactionSuccess
  | CivilizationBridgeTransactionFailure;

export function commitCivilizationEvents(
  state: CivilizationState & { nextEventId: number },
  events: readonly CivilizationEvent[]
): readonly CivilizationEventEnvelope[] {
  return events.map((event, sequenceInTick) => ({
    eventId: state.nextEventId++,
    tick: state.tick,
    sequenceInTick,
    event
  }));
}

export function commitCivilizationCommand(
  state: MutableCivilizationState,
  definition: CivilizationDefinitionPort,
  events: readonly CivilizationEvent[]
): { readonly state: MutableCivilizationState; readonly events: readonly CivilizationEventEnvelope[] } {
  const envelopes = commitCivilizationEvents(state, events);
  return {
    state: validateCivilizationState(state, definition) as MutableCivilizationState,
    events: envelopes
  };
}

/** Runs physical candidate accounting on a private draft and validates once. */
export function runCivilizationBridgeTransaction(
  input: CivilizationBridgeTransactionInput
): CivilizationBridgeTransactionResult {
  const draft = createCivilizationBridgeDraft(input.state);
  const ordered = [...input.candidates].sort(compareCandidates);
  for (const [order, candidate] of ordered.entries()) {
    applyCandidateToDraft(
      draft,
      input.definition,
      input.bridge,
      candidate,
      input.legacyHubAvailable,
      input.tick ?? 0,
      order
    );
  }
  try {
    input.afterPhysicalAccounting?.(draft);
    if (input.forceValidationFailure) throw new Error("forced whole-tick invariant failure");
    const validated = validateCivilizationBridgeDraft(draft, input.definition);
    return {
      ok: true,
      state: validated,
      diagnostics: draft.diagnostics,
      events: draft.events
    };
  } catch {
    return {
      ok: false,
      reason: "whole-tick-invariant-failed",
      diagnostics: draft.diagnostics,
      events: []
    };
  }
}

function compareCandidates(
  first: TransportDeliveryCandidate,
  second: TransportDeliveryCandidate
): number {
  const firstKey = candidateOrderKey(first);
  const secondKey = candidateOrderKey(second);
  return firstKey.malformed - secondKey.malformed ||
    firstKey.sourceY - secondKey.sourceY ||
    firstKey.sourceX - secondKey.sourceX ||
    compareAscii(firstKey.sourcePort, secondKey.sourcePort) ||
    firstKey.receiverY - secondKey.receiverY ||
    firstKey.receiverX - secondKey.receiverX ||
    compareAscii(firstKey.inputPort, secondKey.inputPort) ||
    compareAscii(firstKey.receiverDefinitionId, secondKey.receiverDefinitionId) ||
    compareAscii(firstKey.itemId, secondKey.itemId) ||
    firstKey.itemInstanceId - secondKey.itemInstanceId;
}

interface CandidateOrderKey {
  readonly malformed: 0 | 1;
  readonly sourceY: number;
  readonly sourceX: number;
  readonly sourcePort: string;
  readonly receiverY: number;
  readonly receiverX: number;
  readonly inputPort: string;
  readonly receiverDefinitionId: string;
  readonly itemId: string;
  readonly itemInstanceId: number;
}

function candidateOrderKey(candidate: unknown): CandidateOrderKey {
  const record = asRecord(candidate);
  const source = asRecord(record?.source);
  const sourcePosition = asRecord(source?.position);
  const receiver = asRecord(record?.receiver);
  const anchor = asRecord(receiver?.anchor);
  const item = asRecord(record?.item);
  const sourceX = readSafeInteger(sourcePosition?.x);
  const sourceY = readSafeInteger(sourcePosition?.y);
  const receiverX = readSafeInteger(anchor?.x);
  const receiverY = readSafeInteger(anchor?.y);
  const itemInstanceId = readSafeInteger(item?.id);
  const sourcePort = readString(source?.portId);
  const inputPort = readString(receiver?.inputPortId);
  const receiverDefinitionId = readString(receiver?.receiverDefinitionId);
  const itemId = readString(item?.itemId);
  const malformed = sourceX === Number.MAX_SAFE_INTEGER ||
    sourceY === Number.MAX_SAFE_INTEGER ||
    receiverX === Number.MAX_SAFE_INTEGER ||
    receiverY === Number.MAX_SAFE_INTEGER ||
    itemInstanceId === Number.MAX_SAFE_INTEGER ||
    sourcePort === "" || inputPort === "" || receiverDefinitionId === "" || itemId === ""
    ? 1
    : 0;
  return {
    malformed,
    sourceY,
    sourceX,
    sourcePort,
    receiverY,
    receiverX,
    inputPort,
    receiverDefinitionId,
    itemId,
    itemInstanceId
  };
}

function asRecord(value: unknown): Record<string, unknown> | undefined {
  return typeof value === "object" && value !== null && !Array.isArray(value)
    ? value as Record<string, unknown>
    : undefined;
}

function readSafeInteger(value: unknown): number {
  return typeof value === "number" && Number.isSafeInteger(value) ? value : Number.MAX_SAFE_INTEGER;
}

function readString(value: unknown): string {
  return typeof value === "string" ? value : "";
}

function compareAscii(first: string, second: string): number {
  const length = Math.min(first.length, second.length);
  for (let index = 0; index < length; index += 1) {
    const a = first.charCodeAt(index);
    const b = second.charCodeAt(index);
    if (a !== b) return a < b ? -1 : 1;
  }
  return first.length - second.length;
}

export function bridgeMappingIsReadonly(
  mapping: ObjectiveTechnologyMappingPort | undefined
): boolean {
  return mapping === undefined || Object.isFrozen(mapping) || Object.isFrozen(mapping.mappings);
}

const CIVILIZATION_EVENT_FIELDS = new Map<string, readonly string[]>([
  ["technology.completed", ["type", "technologyId"]],
  ["construction.started", ["type", "projectId", "targetId"]],
  ["construction.paused", ["type", "projectId", "targetId", "reason"]],
  ["construction.resumed", ["type", "projectId", "targetId"]],
  ["construction.stage-completed", ["type", "projectId", "targetId"]],
  ["headquarters.level-completed", ["type", "headquartersId", "levelId"]],
  ["item.delivered", ["type", "targetId", "itemId", "amount"]],
  ["settlement.supply-qualified", ["type", "targetId", "itemId", "currentRatePerMinute", "targetRatePerMinute"]],
  ["settlement.supply-lost", ["type", "targetId", "itemId", "reason"]],
  ["settlement.stage-completed", ["type", "settlementId", "stageId"]],
  ["era.qualified", ["type", "eraId"]],
  ["era.transition-authorized", ["type", "fromEraId", "toEraId"]],
  ["era.activated", ["type", "eraId"]],
  ["content.unlocked", ["type", "grantedContentIds"]]
]);

/** Validates event envelopes before the whole-tick commit can publish them. */
export function validateCivilizationEventEnvelopes(
  envelopes: readonly CivilizationEventEnvelope[],
  tick: number
): boolean {
  return envelopes.every((envelope, index) =>
    Number.isSafeInteger(envelope.eventId) && envelope.eventId > 0 &&
    envelope.tick === tick && envelope.sequenceInTick === index &&
    isValidCivilizationEvent(envelope.event));
}

function isValidCivilizationEvent(value: unknown): value is CivilizationEvent {
  const record = asRecord(value);
  const type = typeof record?.type === "string" ? record.type : undefined;
  const expected = type ? CIVILIZATION_EVENT_FIELDS.get(type) : undefined;
  if (!record || !expected || !hasExactKeys(record, expected)) return false;
  for (const [key, field] of Object.entries(record)) {
    if (key === "type") continue;
    if (["amount", "currentRatePerMinute", "targetRatePerMinute"].includes(key)) {
      if (typeof field !== "number" || !Number.isSafeInteger(field) || field <= 0) return false;
    } else if (key === "grantedContentIds") {
      if (!Array.isArray(field) || field.some((id) => !isNonEmptyString(id))) return false;
    } else if (!isNonEmptyString(field)) {
      return false;
    }
  }
  if (type === "construction.paused" && record.reason !== "waiting-materials") return false;
  if (type === "settlement.supply-lost" && record.reason !== "below-target-rate" && record.reason !== "grace-expired") return false;
  return true;
}

function hasExactKeys(value: Record<string, unknown>, keys: readonly string[]): boolean {
  const actual = Object.keys(value).sort();
  const expected = [...keys].sort();
  return actual.length === expected.length && actual.every((key, index) => key === expected[index]);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === "string" && value.length > 0;
}
