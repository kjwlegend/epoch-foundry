import type { GridPosition } from "@fluxloom/sim";
import type { BuildPreview } from "../../application/controllers/build-tool-model";
import type { VisibleCells } from "../camera/world-camera";

export const OBSERVATION_GRID_INTERVAL = 4;
export const OBSERVATION_GUIDE_INTERVAL = 8;
export const LOCAL_GRID_RADIUS = 2;

export type GridPresentationMode =
  | "observe"
  | "place-valid"
  | "place-invalid"
  | "reorient"
  | "demolish-target"
  | "demolish-empty";

export interface GridMeasurementMark {
  readonly boundaryX: number;
  readonly boundaryY: number;
  readonly emphasis: "standard" | "major";
}

export interface ObservationGridPresentation {
  readonly marks: readonly GridMeasurementMark[];
  readonly verticalGuides: readonly number[];
  readonly horizontalGuides: readonly number[];
}

export type LocalGridCellRole =
  | "context"
  | "footprint"
  | "port"
  | "conflict";

export interface LocalGridCellPresentation {
  readonly position: GridPosition;
  readonly distance: number;
  readonly role: LocalGridCellRole;
}

export interface GridFocusBounds {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export interface LocalGridPresentation {
  readonly mode: Exclude<GridPresentationMode, "observe">;
  readonly footprint: readonly GridPosition[];
  readonly focusBounds: GridFocusBounds;
  readonly cells: readonly LocalGridCellPresentation[];
}

export interface GridPresentationModel {
  readonly mode: GridPresentationMode;
  readonly observation: ObservationGridPresentation;
  readonly local: LocalGridPresentation | null;
}

/**
 * Converts build-preview facts into a renderer-only grid projection. This model
 * never decides whether an action is valid; it only visualizes the application
 * preview that already owns that decision.
 */
export function projectGridPresentation(
  visible: VisibleCells,
  preview: BuildPreview | null
): GridPresentationModel {
  const observation = projectObservationGrid(visible);
  if (!preview || preview.spatial.footprint.length === 0) {
    return {
      mode: "observe",
      observation,
      local: null
    };
  }

  const mode = gridModeFor(preview);
  const footprint = preview.spatial.footprint.map((position) => ({
    ...position
  }));
  const focusBounds = boundsFor(footprint);
  const footprintKeys = new Set(footprint.map(positionKey));
  const portKeys = new Set(
    [
      ...preview.spatial.portTargets.map(({ position }) => position),
      ...(preview.spatial.outputTarget
        ? [preview.spatial.outputTarget]
        : [])
    ].map(positionKey)
  );
  const conflictKey = preview.spatial.conflictPosition
    ? positionKey(preview.spatial.conflictPosition)
    : null;
  const cells: LocalGridCellPresentation[] = [];

  for (
    let y = Math.max(visible.minY, focusBounds.minY - LOCAL_GRID_RADIUS);
    y <= Math.min(visible.maxY, focusBounds.maxY + LOCAL_GRID_RADIUS);
    y += 1
  ) {
    for (
      let x = Math.max(visible.minX, focusBounds.minX - LOCAL_GRID_RADIUS);
      x <= Math.min(visible.maxX, focusBounds.maxX + LOCAL_GRID_RADIUS);
      x += 1
    ) {
      const position = { x, y };
      const distance = distanceToFootprint(position, footprint);
      if (distance > LOCAL_GRID_RADIUS) continue;
      const key = positionKey(position);
      cells.push({
        position,
        distance,
        role:
          key === conflictKey
            ? "conflict"
            : footprintKeys.has(key)
              ? "footprint"
              : portKeys.has(key)
                ? "port"
                : "context"
      });
    }
  }

  return {
    mode,
    observation,
    local: {
      mode,
      footprint,
      focusBounds,
      cells
    }
  };
}

export function gridFocusData(
  model: GridPresentationModel
): string | null {
  if (!model.local) return null;
  return [...model.local.footprint]
    .sort((first, second) =>
      first.y === second.y
        ? first.x - second.x
        : first.y - second.y
    )
    .map(({ x, y }) => `${x},${y}`)
    .join(";");
}

function projectObservationGrid(
  visible: VisibleCells
): ObservationGridPresentation {
  const columns = multiplesInRange(
    visible.minX,
    visible.maxX + 1,
    OBSERVATION_GRID_INTERVAL
  );
  const rows = multiplesInRange(
    visible.minY,
    visible.maxY + 1,
    OBSERVATION_GRID_INTERVAL
  );
  const marks: GridMeasurementMark[] = [];
  for (const boundaryX of columns) {
    for (const boundaryY of rows) {
      marks.push({
        boundaryX,
        boundaryY,
        emphasis:
          boundaryX % OBSERVATION_GUIDE_INTERVAL === 0 &&
          boundaryY % OBSERVATION_GUIDE_INTERVAL === 0
            ? "major"
            : "standard"
      });
    }
  }
  return {
    marks,
    verticalGuides: multiplesInRange(
      visible.minX,
      visible.maxX + 1,
      OBSERVATION_GUIDE_INTERVAL
    ),
    horizontalGuides: multiplesInRange(
      visible.minY,
      visible.maxY + 1,
      OBSERVATION_GUIDE_INTERVAL
    )
  };
}

function gridModeFor(
  preview: BuildPreview
): Exclude<GridPresentationMode, "observe"> {
  if (preview.mode === "place") {
    return preview.allowed ? "place-valid" : "place-invalid";
  }
  if (preview.mode === "reorient") return "reorient";
  return preview.allowed ? "demolish-target" : "demolish-empty";
}

function boundsFor(
  positions: readonly GridPosition[]
): GridFocusBounds {
  return {
    minX: Math.min(...positions.map(({ x }) => x)),
    maxX: Math.max(...positions.map(({ x }) => x)),
    minY: Math.min(...positions.map(({ y }) => y)),
    maxY: Math.max(...positions.map(({ y }) => y))
  };
}

function distanceToFootprint(
  position: GridPosition,
  footprint: readonly GridPosition[]
): number {
  return Math.min(
    ...footprint.map(
      (cell) =>
        Math.abs(cell.x - position.x) +
        Math.abs(cell.y - position.y)
    )
  );
}

function multiplesInRange(
  minimum: number,
  maximum: number,
  interval: number
): number[] {
  const values: number[] = [];
  for (
    let value = Math.ceil(minimum / interval) * interval;
    value <= maximum;
    value += interval
  ) {
    values.push(Object.is(value, -0) ? 0 : value);
  }
  return values;
}

function positionKey({ x, y }: GridPosition): string {
  return `${x}:${y}`;
}
