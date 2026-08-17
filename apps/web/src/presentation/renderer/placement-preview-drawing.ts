import type { Direction } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import type {
  DemolishAreaPreview,
  BuildPreviewReason,
  BuildPreviewSpatial
} from "../../application/controllers/build-tool-model";
import { CELL_SIZE, HALF_CELL } from "../camera/world-camera";
import {
  cellCenter,
  drawDemolishSpatial,
  drawPlacementSpatial,
  drawReorientSpatial
} from "./preview-spatial-drawing";
import { WORLD_COLORS } from "./world-palette";

export function drawAllowedPlacementFeedback(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  direction: Direction
): void {
  drawPlacementSpatial(graphics, spatial, direction, true);
  const { x, y } = cellCenter(spatial.anchor);
  drawCheckGlyph(graphics, x - 18, y - 18);
}

export function drawRejectedPlacementFeedback(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  direction: Direction,
  reason: BuildPreviewReason
): void {
  drawPlacementSpatial(graphics, spatial, direction, false);
  const { x, y } = cellCenter(spatial.anchor);
  drawRejectGlyph(graphics, x - 18, y - 18);
  drawReasonGlyph(graphics, x + 17, y - 17, reason);
}

export function drawReorientPreview(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  direction: Direction
): void {
  drawReorientSpatial(graphics, spatial, direction);
  const { x, y } = cellCenter(spatial.anchor);
  drawReorientGlyph(graphics, x - 18, y - 18);
}

export function drawDemolishPreview(
  graphics: Graphics,
  spatial: BuildPreviewSpatial,
  allowed: boolean
): void {
  drawDemolishSpatial(graphics, spatial, allowed);
  const { x, y } = cellCenter(spatial.anchor);
  if (allowed) {
    return;
  }
  drawGlyphPlate(graphics, x, y, WORLD_COLORS.danger);
  graphics
    .circle(x, y, 5.5)
    .stroke({ color: WORLD_COLORS.danger, width: 2 })
    .moveTo(x - 4, y + 4)
    .lineTo(x + 4, y - 4)
    .stroke({ color: WORLD_COLORS.danger, width: 2 });
}

export function drawDemolishAreaSelection(
  graphics: Graphics,
  preview: DemolishAreaPreview
): void {
  const minX = Math.min(preview.start.x, preview.end.x);
  const maxX = Math.max(preview.start.x, preview.end.x);
  const minY = Math.min(preview.start.y, preview.end.y);
  const maxY = Math.max(preview.start.y, preview.end.y);
  const left = minX * CELL_SIZE - HALF_CELL + 2;
  const top = minY * CELL_SIZE - HALF_CELL + 2;
  const width = (maxX - minX + 1) * CELL_SIZE - 4;
  const height = (maxY - minY + 1) * CELL_SIZE - 4;

  graphics
    .rect(left, top, width, height)
    .fill({ color: WORLD_COLORS.danger, alpha: 0.055 })
    .stroke({ color: WORLD_COLORS.danger, width: 2.5, alpha: 0.95 });

  for (const target of preview.targets) {
    drawDemolishSpatial(graphics, target, true);
  }
}

function drawCheckGlyph(graphics: Graphics, x: number, y: number): void {
  drawGlyphPlate(graphics, x, y, WORLD_COLORS.success);
  graphics
    .moveTo(x - 4.5, y)
    .lineTo(x - 1, y + 3.5)
    .lineTo(x + 5, y - 4)
    .stroke({
      color: WORLD_COLORS.success,
      width: 2.4,
      alpha: 1
    });
}

function drawRejectGlyph(graphics: Graphics, x: number, y: number): void {
  drawGlyphPlate(graphics, x, y, WORLD_COLORS.danger);
  graphics
    .moveTo(x - 4, y - 4)
    .lineTo(x + 4, y + 4)
    .moveTo(x + 4, y - 4)
    .lineTo(x - 4, y + 4)
    .stroke({
      color: WORLD_COLORS.danger,
      width: 2.5,
      alpha: 1
    });
}

function drawReorientGlyph(graphics: Graphics, x: number, y: number): void {
  const arcStart = Math.PI * 0.15;
  const arcEnd = Math.PI * 1.65;
  drawGlyphPlate(graphics, x, y, WORLD_COLORS.success);
  graphics
    .moveTo(
      x + Math.cos(arcStart) * 5,
      y + Math.sin(arcStart) * 5
    )
    .arc(x, y, 5, arcStart, arcEnd)
    .stroke({
      color: WORLD_COLORS.success,
      width: 2,
      alpha: 1
    })
    .moveTo(x + 5.5, y - 1)
    .lineTo(x + 5.5, y - 5)
    .lineTo(x + 2, y - 3)
    .closePath()
    .fill({ color: WORLD_COLORS.success, alpha: 1 });
}

function drawReasonGlyph(
  graphics: Graphics,
  x: number,
  y: number,
  reason: BuildPreviewReason
): void {
  drawGlyphPlate(graphics, x, y, WORLD_COLORS.danger);
  if (reason === "occupied") {
    graphics
      .rect(x - 5, y - 2, 7, 7)
      .stroke({ color: WORLD_COLORS.danger, width: 1.8 })
      .rect(x - 2, y - 5, 7, 7)
      .stroke({ color: WORLD_COLORS.danger, width: 1.8 });
    return;
  }
  if (reason === "hub") {
    graphics
      .moveTo(x, y - 6)
      .lineTo(x + 5, y - 3)
      .lineTo(x + 4, y + 3)
      .lineTo(x, y + 6)
      .lineTo(x - 4, y + 3)
      .lineTo(x - 5, y - 3)
      .closePath()
      .stroke({ color: WORLD_COLORS.danger, width: 1.8 });
    return;
  }
  if (reason === "locked") {
    graphics
      .moveTo(x - 4, y - 1)
      .arc(x, y - 1, 4, Math.PI, 0)
      .stroke({ color: WORLD_COLORS.danger, width: 1.8 })
      .roundRect(x - 5, y - 1, 10, 7, 2)
      .stroke({ color: WORLD_COLORS.danger, width: 1.8 });
    return;
  }
  graphics
    .moveTo(x, y - 6)
    .lineTo(x + 6, y)
    .lineTo(x, y + 6)
    .lineTo(x - 6, y)
    .closePath()
    .stroke({ color: WORLD_COLORS.danger, width: 1.8 })
    .moveTo(x - 5, y + 5)
    .lineTo(x + 5, y - 5)
    .stroke({ color: WORLD_COLORS.danger, width: 1.8 });
}

function drawGlyphPlate(
  graphics: Graphics, x: number, y: number, color: number
): void {
  graphics
    .circle(x, y, 9)
    .fill({ color: WORLD_COLORS.field, alpha: 0.94 })
    .stroke({ color, width: 1.8, alpha: 1 });
}
