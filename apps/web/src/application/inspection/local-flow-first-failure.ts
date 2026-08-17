import type {
  BuildingSnapshot,
  GridPosition,
  OutputEdgeInspection
} from "@fluxloom/sim";
import type {
  LocalFlowFailure,
  LocalFlowFailureReason,
  LocalFlowSlot
} from "./local-flow-model";

interface FailureCandidate {
  readonly reason: LocalFlowFailureReason;
  readonly relatedPosition: GridPosition | null;
}

const FAILURE_PRIORITY: Readonly<
  Record<LocalFlowFailureReason, number>
> = {
  "wrong-input-side": 0,
  "unsupported-item": 1,
  "missing-input": 2,
  "target-full": 3,
  "no-receiver": 4,
  "disconnected-output": 5,
  "blocked-output": 6
};

export function selectFirstLocalFlowFailure(
  selected: BuildingSnapshot,
  edgeA: OutputEdgeInspection | null,
  slotB: LocalFlowSlot,
  buildingB: BuildingSnapshot | null,
  edgeB: OutputEdgeInspection | null,
  slotC: LocalFlowSlot,
  buildingC: BuildingSnapshot | null
): LocalFlowFailure | null {
  const selectedInputFailure = inboundFailureFrom(
    selected,
    null
  );
  if (selectedInputFailure) {
    return failureAt(
      0,
      selected.position,
      selectedInputFailure
    );
  }
  if (selected.diagnostic.state === "waiting-input") {
    return failureAt(0, selected.position, {
      reason: "missing-input",
      relatedPosition: null
    });
  }

  const firstAtB = preferredFailure([
    edgeFailure(edgeA),
    outputFallback(edgeA, selected),
    buildingB && canUseInboundFallback(edgeA)
      ? inboundFailureFrom(buildingB, selected.position)
      : null
  ]);
  if (firstAtB && slotB.position) {
    return failureAt(1, slotB.position, firstAtB);
  }

  const firstAtC = preferredFailure([
    edgeFailure(edgeB),
    buildingB ? outputFallback(edgeB, buildingB) : null,
    buildingB &&
    buildingC &&
    canUseInboundFallback(edgeB)
      ? inboundFailureFrom(buildingC, buildingB.position)
      : null
  ]);
  return firstAtC && slotC.position
    ? failureAt(2, slotC.position, firstAtC)
    : null;
}

function canUseInboundFallback(
  inspection: OutputEdgeInspection | null
): boolean {
  return (
    inspection === null ||
    inspection.status === "unknown"
  );
}

function inboundFailureFrom(
  building: BuildingSnapshot,
  upstreamPosition: GridPosition | null
): FailureCandidate | null {
  const { diagnostic } = building;
  if (
    diagnostic.state !== "invalid-input" ||
    !diagnostic.reason
  ) {
    return null;
  }
  const activeRejection =
    diagnostic.lastRejection?.reason === diagnostic.reason
      ? diagnostic.lastRejection
      : null;
  const relatedPosition =
    activeRejection?.otherPosition ?? null;
  if (
    upstreamPosition &&
    !samePosition(relatedPosition, upstreamPosition)
  ) {
    return null;
  }
  return {
    reason: diagnostic.reason,
    relatedPosition: relatedPosition
      ? { ...relatedPosition }
      : null
  };
}

function edgeFailure(
  inspection: OutputEdgeInspection | null
): FailureCandidate | null {
  if (
    inspection?.status !== "rejected" &&
    inspection?.status !== "disconnected"
  ) {
    return null;
  }
  return {
    reason: inspection.reason,
    relatedPosition: null
  };
}

function outputFallback(
  inspection: OutputEdgeInspection | null,
  source: BuildingSnapshot
): FailureCandidate | null {
  if (inspection?.status !== "unknown") return null;
  if (source.diagnostic.state === "disconnected-output") {
    return {
      reason: "disconnected-output",
      relatedPosition: null
    };
  }
  if (source.diagnostic.state === "blocked-output") {
    return {
      reason: "blocked-output",
      relatedPosition: null
    };
  }
  return null;
}

function preferredFailure(
  candidates: readonly (FailureCandidate | null)[]
): FailureCandidate | null {
  let preferred: FailureCandidate | null = null;
  for (const candidate of candidates) {
    if (
      candidate &&
      (!preferred ||
        FAILURE_PRIORITY[candidate.reason] <
          FAILURE_PRIORITY[preferred.reason])
    ) {
      preferred = candidate;
    }
  }
  return preferred;
}

function failureAt(
  slotIndex: 0 | 1 | 2,
  position: GridPosition,
  candidate: FailureCandidate
): LocalFlowFailure {
  return {
    slotIndex,
    reason: candidate.reason,
    position: { ...position },
    relatedPosition: candidate.relatedPosition
      ? { ...candidate.relatedPosition }
      : null
  };
}

function samePosition(
  first: GridPosition | null,
  second: GridPosition | null
): boolean {
  return (
    first !== null &&
    second !== null &&
    first.x === second.x &&
    first.y === second.y
  );
}
