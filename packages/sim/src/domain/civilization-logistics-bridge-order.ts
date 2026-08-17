import type {
  BridgeDeliveryClassification
} from "./civilization-logistics-bridge-classification";
import type {
  BridgeDeliveryResolution,
  ResolvedDeliveryIdentity
} from "./civilization-logistics-bridge-resolution";
import type { TransportDeliveryCandidate } from "./civilization-logistics-bridge-contract";

export interface BridgeDeliveryPlanEntry {
  readonly tick: number;
  readonly resolution: BridgeDeliveryResolution;
  readonly classification: BridgeDeliveryClassification | null;
}

export function compareBridgeDeliveryPlanEntries(
  first: BridgeDeliveryPlanEntry,
  second: BridgeDeliveryPlanEntry
): number {
  const firstIdentity = resolutionIdentity(first.resolution);
  const secondIdentity = resolutionIdentity(second.resolution);
  const firstCandidate = resolutionCandidate(first.resolution);
  const secondCandidate = resolutionCandidate(second.resolution);
  const firstKey = candidateSortKey(firstIdentity, firstCandidate);
  const secondKey = candidateSortKey(secondIdentity, secondCandidate);

  return (
    compareNumber(first.tick, second.tick) ||
    compareOptionalNumber(firstKey.sourceY, secondKey.sourceY) ||
    compareOptionalNumber(firstKey.sourceX, secondKey.sourceX) ||
    compareOptionalAscii(firstKey.sourcePort, secondKey.sourcePort) ||
    compareOptionalNumber(firstKey.targetY, secondKey.targetY) ||
    compareOptionalNumber(firstKey.targetX, secondKey.targetX) ||
    compareOptionalAscii(firstKey.inputPort, secondKey.inputPort) ||
    compareOptionalAscii(firstKey.receiverDefinitionId, secondKey.receiverDefinitionId) ||
    compareOptionalAscii(firstKey.targetId, secondKey.targetId) ||
    compareOptionalAscii(firstKey.itemId, secondKey.itemId) ||
    compareOptionalNumber(firstKey.itemInstanceId, secondKey.itemInstanceId)
  );
}

export function sortBridgeDeliveryPlanEntries(
  entries: readonly BridgeDeliveryPlanEntry[]
): readonly BridgeDeliveryPlanEntry[] {
  return [...entries].sort(compareBridgeDeliveryPlanEntries);
}

export interface BridgeTickPublicationBoundary {
  readonly stateSwap: "one-after-post-validation";
  readonly result: "after-state-swap";
  readonly event: "after-state-swap";
  readonly query: "after-state-swap";
  readonly failedWholeTick: "discard-without-publication";
}

export interface BridgeTickPlan {
  readonly tick: number;
  readonly accepted: readonly BridgeDeliveryPlanEntry[];
  readonly rejected: readonly BridgeDeliveryPlanEntry[];
  readonly publication: BridgeTickPublicationBoundary;
}

/** Pure plan data only; D owns draft application and authoritative state swap. */
export function createBridgeTickPlan(
  tick: number,
  entries: readonly BridgeDeliveryPlanEntry[]
): BridgeTickPlan {
  if (!Number.isSafeInteger(tick) || tick < 0) {
    throw new Error("bridge plan tick is invalid");
  }
  for (const entry of entries) validatePlanEntry(tick, entry);
  const ordered = sortBridgeDeliveryPlanEntries(entries);
  return {
    tick,
    accepted: ordered.filter((entry) => entry.classification?.ok === true),
    rejected: ordered.filter((entry) => entry.classification?.ok !== true),
    publication: {
      stateSwap: "one-after-post-validation",
      result: "after-state-swap",
      event: "after-state-swap",
      query: "after-state-swap",
      failedWholeTick: "discard-without-publication"
    }
  };
}

