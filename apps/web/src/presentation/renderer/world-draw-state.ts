import type {
  Direction,
  GridPosition,
  SimulationWorldSnapshot
} from "@fluxloom/sim";
import type {
  ToolSelection
} from "../../application/controllers/build-controller";
import type {
  BuildPreview,
  DemolishAreaPreview
} from "../../application/controllers/build-tool-model";
import {
  sameToolSelection
} from "../../application/controllers/build-tool-model";
import type { VisibleCells } from "../camera/world-camera";
import type { RenderFrame } from "./world-frame";

export interface WorldDrawState {
  readonly snapshot: SimulationWorldSnapshot;
  readonly presentationTimeSeconds: number;
  readonly simulationPaused: boolean;
  readonly solarCalendar: RenderFrame["solarCalendar"];
  readonly lighting: RenderFrame["lighting"];
  readonly visible: VisibleCells;
  readonly hovered: GridPosition | null;
  readonly selectedTool: ToolSelection;
  readonly selectedDirection: Direction;
  readonly preview: BuildPreview | null;
  readonly demolishAreaPreview: DemolishAreaPreview | null;
  readonly selectedPosition: GridPosition | null;
  readonly inspectionFocusPosition: GridPosition | null;
  readonly tutorialStepId: string;
  readonly reducedMotion: boolean;
}

export function createWorldDrawState(
  visible: VisibleCells,
  frame: RenderFrame,
  reducedMotion: boolean
): WorldDrawState {
  return {
    snapshot: frame.snapshot,
    presentationTimeSeconds: frame.presentationTimeSeconds,
    simulationPaused: frame.simulationPaused,
    solarCalendar: frame.solarCalendar,
    lighting: frame.lighting,
    visible: { ...visible },
    hovered: frame.hovered ? { ...frame.hovered } : null,
    selectedTool: frame.selectedTool,
    selectedDirection: frame.selectedDirection,
    preview: frame.preview
      ? clonePreview(frame.preview)
      : null,
    demolishAreaPreview: frame.demolishAreaPreview
      ? cloneDemolishAreaPreview(frame.demolishAreaPreview)
      : null,
    selectedPosition: frame.selectedPosition
      ? { ...frame.selectedPosition }
      : null,
    inspectionFocusPosition: frame.inspectionFocusPosition
      ? { ...frame.inspectionFocusPosition }
      : null,
    tutorialStepId: frame.tutorialStepId,
    reducedMotion
  };
}

export function isSameWorldDrawState(
  previous: WorldDrawState,
  next: WorldDrawState
): boolean {
  return (
    previous.snapshot === next.snapshot &&
    (
      (
        previous.reducedMotion &&
        next.reducedMotion
      ) ||
      previous.presentationTimeSeconds === next.presentationTimeSeconds
    ) &&
    previous.simulationPaused === next.simulationPaused &&
    previous.solarCalendar === next.solarCalendar &&
    previous.lighting === next.lighting &&
    sameVisibleCells(previous.visible, next.visible) &&
    samePosition(previous.hovered, next.hovered) &&
    sameToolSelection(previous.selectedTool, next.selectedTool) &&
    previous.selectedDirection === next.selectedDirection &&
    samePreview(previous.preview, next.preview) &&
    sameDemolishAreaPreview(
      previous.demolishAreaPreview,
      next.demolishAreaPreview
    ) &&
    samePosition(
      previous.selectedPosition,
      next.selectedPosition
    ) &&
    samePosition(
      previous.inspectionFocusPosition,
      next.inspectionFocusPosition
    ) &&
    previous.tutorialStepId === next.tutorialStepId &&
    previous.reducedMotion === next.reducedMotion
  );
}

function sameDemolishAreaPreview(
  first: DemolishAreaPreview | null,
  second: DemolishAreaPreview | null
): boolean {
  if (!first || !second) return first === second;
  return (
    samePosition(first.start, second.start) &&
    samePosition(first.end, second.end) &&
    first.targets.length === second.targets.length &&
    first.targets.every((target, index) =>
      samePositions(target.footprint, second.targets[index]?.footprint ?? [])
    )
  );
}

