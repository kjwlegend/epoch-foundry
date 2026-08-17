import { Graphics } from "pixi.js";
import { directionalPoint } from "./machine-geometry-drawing";
import type {
  PrecisionSplitterBranchRenderModel,
  PrecisionSplitterOverallVisualState
} from "./precision-splitter-render-model";
import { WORLD_COLORS } from "./world-palette";

export function drawPrecisionSplitterBranchState(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  side: -1 | 1,
  branch: PrecisionSplitterBranchRenderModel,
  selected: boolean
): void {
  const branchX = -dy * side;
  const branchY = dx * side;
  const tangentX = -branchY;
  const tangentY = branchX;
  const marker = directionalPoint(x, y, dx, dy, 1, side * 25);
  const color =
    branch.state === "ready"
      ? WORLD_COLORS.success
      : branch.isFault
        ? WORLD_COLORS.danger
        : WORLD_COLORS.route;

  if (branch.state === "disconnected") {
    for (const [start, end] of [
      [-9, -3],
      [3, 9]
    ] as const) {
      graphics
        .moveTo(
          marker.x + branchX * start,
          marker.y + branchY * start
        )
        .lineTo(
          marker.x + branchX * end,
          marker.y + branchY * end
        )
        .stroke({
          color,
          width: 3,
          alpha: 1
        });
    }
    graphics
      .moveTo(
        marker.x + tangentX * 4,
        marker.y + tangentY * 4
      )
      .lineTo(
        marker.x - tangentX * 4,
        marker.y - tangentY * 4
      )
      .stroke({ color, width: 1.6, alpha: 0.8 });
    return;
  }
  if (branch.state === "blocked") {
    for (const offset of [-3, 3]) {
      graphics
        .moveTo(
          marker.x + tangentX * 7 + branchX * offset,
          marker.y + tangentY * 7 + branchY * offset
        )
        .lineTo(
          marker.x - tangentX * 7 + branchX * offset,
          marker.y - tangentY * 7 + branchY * offset
        )
        .stroke({ color, width: 3, alpha: 1 });
    }
    graphics
      .rect(marker.x - 3.5, marker.y - 3.5, 7, 7)
      .fill({ color, alpha: 0.94 });
    return;
  }
  if (
    branch.state === "wrong-side" ||
    branch.state === "unsupported"
  ) {
    drawRejectedBranch(
      graphics,
      marker.x,
      marker.y,
      color,
      branch.state === "unsupported"
    );
    return;
  }
  if (branch.state === "ready" && selected) {
    graphics
      .circle(marker.x, marker.y, 5)
      .stroke({ color, width: 1.8, alpha: 1 })
      .moveTo(marker.x - 3, marker.y)
      .lineTo(marker.x - 0.5, marker.y + 2.5)
      .lineTo(marker.x + 3.5, marker.y - 3)
      .stroke({ color, width: 1.7, alpha: 1 });
  } else if (branch.state === "untried" && selected) {
    graphics
      .circle(marker.x, marker.y, 3)
      .stroke({ color, width: 1.6, alpha: 0.84 });
  }
}

export function drawPrecisionSplitterOverallState(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  state: PrecisionSplitterOverallVisualState
): void {
  if (state === "wrong-input") {
    const marker = directionalPoint(x, y, dx, dy, -24, 0);
    const perpendicularX = -dy;
    const perpendicularY = dx;
    drawRejectedBranch(
      graphics,
      marker.x,
      marker.y,
      WORLD_COLORS.danger,
      false
    );
    graphics
      .moveTo(
        marker.x + dx * 3 + perpendicularX * 4,
        marker.y + dy * 3 + perpendicularY * 4
      )
      .lineTo(marker.x - dx * 8, marker.y - dy * 8)
      .lineTo(
        marker.x + dx * 3 - perpendicularX * 4,
        marker.y + dy * 3 - perpendicularY * 4
      )
      .stroke({
        color: WORLD_COLORS.danger,
        width: 2.2,
        alpha: 1
      });
    const item = directionalPoint(x, y, dx, dy, -37, 0);
    graphics
      .moveTo(item.x, item.y - 3)
      .lineTo(item.x + 3, item.y)
      .lineTo(item.x, item.y + 3)
      .lineTo(item.x - 3, item.y)
      .closePath()
      .stroke({
        color: WORLD_COLORS.highlight,
        width: 1.4,
        alpha: 0.92
      });
  } else if (state === "blocked") {
    drawRelayPlate(graphics, x, y, WORLD_COLORS.danger);
    graphics
      .moveTo(x - 2.5, y - 4)
      .lineTo(x - 2.5, y + 4)
      .moveTo(x + 2.5, y - 4)
      .lineTo(x + 2.5, y + 4)
      .stroke({
        color: WORLD_COLORS.danger,
        width: 2.2,
        alpha: 1
      });
  } else if (state === "degraded") {
    drawRelayPlate(graphics, x, y, WORLD_COLORS.resource);
    graphics
      .moveTo(x, y - 4.5)
      .lineTo(x, y + 1.5)
      .moveTo(x, y + 4)
      .lineTo(x, y + 4.2)
      .stroke({
        color: WORLD_COLORS.resource,
        width: 2.2,
        alpha: 1
      });
  }
}

export function drawPrecisionSplitterSelection(
  graphics: Graphics,
  x: number,
  y: number
): void {
  const radius = 28;
  const length = 9;
  for (const [horizontal, vertical] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    graphics
      .moveTo(
        x + horizontal * radius,
        y + vertical * (radius - length)
      )
      .lineTo(
        x + horizontal * radius,
        y + vertical * radius
      )
      .lineTo(
        x + horizontal * (radius - length),
        y + vertical * radius
      )
      .stroke({
        color: WORLD_COLORS.highlight,
        width: 2,
        alpha: 0.96
      });
  }
}

function drawRejectedBranch(
  graphics: Graphics,
  x: number,
  y: number,
  color: number,
  unsupported: boolean
): void {
  graphics
    .circle(x, y, 8)
    .fill({ color: WORLD_COLORS.field, alpha: 0.92 })
    .stroke({ color, width: 1.8, alpha: 1 })
    .moveTo(x - 4, y - 4)
    .lineTo(x + 4, y + 4)
    .moveTo(x + 4, y - 4)
    .lineTo(x - 4, y + 4)
    .stroke({ color, width: 2.3, alpha: 1 });
  if (unsupported) {
    graphics
      .circle(x, y, 2)
      .fill({ color: WORLD_COLORS.highlight, alpha: 1 });
  }
}

function drawRelayPlate(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  graphics
    .circle(x, y, 7)
    .fill({ color: WORLD_COLORS.field, alpha: 0.94 })
    .stroke({ color, width: 1.8, alpha: 1 });
}
