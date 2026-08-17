import type {
  Direction,
  GridPosition
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import {
  directionalPoint,
  directionVector,
  drawBolt
} from "./machine-geometry-drawing";
import { WORLD_COLORS } from "./world-palette";

export function drawFootprintSelection(
  graphics: Graphics,
  footprint: readonly GridPosition[],
  anchor: GridPosition
): void {
  for (const position of footprint) {
    const x = position.x * CELL_SIZE;
    const y = position.y * CELL_SIZE;
    const anchorCell = sameGridCell(position, anchor);
    graphics
      .roundRect(x - 26, y - 26, 52, 52, 8)
      .stroke({
        color: WORLD_COLORS.highlight,
        width: anchorCell ? 2.2 : 1.2,
        alpha: anchorCell ? 0.98 : 0.66
      });
    if (anchorCell) {
      graphics
        .moveTo(x, y - 22)
        .lineTo(x + 5, y - 17)
        .lineTo(x, y - 12)
        .lineTo(x - 5, y - 17)
        .closePath()
        .fill({ color: WORLD_COLORS.highlight, alpha: 0.92 });
    }
  }
}

export function drawLinkedDecks(
  graphics: Graphics,
  footprint: readonly GridPosition[],
  accent: number,
  alpha: number
): void {
  for (const position of footprint) {
    const x = position.x * CELL_SIZE;
    const y = position.y * CELL_SIZE;
    graphics
      .roundRect(x - 20, y - 16, 46, 46, 9)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.5 * alpha })
      .roundRect(x - 23, y - 23, 46, 46, 9)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.96 * alpha })
      .stroke({ color: accent, width: 2, alpha: 0.86 * alpha });
    drawBolt(graphics, x - 17, y - 17, alpha);
    drawBolt(graphics, x + 17, y - 17, alpha);
  }
}

export function drawOutputThroat(
  graphics: Graphics,
  anchor: GridPosition,
  direction: Direction,
  alpha: number
): void {
  const x = anchor.x * CELL_SIZE;
  const y = anchor.y * CELL_SIZE;
  const [dx, dy] = directionVector(direction);
  const perpendicularX = -dy;
  const perpendicularY = dx;
  const inner = directionalPoint(x, y, dx, dy, 13, 0);
  const outer = directionalPoint(x, y, dx, dy, 28, 0);
  graphics
    .moveTo(
      inner.x + perpendicularX * 9,
      inner.y + perpendicularY * 9
    )
    .lineTo(
      outer.x + perpendicularX * 7,
      outer.y + perpendicularY * 7
    )
    .lineTo(outer.x + dx * 7, outer.y + dy * 7)
    .lineTo(
      outer.x - perpendicularX * 7,
      outer.y - perpendicularY * 7
    )
    .lineTo(
      inner.x - perpendicularX * 9,
      inner.y - perpendicularY * 9
    )
    .closePath()
    .fill({ color: WORLD_COLORS.track, alpha: 0.9 * alpha })
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 1.4,
      alpha: 0.82 * alpha
    });
}

export function footprintCentroid(
  footprint: readonly GridPosition[]
): { readonly x: number; readonly y: number } {
  const total = footprint.reduce(
    (result, position) => ({
      x: result.x + position.x * CELL_SIZE,
      y: result.y + position.y * CELL_SIZE
    }),
    { x: 0, y: 0 }
  );
  const divisor = Math.max(footprint.length, 1);
  return { x: total.x / divisor, y: total.y / divisor };
}

export function sameGridCell(
  a: GridPosition,
  b: GridPosition
): boolean {
  return a.x === b.x && a.y === b.y;
}
