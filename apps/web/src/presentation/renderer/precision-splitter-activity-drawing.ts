import type { BuildingSnapshot } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { drawMovingItem } from "./item-drawing";
import { directionVector } from "./machine-geometry-drawing";
import { precisionSplitterRenderModel } from "./precision-splitter-render-model";
import {
  drawPrecisionSplitterBranchState,
  drawPrecisionSplitterOverallState,
  drawPrecisionSplitterSelection
} from "./precision-splitter-state-drawing";
import { WORLD_COLORS } from "./world-palette";

export function drawPrecisionSplitterActivity(
  graphics: Graphics,
  building: BuildingSnapshot,
  x: number,
  y: number,
  options: {
    readonly reducedMotion: boolean;
    readonly selected: boolean;
    readonly drawItem?: boolean;
  }
): void {
  if (building.kind !== "splitter") {
    throw new Error(
      `Precision splitter activity received ${building.kind}`
    );
  }
  const model = precisionSplitterRenderModel(building);
  const [dx, dy] = directionVector(building.direction);

  drawPreferredTongue(
    graphics,
    x,
    y,
    dx,
    dy,
    model.preferredPortId === "output.left" ? -1 : 1,
    options.reducedMotion ? null : model.itemProgress
  );
  drawPrecisionSplitterBranchState(
    graphics,
    x,
    y,
    dx,
    dy,
    -1,
    model.left,
    options.selected
  );
  drawPrecisionSplitterBranchState(
    graphics,
    x,
    y,
    dx,
    dy,
    1,
    model.right,
    options.selected
  );

  if (building.item && options.drawItem !== false) {
    drawMovingItem(
      graphics,
      x,
      y,
      building.direction,
      (model.itemProgress ?? 0) * 0.5,
      building.item.itemId
    );
  }
  drawPrecisionSplitterOverallState(
    graphics,
    x,
    y,
    dx,
    dy,
    model.overallState
  );
  if (options.selected) {
    drawPrecisionSplitterSelection(graphics, x, y);
  }
}

function drawPreferredTongue(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  side: -1 | 1,
  itemProgress: number | null
): void {
  const branchX = -dy * side;
  const branchY = dx * side;
  const tangentX = -branchY;
  const tangentY = branchX;
  const extension =
    11 +
    (itemProgress === null
      ? 0
      : Math.sin(itemProgress * Math.PI) * 2);
  const tipX = x + branchX * extension;
  const tipY = y + branchY * extension;
  graphics
    .moveTo(
      x + tangentX * 3.8,
      y + tangentY * 3.8
    )
    .lineTo(
      tipX - branchX * 2 + tangentX * 3.8,
      tipY - branchY * 2 + tangentY * 3.8
    )
    .lineTo(tipX + branchX * 4, tipY + branchY * 4)
    .lineTo(
      tipX - branchX * 2 - tangentX * 3.8,
      tipY - branchY * 2 - tangentY * 3.8
    )
    .lineTo(
      x - tangentX * 3.8,
      y - tangentY * 3.8
    )
    .closePath()
    .fill({
      color: WORLD_COLORS.brassLight,
      alpha: 0.96
    })
    .stroke({
      color: WORLD_COLORS.shadow,
      width: 1.2,
      alpha: 0.9
    });
}
