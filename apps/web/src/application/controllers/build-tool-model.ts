import type {
  BuildingDefinitionId,
  BuildingRuntimeKind,
  GridPosition,
  PlacementPortInspection,
  PlacementResult
} from "@fluxloom/sim";

export type OperationTool = "inspect" | "demolish" | "pan";

export type ToolSelection =
  | {
      readonly type: "operation";
      readonly tool: OperationTool;
    }
  | {
      readonly type: "building";
      readonly buildingId: BuildingDefinitionId;
    };

export type PlacementFailureReason = Extract<
  PlacementResult,
  { readonly ok: false }
>["reason"];

export type BuildPreviewReason =
  | PlacementFailureReason
  | "nothing-to-demolish";

export interface BuildPreviewSpatial {
  readonly anchor: GridPosition;
  readonly footprint: readonly GridPosition[];
  readonly sourcePositions: readonly GridPosition[];
  readonly portTargets: readonly PlacementPortInspection[];
  readonly outputTarget: GridPosition | null;
  readonly conflictPosition: GridPosition | null;
}

export interface DemolishAreaPreview {
  readonly start: GridPosition;
  readonly end: GridPosition;
  readonly targets: readonly BuildPreviewSpatial[];
}

export type BuildPreview =
  | {
      readonly mode: "place";
      readonly allowed: true;
      readonly reason: null;
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: BuildingRuntimeKind;
      readonly spatial: BuildPreviewSpatial;
    }
  | {
      readonly mode: "place";
      readonly allowed: false;
      readonly reason: PlacementFailureReason;
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: BuildingRuntimeKind | null;
      readonly spatial: BuildPreviewSpatial;
    }
  | {
      readonly mode: "reorient";
      readonly allowed: true;
      readonly reason: null;
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: "belt";
      readonly spatial: BuildPreviewSpatial;
    }
  | {
      readonly mode: "demolish";
      readonly allowed: true;
      readonly reason: null;
      readonly buildingId: BuildingDefinitionId;
      readonly runtimeKind: BuildingRuntimeKind;
      readonly spatial: BuildPreviewSpatial;
    }
  | {
      readonly mode: "demolish";
      readonly allowed: false;
      readonly reason: "nothing-to-demolish";
      readonly buildingId: null;
      readonly runtimeKind: null;
      readonly spatial: BuildPreviewSpatial;
    };

export function operationSelection(
  tool: OperationTool
): ToolSelection {
  return { type: "operation", tool };
}

export function isOperationSelection(
  selection: ToolSelection,
  tool: OperationTool
): boolean {
  return (
    selection.type === "operation" && selection.tool === tool
  );
}

export function sameToolSelection(
  first: ToolSelection,
  second: ToolSelection
): boolean {
  if (first.type !== second.type) return false;
  return first.type === "operation"
    ? first.tool ===
        (second as Extract<ToolSelection, { type: "operation" }>).tool
    : first.buildingId ===
        (
          second as Extract<
            ToolSelection,
            { type: "building" }
          >
        ).buildingId;
}