function validatePlanEntry(
  planTick: number,
  entry: BridgeDeliveryPlanEntry
): void {
  if (entry.tick !== planTick) {
    throw new Error("bridge plan entry tick does not match the plan");
  }
  if (!entry.resolution.ok) {
    if (entry.classification !== null) {
      throw new Error("unresolved bridge delivery cannot have a classification");
    }
    return;
  }
  if (!entry.classification || !sameIdentity(entry.resolution.identity, entry.classification.identity)) {
    throw new Error("bridge plan classification identity does not match resolution");
  }
}

function sameIdentity(
  first: ResolvedDeliveryIdentity,
  second: ResolvedDeliveryIdentity
): boolean {
  return (
    first.itemInstanceId === second.itemInstanceId &&
    first.itemId === second.itemId &&
    first.targetId === second.targetId &&
    first.source.portId === second.source.portId &&
    samePosition(first.source.position, second.source.position) &&
    first.target.receiverDefinitionId === second.target.receiverDefinitionId &&
    first.target.inputPortId === second.target.inputPortId &&
    samePosition(first.target.anchor, second.target.anchor)
  );
}

function samePosition(
  first: { readonly x: number; readonly y: number },
  second: { readonly x: number; readonly y: number }
): boolean {
  return first.x === second.x && first.y === second.y;
}

function resolutionIdentity(
  resolution: BridgeDeliveryResolution
): ResolvedDeliveryIdentity | null {
  return resolution.ok ? resolution.identity : null;
}

function resolutionCandidate(
  resolution: BridgeDeliveryResolution
): TransportDeliveryCandidate | null {
  return resolution.ok
    ? {
        source: resolution.identity.source,
        receiver: resolution.identity.target,
        item: {
          id: resolution.identity.itemInstanceId,
          itemId: resolution.identity.itemId
        }
    }
    : resolution.candidate;
}

interface CandidateSortKey {
  readonly sourceY: number | undefined;
  readonly sourceX: number | undefined;
  readonly sourcePort: string | undefined;
  readonly targetY: number | undefined;
  readonly targetX: number | undefined;
  readonly inputPort: string | undefined;
  readonly receiverDefinitionId: string | undefined;
  readonly targetId: string | undefined;
  readonly itemId: string | undefined;
  readonly itemInstanceId: number | undefined;
}

function candidateSortKey(
  identity: ResolvedDeliveryIdentity | null,
  candidate: TransportDeliveryCandidate | null
): CandidateSortKey {
  return {
    sourceY: identity?.source.position.y ?? candidate?.source.position.y,
    sourceX: identity?.source.position.x ?? candidate?.source.position.x,
    sourcePort: identity?.source.portId ?? candidate?.source.portId,
    targetY: identity?.target.anchor.y ?? candidate?.receiver.anchor.y,
    targetX: identity?.target.anchor.x ?? candidate?.receiver.anchor.x,
    inputPort: identity?.target.inputPortId ?? candidate?.receiver.inputPortId,
    receiverDefinitionId:
      identity?.target.receiverDefinitionId ?? candidate?.receiver.receiverDefinitionId,
    targetId: identity?.targetId,
    itemId: identity?.itemId ?? candidate?.item.itemId,
    itemInstanceId: identity?.itemInstanceId ?? candidate?.item.id
  };
}

function compareNumber(first: number, second: number): number {
  return first < second ? -1 : first > second ? 1 : 0;
}

function compareOptionalNumber(
  first: number | undefined,
  second: number | undefined
): number {
  if (first === undefined) return second === undefined ? 0 : -1;
  if (second === undefined) return 1;
  return compareNumber(first, second);
}

function compareOptionalAscii(
  first: string | undefined,
  second: string | undefined
): number {
  if (first === undefined) return second === undefined ? 0 : -1;
  if (second === undefined) return 1;
  return compareAscii(first, second);
}

/** Explicit code-unit comparison avoids locale-dependent ordering. */
function compareAscii(first: string, second: string): number {
  const length = Math.min(first.length, second.length);
  for (let index = 0; index < length; index += 1) {
    const firstCode = first.charCodeAt(index);
    const secondCode = second.charCodeAt(index);
    if (firstCode !== secondCode) return firstCode < secondCode ? -1 : 1;
  }
  return compareNumber(first.length, second.length);
}