function samePreview(
  first: BuildPreview | null,
  second: BuildPreview | null
): boolean {
  if (!first || !second) return first === second;
  return (
    first.mode === second.mode &&
    first.allowed === second.allowed &&
    first.reason === second.reason &&
    first.buildingId === second.buildingId &&
    first.runtimeKind === second.runtimeKind &&
    samePosition(first.spatial.anchor, second.spatial.anchor) &&
    samePositions(
      first.spatial.footprint,
      second.spatial.footprint
    ) &&
    samePositions(
      first.spatial.sourcePositions,
      second.spatial.sourcePositions
    ) &&
    samePortTargets(
      first.spatial.portTargets,
      second.spatial.portTargets
    ) &&
    samePosition(
      first.spatial.outputTarget,
      second.spatial.outputTarget
    ) &&
    samePosition(
      first.spatial.conflictPosition,
      second.spatial.conflictPosition
    )
  );
}

function clonePreview(preview: BuildPreview): BuildPreview {
  return {
    ...preview,
    spatial: {
      anchor: { ...preview.spatial.anchor },
      footprint: preview.spatial.footprint.map((position) => ({
        ...position
      })),
      sourcePositions: preview.spatial.sourcePositions.map(
        (position) => ({ ...position })
      ),
      portTargets: preview.spatial.portTargets.map((port) => ({
        ...port,
        position: { ...port.position },
        neighbor: {
          ...port.neighbor,
          position: { ...port.neighbor.position }
        }
      })),
      outputTarget: preview.spatial.outputTarget
        ? { ...preview.spatial.outputTarget }
        : null,
      conflictPosition: preview.spatial.conflictPosition
        ? { ...preview.spatial.conflictPosition }
        : null
    }
  };
}

function cloneDemolishAreaPreview(
  preview: DemolishAreaPreview
): DemolishAreaPreview {
  return {
    start: { ...preview.start },
    end: { ...preview.end },
    targets: preview.targets.map((target) => ({
      anchor: { ...target.anchor },
      footprint: target.footprint.map((position) => ({ ...position })),
      sourcePositions: target.sourcePositions.map((position) => ({
        ...position
      })),
      portTargets: target.portTargets.map((port) => ({
        ...port,
        position: { ...port.position },
        neighbor: {
          ...port.neighbor,
          position: { ...port.neighbor.position }
        }
      })),
      outputTarget: target.outputTarget
        ? { ...target.outputTarget }
        : null,
      conflictPosition: target.conflictPosition
        ? { ...target.conflictPosition }
        : null
    }))
  };
}

function samePortTargets(
  first: BuildPreview["spatial"]["portTargets"],
  second: BuildPreview["spatial"]["portTargets"]
): boolean {
  return (
    first.length === second.length &&
    first.every((port, index) => {
      const candidate = second[index];
      return (
        candidate !== undefined &&
        port.portId === candidate.portId &&
        port.kind === candidate.kind &&
        port.side === candidate.side &&
        port.status === candidate.status &&
        port.neighbor.kind === candidate.neighbor.kind &&
        (port.neighbor.kind !== "building" ||
          (candidate.neighbor.kind === "building" &&
            port.neighbor.buildingId ===
              candidate.neighbor.buildingId &&
            port.neighbor.runtimeKind ===
              candidate.neighbor.runtimeKind)) &&
        samePosition(port.position, candidate.position) &&
        samePosition(
          port.neighbor.position,
          candidate.neighbor.position
        )
      );
    })
  );
}

function samePositions(
  first: readonly GridPosition[],
  second: readonly GridPosition[]
): boolean {
  return (
    first.length === second.length &&
    first.every((position, index) =>
      samePosition(position, second[index] ?? null)
    )
  );
}

function sameVisibleCells(
  first: VisibleCells,
  second: VisibleCells
): boolean {
  return (
    first.minX === second.minX &&
    first.maxX === second.maxX &&
    first.minY === second.minY &&
    first.maxY === second.maxY
  );
}

function samePosition(
  first: GridPosition | null,
  second: GridPosition | null
): boolean {
  if (!first || !second) return first === second;
  return first.x === second.x && first.y === second.y;
}
