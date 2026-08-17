import {
  type BuildingDiagnostic,
  type BuildingRuntimeKind,
  type BuildingSnapshot,
  type Direction,
  type GridPosition,
  type ItemId,
  type OutputEdgeInspection,
  type OutputEdgeTarget,
  type TransferRejectionReason
} from "@fluxloom/sim";
import { vi } from "vitest";

interface BuildingOptions {
  readonly runtimeKind?: Exclude<
    BuildingRuntimeKind,
    "splitter" | "splitter-four-phase" | "passive"
  >;
  readonly itemId?: ItemId | null;
  readonly state?: BuildingDiagnostic["state"];
  readonly reason?: TransferRejectionReason | null;
  readonly lastRejection?: BuildingDiagnostic["lastRejection"];
}

export function building(
  position: GridPosition,
  direction: Direction,
  options: BuildingOptions = {}
): BuildingSnapshot {
  const kind = options.runtimeKind ?? "belt";
  const item =
    options.itemId === undefined ||
    options.itemId === null
      ? null
      : {
          id: 1,
          itemId: options.itemId,
          progress: 1_000
        };
  const common = {
    buildingId:
      kind === "extractor"
        ? ("building.extractor" as const)
        : kind === "tuner"
          ? ("building.processor.material-converter" as const)
          : ("building.belt" as const),
    kind,
    position: { ...position },
    direction,
    diagnostic: {
      state: options.state ?? "ready",
      reason: options.reason ?? null,
      stateSinceTick: 0,
      stateDurationTicks: 0,
      blockedTicks: 0,
      lastRejection: options.lastRejection ?? null,
      recipeId: null,
      theoreticalRatePerMinute: null,
      currentRatePerMinute: 0,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
  if (kind === "extractor") {
    return {
      ...common,
      kind,
      sourceStates: [
        {
          position: { ...position },
          cycleTicks: 0
        }
      ],
      outputQueue: item ? [item] : []
    };
  }
  if (kind === "tuner") {
    return {
      ...common,
      kind,
      item,
      processingTicks: 0
    };
  }
  return { ...common, kind, item };
}

export function rejection(
  reason: TransferRejectionReason,
  otherPosition: GridPosition | null
): BuildingDiagnostic["lastRejection"] {
  return {
    reason,
    tick: 1,
    otherPosition: otherPosition
      ? { ...otherPosition }
      : null
  };
}

export function buildingTarget(
  snapshot: BuildingSnapshot
): Extract<
  OutputEdgeTarget,
  { readonly kind: "building" }
> {
  return {
    kind: "building",
    position: { ...snapshot.position },
    buildingId: snapshot.buildingId,
    runtimeKind: snapshot.kind
  };
}

export function acceptingEdge(
  sourcePosition: GridPosition,
  target: Exclude<
    OutputEdgeTarget,
    { readonly kind: "empty" }
  >,
  itemId: ItemId
): OutputEdgeInspection {
  return {
    status: "accepting",
    sourcePosition: { ...sourcePosition },
    itemId,
    target
  };
}

export function rejectedEdge(
  sourcePosition: GridPosition,
  target: Extract<
    OutputEdgeTarget,
    { readonly kind: "building" }
  >,
  itemId: ItemId,
  reason: Exclude<
    TransferRejectionReason,
    "no-receiver"
  >
): OutputEdgeInspection {
  return {
    status: "rejected",
    sourcePosition: { ...sourcePosition },
    itemId,
    target,
    reason
  };
}

export function disconnectedEdge(
  sourcePosition: GridPosition,
  target:
    | Extract<
        OutputEdgeTarget,
        { readonly kind: "empty" }
      >
    | Extract<
        OutputEdgeTarget,
        { readonly kind: "building" }
      >,
  itemId: ItemId
): OutputEdgeInspection {
  return {
    status: "disconnected",
    sourcePosition: { ...sourcePosition },
    itemId,
    target,
    reason: "no-receiver"
  };
}

export function unknownEdge(
  sourcePosition: GridPosition,
  target: OutputEdgeTarget
): OutputEdgeInspection {
  return {
    status: "unknown",
    sourcePosition: { ...sourcePosition },
    itemId: null,
    target,
    reason: "no-current-output-item"
  };
}

export function flowSource(
  buildings: readonly BuildingSnapshot[],
  edges: readonly OutputEdgeInspection[]
) {
  const byPosition = new Map(
    buildings.map((snapshot) => [
      positionKey(snapshot.position),
      snapshot
    ])
  );
  const edgeBySource = new Map(
    edges.map((edge) => [
      positionKey(edge.sourcePosition),
      edge
    ])
  );
  return {
    buildingSnapshot: vi.fn((position: GridPosition) =>
      byPosition.get(positionKey(position)) ?? null
    ),
    inspectOutputEdge: vi.fn((position: GridPosition) =>
      edgeBySource.get(positionKey(position)) ?? null
    )
  };
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}
