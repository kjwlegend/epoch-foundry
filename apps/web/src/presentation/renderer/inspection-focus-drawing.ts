import type { GridPosition } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import { WORLD_COLORS } from "./world-palette";

export interface InspectionFocusPoint {
  readonly x: number;
  readonly y: number;
}

export interface InspectionFocusPath {
  readonly points: readonly InspectionFocusPoint[];
}

export interface InspectionFocusDrawingModel {
  readonly center: InspectionFocusPoint;
  readonly mode: "independent" | "selected";
  readonly paths: readonly InspectionFocusPath[];
}

export function createInspectionFocusDrawingModel(
  inspectionFocusPosition: GridPosition | null,
  selectedPosition: GridPosition | null
): InspectionFocusDrawingModel | null {
  if (!inspectionFocusPosition) return null;

  const center = {
    x: inspectionFocusPosition.x * CELL_SIZE,
    y: inspectionFocusPosition.y * CELL_SIZE
  };
  const mode =
    selectedPosition && samePosition(inspectionFocusPosition, selectedPosition)
      ? "selected"
      : "independent";

  return {
    center,
    mode,
    paths:
      mode === "selected"
        ? selectedCellCornerTabs(center)
        : independentCellBrackets(center)
  };
}

export function drawInspectionFocus(
  graphics: Graphics,
  inspectionFocusPosition: GridPosition | null,
  selectedPosition: GridPosition | null
): void {
  graphics.clear();
  const model = createInspectionFocusDrawingModel(
    inspectionFocusPosition,
    selectedPosition
  );
  if (!model) {
    resetScreenSpaceTransform(graphics);
    return;
  }

  synchronizeScreenSpaceTransform(graphics, model.center);
  graphics.onRender = () => {
    synchronizeScreenSpaceTransform(graphics, model.center);
  };

  const backingWidth = model.mode === "selected" ? 4 : 6;
  const foregroundWidth = model.mode === "selected" ? 1.8 : 2.6;

  drawPaths(graphics, model.paths, {
    color: WORLD_COLORS.shadow,
    width: backingWidth,
    alpha: 0.92
  });
  drawPaths(graphics, model.paths, {
    color: WORLD_COLORS.highlight,
    width: foregroundWidth,
    alpha: 1
  });
}

function independentCellBrackets(
  center: InspectionFocusPoint
): readonly InspectionFocusPath[] {
  const radius = CELL_SIZE / 2 + 2;
  const arm = 13;
  const chamfer = 5;
  const paths: InspectionFocusPath[] = [];

  for (const [sideX, sideY] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    paths.push({
      points: [
        {
          x: center.x + sideX * (radius - arm),
          y: center.y + sideY * radius
        },
        {
          x: center.x + sideX * (radius - chamfer),
          y: center.y + sideY * radius
        },
        {
          x: center.x + sideX * radius,
          y: center.y + sideY * (radius - chamfer)
        },
        {
          x: center.x + sideX * radius,
          y: center.y + sideY * (radius - arm)
        }
      ]
    });
  }

  paths.push(...locatorFins(center, radius + 1));
  paths.push(centerDiamond(center));
  return paths;
}

function locatorFins(
  center: InspectionFocusPoint,
  tipRadius: number
): readonly InspectionFocusPath[] {
  const baseRadius = tipRadius + 7;
  const halfWidth = 4;

  return (
    [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ] as const
  ).map(([normalX, normalY]) => {
    const tangentX = -normalY;
    const tangentY = normalX;
    return {
      points: [
        {
          x: center.x + normalX * baseRadius - tangentX * halfWidth,
          y: center.y + normalY * baseRadius - tangentY * halfWidth
        },
        {
          x: center.x + normalX * tipRadius,
          y: center.y + normalY * tipRadius
        },
        {
          x: center.x + normalX * baseRadius + tangentX * halfWidth,
          y: center.y + normalY * baseRadius + tangentY * halfWidth
        }
      ]
    };
  });
}

function centerDiamond(center: InspectionFocusPoint): InspectionFocusPath {
  const radius = 5;
  return {
    points: [
      { x: center.x, y: center.y - radius },
      { x: center.x + radius, y: center.y },
      { x: center.x, y: center.y + radius },
      { x: center.x - radius, y: center.y },
      { x: center.x, y: center.y - radius }
    ]
  };
}

function selectedCellCornerTabs(
  center: InspectionFocusPoint
): readonly InspectionFocusPath[] {
  const radius = CELL_SIZE / 2 + 5;
  const arm = 11;
  const chamfer = 4;

  return (
    [
      [-1, -1],
      [1, -1],
      [1, 1],
      [-1, 1]
    ] as const
  ).map(([sideX, sideY]) => ({
    points: [
      {
        x: center.x + sideX * (radius - arm),
        y: center.y + sideY * radius
      },
      {
        x: center.x + sideX * (radius - chamfer),
        y: center.y + sideY * radius
      },
      {
        x: center.x + sideX * radius,
        y: center.y + sideY * (radius - chamfer)
      },
      {
        x: center.x + sideX * radius,
        y: center.y + sideY * (radius - arm)
      }
    ]
  }));
}

function drawPaths(
  graphics: Graphics,
  paths: readonly InspectionFocusPath[],
  style: {
    readonly color: number;
    readonly width: number;
    readonly alpha: number;
  }
): void {
  for (const path of paths) {
    const first = path.points[0];
    if (!first) continue;
    graphics.moveTo(first.x, first.y);
    for (let index = 1; index < path.points.length; index += 1) {
      const point = path.points[index];
      if (point) graphics.lineTo(point.x, point.y);
    }
  }
  graphics.stroke({
    ...style,
    cap: "square",
    join: "bevel"
  });
}

function synchronizeScreenSpaceTransform(
  graphics: Graphics,
  center: InspectionFocusPoint
): void {
  const parentScale = Math.abs(graphics.parent?.scale.x ?? 1);
  const inverseScale =
    Number.isFinite(parentScale) && parentScale > 0 ? 1 / parentScale : 1;

  graphics.position.set(center.x, center.y);
  graphics.pivot.set(center.x, center.y);
  graphics.scale.set(inverseScale);
}

function resetScreenSpaceTransform(graphics: Graphics): void {
  graphics.onRender = null;
  graphics.position.set(0, 0);
  graphics.pivot.set(0, 0);
  graphics.scale.set(1);
}

function samePosition(first: GridPosition, second: GridPosition): boolean {
  return first.x === second.x && first.y === second.y;
}
