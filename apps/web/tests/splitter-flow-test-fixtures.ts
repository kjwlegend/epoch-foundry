import type {
  BuildingDiagnostic,
  BuildingSnapshot,
  GridPosition,
  SplitterBranchDiagnostic,
  SplitterBranchStatus,
  SplitterOutputPortId
} from "@fluxloom/sim";

export type SplitterSnapshot = Extract<
  BuildingSnapshot,
  { readonly kind: "splitter" }
>;
export type FourPhaseSplitterSnapshot = Extract<
  BuildingSnapshot,
  { readonly kind: "splitter-four-phase" }
>;

interface SplitterSnapshotOptions {
  readonly item?: SplitterSnapshot["item"];
  readonly nextOutputPortId?: SplitterOutputPortId;
  readonly branches?: readonly [
    SplitterBranchDiagnostic,
    SplitterBranchDiagnostic
  ];
  readonly state?: BuildingDiagnostic["state"];
  readonly currentRatePerMinute?: number;
  readonly theoreticalRatePerMinute?: number | null;
}

export function splitterSnapshot(
  options: SplitterSnapshotOptions = {}
): SplitterSnapshot {
  const nextOutputPortId =
    options.nextOutputPortId ?? "output.left";
  return {
    buildingId: "building.logistics.three-phase-splitter",
    kind: "splitter",
    position: { x: 5, y: 5 },
    direction: 0,
    item: options.item ?? null,
    nextOutputPortId,
    resolvedFootprint: [{ x: 5, y: 5 }],
    portTargets: [
      {
        portId: "input.back",
        kind: "input",
        side: "back",
        position: { x: 5, y: 6 }
      },
      {
        portId: "output.left",
        kind: "output",
        side: "left",
        position: { x: 4, y: 5 }
      },
      {
        portId: "output.right",
        kind: "output",
        side: "right",
        position: { x: 6, y: 5 }
      }
    ],
    branchDiagnostics:
      options.branches ??
      [
        branch("output.left", {
          status: "not-attempted",
          preferred: nextOutputPortId === "output.left"
        }),
        branch("output.right", {
          status: "not-attempted",
          preferred: nextOutputPortId === "output.right"
        })
      ],
    diagnostic: {
      state: options.state ?? "ready-to-output",
      reason: null,
      stateSinceTick: 10,
      stateDurationTicks: 20,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute:
        options.theoreticalRatePerMinute === undefined
          ? 60
          : options.theoreticalRatePerMinute,
      currentRatePerMinute:
        options.currentRatePerMinute ?? 30,
      progressPermille: 0,
      remainingTicks: 0
    }
  };
}

interface BranchOptions {
  readonly targetPosition?: GridPosition;
  readonly preferred?: boolean;
  readonly status?: SplitterBranchStatus;
  readonly targetKind?: "empty" | "hub" | "building";
  readonly targetBuildingId?:
    | SplitterBranchDiagnostic["targetBuildingId"];
}

export function branch(
  portId: SplitterOutputPortId,
  options: BranchOptions = {}
): SplitterBranchDiagnostic {
  const targetKind = options.targetKind ?? "empty";
  return {
    portId,
    targetPosition:
      options.targetPosition ??
      (portId === "output.left"
        ? { x: 4, y: 5 }
        : { x: 6, y: 5 }),
    preferred: options.preferred ?? false,
    status: options.status ?? "not-attempted",
    targetKind,
    targetBuildingId:
      targetKind === "building"
        ? options.targetBuildingId ?? "building.belt"
        : null
  };
}

export function fourPhaseSplitterSnapshot(
  overrides: Partial<FourPhaseSplitterSnapshot> = {}
): FourPhaseSplitterSnapshot {
  const leftItem = overrides.inputLeftItem === undefined
    ? { id: 31, itemId: "item.wood" as const, progress: 400 }
    : overrides.inputLeftItem;
  const rightItem = overrides.inputRightItem === undefined
    ? { id: 32, itemId: "item.wood-plank" as const, progress: 700 }
    : overrides.inputRightItem;
  const currentPhasePreferredOutputPortId =
    overrides.currentPhasePreferredOutputPortId ?? "output.right";
  return {
    buildingId: "building.logistics.four-phase-splitter",
    kind: "splitter-four-phase",
    position: { x: 5, y: 5 },
    direction: 0,
    inputLeftItem: leftItem,
    inputRightItem: rightItem,
    nextPreferredInputPortId: "input.right",
    distributionPhaseIndex: 1,
    resolvedFootprint: [{ x: 5, y: 5 }, { x: 6, y: 5 }],
    currentPhasePreferredOutputPortId,
    heldItemIds: [leftItem?.itemId ?? null, rightItem?.itemId ?? null],
    portTargets: [
      { portId: "input.left", kind: "input", side: "back", position: { x: 5, y: 6 } },
      { portId: "input.right", kind: "input", side: "back", position: { x: 6, y: 6 } },
      { portId: "output.left", kind: "output", side: "front", position: { x: 5, y: 4 } },
      { portId: "output.right", kind: "output", side: "front", position: { x: 6, y: 4 } }
    ],
    branchDiagnostics: [
      {
        portId: "output.left",
        targetPosition: { x: 5, y: 4 },
        preferred: currentPhasePreferredOutputPortId === "output.left",
        status: "target-full",
        targetKind: "building",
        targetBuildingId: "building.belt"
      },
      {
        portId: "output.right",
        targetPosition: { x: 6, y: 4 },
        preferred: currentPhasePreferredOutputPortId === "output.right",
        status: "accepting",
        targetKind: "hub",
        targetBuildingId: null
      }
    ],
    diagnostic: {
      state: "ready-to-output",
      reason: null,
      stateSinceTick: 10,
      stateDurationTicks: 20,
      blockedTicks: 0,
      lastRejection: null,
      recipeId: null,
      theoreticalRatePerMinute: 60,
      currentRatePerMinute: 30,
      progressPermille: 0,
      remainingTicks: 0
    },
    ...overrides
  };
}
