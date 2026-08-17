import type { BuildingSnapshot } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { currentBuildingOutput } from "../../application/building-output-item";
import { directionVector } from "./machine-geometry-drawing";
import { isMachineMotionState } from "./machine-operating-state";
import { materialPaletteForItem } from "./material-palette";
import { WORLD_COLORS } from "./world-palette";

export function drawMachineMotion(
  graphics: Graphics,
  building: BuildingSnapshot,
  x: number,
  y: number,
  reducedMotion: boolean
): void {
  if (building.kind === "belt") return;
  if (!isMachineMotionState(building.diagnostic.state)) {
    return;
  }

  const output = currentBuildingOutput(building);
  const palette = output
    ? materialPaletteForItem(output.itemId)
    : null;
  if (reducedMotion) {
    const progress = Math.max(
      2,
      Math.round(
        (building.diagnostic.progressPermille / 1_000) * 28
      )
    );
    graphics
      .roundRect(x - 14, y + 14, 28, 3, 1.5)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.68 })
      .roundRect(x - 14, y + 14, progress, 3, 1.5)
      .fill({
        color: palette?.base ?? WORLD_COLORS.success,
        alpha: 0.9
      });
    return;
  }

  if (building.kind === "extractor") {
    drawExtractorStroke(graphics, building, x, y);
    return;
  }
  drawConverterStroke(
    graphics,
    building,
    x,
    y,
    palette?.base ?? WORLD_COLORS.tuner
  );
}

function drawExtractorStroke(
  graphics: Graphics,
  building: BuildingSnapshot,
  x: number,
  y: number
): void {
  const [dx, dy] = directionVector(building.direction);
  const travel =
    Math.sin(
      (building.diagnostic.progressPermille / 1_000) * Math.PI
    ) * 5;
  const headX = x - dx * travel;
  const headY = y - dy * travel;
  const perpendicularX = -dy;
  const perpendicularY = dx;
  graphics
    .moveTo(x - dx * 10, y - dy * 10)
    .lineTo(headX + dx * 7, headY + dy * 7)
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 2,
      alpha: 0.68
    })
    .moveTo(
      headX - perpendicularX * 7,
      headY - perpendicularY * 7
    )
    .lineTo(
      headX + perpendicularX * 7,
      headY + perpendicularY * 7
    )
    .stroke({
      color: WORLD_COLORS.resource,
      width: 3,
      alpha: 0.82
    });
}

function drawConverterStroke(
  graphics: Graphics,
  building: BuildingSnapshot,
  x: number,
  y: number,
  color: number
): void {
  const [dx, dy] = directionVector(building.direction);
  const perpendicularX = -dy;
  const perpendicularY = dx;
  const compression =
    9 -
    Math.sin(
      (building.diagnostic.progressPermille / 1_000) * Math.PI
    ) *
      4;

  for (const side of [-1, 1]) {
    const jawX = x + perpendicularX * compression * side;
    const jawY = y + perpendicularY * compression * side;
    graphics
      .moveTo(jawX - dx * 7, jawY - dy * 7)
      .lineTo(jawX + dx * 7, jawY + dy * 7)
      .stroke({
        color,
        width: 3.2,
        alpha: 0.86
      });
  }
}
