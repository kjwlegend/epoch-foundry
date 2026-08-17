import type {
  Direction,
  GridPosition,
  PlacementPortInspection
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import type { BuildPreviewSpatial } from "../../application/controllers/build-tool-model";
import { CELL_SIZE, HALF_CELL } from "../camera/world-camera";
import { directionVector } from "./machine-geometry-drawing";
import { WORLD_COLORS } from "./world-palette";

export function drawPlacementSpatial(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  direction: Direction,
  allowed: boolean
): void {
  const sourceKeys = new Set(
    spatial.sourcePositions.map(positionKey)
  );
  for (const cell of spatial.footprint) {
    const { x, y } = cellCenter(cell);
    if (allowed && sourceKeys.has(positionKey(cell))) {
      drawCompleteCellFrame(graphics, x, y, WORLD_COLORS.success);
    } else if (allowed) {
      drawQuietCellFrame(graphics, x, y);
    } else {
      drawBrokenCellFrame(graphics, x, y);
    }
  }
  for (const source of spatial.sourcePositions) {
    drawSourceSlot(graphics, source, allowed);
  }
  drawAnchorMarker(graphics, spatial.anchor, allowed);
  if (spatial.portTargets.length > 0) {
    for (const port of spatial.portTargets) {
      drawPortTarget(graphics, spatial.anchor, port, allowed);
    }
  } else if (spatial.outputTarget) {
    drawOutputTarget(
      graphics,
      spatial.anchor,
      spatial.outputTarget,
      direction,
      allowed
    );
  }
  if (spatial.conflictPosition) {
    drawConflictMarker(graphics, spatial.conflictPosition);
  }
}

export function drawReorientSpatial(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  direction: Direction
): void {
  for (const cell of spatial.footprint) {
    const { x, y } = cellCenter(cell);
    drawCompleteCellFrame(graphics, x, y, WORLD_COLORS.success);
  }
  drawAnchorMarker(graphics, spatial.anchor, true);
  if (spatial.portTargets.length > 0) {
    for (const port of spatial.portTargets) {
      drawPortTarget(graphics, spatial.anchor, port, true);
    }
  } else if (spatial.outputTarget) {
    drawOutputTarget(
      graphics,
      spatial.anchor,
      spatial.outputTarget,
      direction,
      true
    );
  }
}

export function drawDemolishSpatial(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  allowed: boolean
): void {
  for (const cell of spatial.footprint) {
    const { x, y } = cellCenter(cell);
    if (allowed) {
      drawCompleteCellFrame(graphics, x, y, WORLD_COLORS.danger);
    } else {
      drawBrokenCellFrame(graphics, x, y);
    }
  }
  if (!allowed) return;

  const centers = spatial.footprint.map(cellCenter);
  const minX = Math.min(...centers.map(({ x }) => x));
  const maxX = Math.max(...centers.map(({ x }) => x));
  const minY = Math.min(...centers.map(({ y }) => y));
  const maxY = Math.max(...centers.map(({ y }) => y));
  graphics
    .moveTo(minX - HALF_CELL + 9, maxY + HALF_CELL - 9)
    .lineTo(maxX + HALF_CELL - 9, minY - HALF_CELL + 9)
    .stroke({
      color: WORLD_COLORS.danger,
      width: 4,
      alpha: 1
    });
}

export function cellCenter(position: GridPosition): {
  readonly x: number;
  readonly y: number;
} {
  return {
    x: position.x * CELL_SIZE,
    y: position.y * CELL_SIZE
  };
}

function drawQuietCellFrame(
  graphics: Graphics,
  x: number,
  y: number
): void {
  const radius = HALF_CELL - 4;
  graphics
    .rect(
      x - HALF_CELL + 3,
      y - HALF_CELL + 3,
      CELL_SIZE - 6,
      CELL_SIZE - 6
    )
    .fill({ color: WORLD_COLORS.success, alpha: 0.035 })
    .stroke({
      color: WORLD_COLORS.steelLight,
      width: 1.4,
      alpha: 0.68
    })
    .moveTo(x - radius, y)
    .lineTo(x - radius + 7, y)
    .moveTo(x + radius, y)
    .lineTo(x + radius - 7, y)
    .stroke({
      color: WORLD_COLORS.success,
      width: 2,
      alpha: 0.9
    });
}

function drawCompleteCellFrame(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  graphics
    .roundRect(
      x - HALF_CELL + 3,
      y - HALF_CELL + 3,
      CELL_SIZE - 6,
      CELL_SIZE - 6,
      8
    )
    .fill({ color, alpha: 0.075 })
    .stroke({ color, width: 3, alpha: 0.98 });
}

function drawBrokenCellFrame(
  graphics: Graphics,
  x: number,
  y: number
): void {
  const radius = HALF_CELL - 4;
  const length = 12;
  graphics
    .rect(
      x - HALF_CELL + 3,
      y - HALF_CELL + 3,
      CELL_SIZE - 6,
      CELL_SIZE - 6
    )
    .fill({ color: WORLD_COLORS.danger, alpha: 0.065 });
  for (const horizontal of [-1, 1]) {
    for (const vertical of [-1, 1]) {
      const cornerX = x + horizontal * radius;
      const cornerY = y + vertical * radius;
      graphics
        .moveTo(cornerX - horizontal * length, cornerY)
        .lineTo(cornerX, cornerY)
        .lineTo(cornerX, cornerY - vertical * length)
        .stroke({
          color: WORLD_COLORS.danger,
          width: 3.2,
          alpha: 1
        });
    }
  }
}

function drawSourceSlot(
  graphics: Graphics,
  position: GridPosition,
  allowed: boolean
): void {
  const { x, y } = cellCenter(position);
  const color = allowed ? WORLD_COLORS.resource : WORLD_COLORS.danger;
  graphics
    .circle(x, y, 10)
    .fill({ color: WORLD_COLORS.field, alpha: 0.72 })
    .stroke({ color, width: 2.2, alpha: 1 });
  for (const [dx, dy] of [
    [0, -1],
    [1, 0],
    [0, 1],
    [-1, 0]
  ] as const) {
    graphics
      .moveTo(x + dx * 11, y + dy * 11)
      .lineTo(x + dx * 15, y + dy * 15)
      .stroke({ color, width: 2, alpha: 1 });
  }
}

function drawAnchorMarker(
  graphics: Graphics,
  position: GridPosition,
  allowed: boolean
): void {
  const { x, y } = cellCenter(position);
  const color = allowed ? WORLD_COLORS.highlight : WORLD_COLORS.danger;
  graphics
    .moveTo(x, y - 6)
    .lineTo(x + 6, y)
    .lineTo(x, y + 6)
    .lineTo(x - 6, y)
    .closePath()
    .fill({ color: WORLD_COLORS.field, alpha: 0.92 })
    .stroke({ color, width: 1.8, alpha: 1 });
}

function drawOutputTarget(
  graphics: Graphics,
  anchor: GridPosition,
  outputTarget: GridPosition,
  direction: Direction,
  allowed: boolean
): void {
  const from = cellCenter(anchor);
  const target = cellCenter(outputTarget);
  const [dx, dy] = directionVector(direction);
  const px = -dy;
  const py = dx;
  const color = allowed ? WORLD_COLORS.route : WORLD_COLORS.danger;
  graphics
    .moveTo(from.x + dx * 19, from.y + dy * 19)
    .lineTo(target.x - dx * 11, target.y - dy * 11)
    .stroke({ color, width: 2.4, alpha: 0.92 })
    .circle(target.x, target.y, 10)
    .fill({ color: WORLD_COLORS.field, alpha: 0.82 })
    .stroke({ color, width: 2.4, alpha: 1 })
    .moveTo(target.x + dx * 6, target.y + dy * 6)
    .lineTo(
      target.x - dx * 3 + px * 4,
      target.y - dy * 3 + py * 4
    )
    .lineTo(
      target.x - dx * 3 - px * 4,
      target.y - dy * 3 - py * 4
    )
    .closePath()
    .fill({ color, alpha: 1 });
}

function drawPortTarget(
  graphics: Graphics,
  anchor: GridPosition,
  port: PlacementPortInspection,
  allowed: boolean
): void {
  const from = cellCenter(anchor);
  const target = cellCenter(port.position);
  const length = Math.hypot(
    target.x - from.x,
    target.y - from.y
  );
  if (length === 0) return;
  const dx = (target.x - from.x) / length;
  const dy = (target.y - from.y) / length;
  const px = -dy;
  const py = dx;
  const color = portColor(port.status, allowed);
  const lineStart =
    port.kind === "input"
      ? { x: target.x + dx * 11, y: target.y + dy * 11 }
      : { x: from.x + dx * 19, y: from.y + dy * 19 };
  const lineEnd =
    port.kind === "input"
      ? { x: from.x - dx * 19, y: from.y - dy * 19 }
      : { x: target.x - dx * 11, y: target.y - dy * 11 };

  graphics
    .moveTo(lineStart.x, lineStart.y)
    .lineTo(lineEnd.x, lineEnd.y)
    .stroke({
      color,
      width: port.status === "connectable" ? 3 : 2.2,
      alpha: port.status === "empty" ? 0.58 : 0.96
    });

  if (port.kind === "input") {
    graphics
      .moveTo(target.x - px * 8, target.y - py * 8)
      .lineTo(target.x + dx * 5, target.y + dy * 5)
      .lineTo(target.x + px * 8, target.y + py * 8)
      .stroke({ color, width: 3, alpha: 1 });
  } else {
    graphics
      .circle(target.x, target.y, 10)
      .fill({ color: WORLD_COLORS.field, alpha: 0.86 })
      .stroke({ color, width: 2.4, alpha: 1 })
      .moveTo(target.x + dx * 6, target.y + dy * 6)
      .lineTo(
        target.x - dx * 3 + px * 4,
        target.y - dy * 3 + py * 4
      )
      .lineTo(
        target.x - dx * 3 - px * 4,
        target.y - dy * 3 - py * 4
      )
      .closePath()
      .fill({ color, alpha: 1 });
  }

  drawPortStatusGlyph(graphics, target, port.status, color);
}

function drawPortStatusGlyph(
  graphics: Graphics,
  target: { readonly x: number; readonly y: number },
  status: PlacementPortInspection["status"],
  color: number
): void {
  if (status === "connectable") {
    graphics
      .moveTo(target.x - 4, target.y)
      .lineTo(target.x - 1, target.y + 3)
      .lineTo(target.x + 5, target.y - 4)
      .stroke({ color, width: 2, alpha: 1 });
    return;
  }
  if (
    status === "wrong-input-side" ||
    status === "incompatible"
  ) {
    graphics
      .moveTo(target.x - 4, target.y - 4)
      .lineTo(target.x + 4, target.y + 4)
      .moveTo(target.x + 4, target.y - 4)
      .lineTo(target.x - 4, target.y + 4)
      .stroke({ color, width: 2.4, alpha: 1 });
    return;
  }
  if (status === "full") {
    graphics
      .rect(target.x - 4, target.y - 4, 8, 8)
      .fill({ color, alpha: 1 });
    return;
  }
  if (status === "unverified") {
    graphics
      .circle(target.x, target.y, 3)
      .stroke({ color, width: 1.8, alpha: 1 });
  }
}

function portColor(
  status: PlacementPortInspection["status"],
  allowed: boolean
): number {
  if (!allowed) return WORLD_COLORS.danger;
  if (status === "connectable") return WORLD_COLORS.success;
  if (
    status === "wrong-input-side" ||
    status === "incompatible"
  ) {
    return WORLD_COLORS.danger;
  }
  if (status === "full") return WORLD_COLORS.highlight;
  if (status === "unverified") return WORLD_COLORS.resource;
  return WORLD_COLORS.route;
}

function drawConflictMarker(
  graphics: Graphics,
  position: GridPosition
): void {
  const { x, y } = cellCenter(position);
  graphics
    .circle(x, y, 12)
    .fill({ color: WORLD_COLORS.field, alpha: 0.9 })
    .stroke({
      color: WORLD_COLORS.danger,
      width: 2.4,
      alpha: 1
    })
    .moveTo(x - 6, y - 6)
    .lineTo(x + 6, y + 6)
    .moveTo(x + 6, y - 6)
    .lineTo(x - 6, y + 6)
    .stroke({
      color: WORLD_COLORS.danger,
      width: 3,
      alpha: 1
    });
}

function positionKey(position: GridPosition): string {
  return `${position.x},${position.y}`;
}
