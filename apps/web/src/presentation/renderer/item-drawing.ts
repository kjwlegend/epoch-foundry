import type { Direction, ItemId } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import { directionVector } from "./machine-geometry-drawing";
import { materialPaletteForItem } from "./material-palette";

export function drawMovingItem(
  graphics: Graphics,
  x: number,
  y: number,
  direction: Direction,
  progress: number,
  itemId: ItemId
): void {
  const [dx, dy] = directionVector(direction);
  const travel = (progress - 0.5) * (CELL_SIZE - 16);
  const px = x + dx * travel;
  const py = y + dy * travel;
  drawItemAt(graphics, px, py, itemId);
}

export function drawItemAt(
  graphics: Graphics,
  px: number,
  py: number,
  itemId: ItemId
): void {
  const palette = materialPaletteForItem(itemId);
  const color = palette.base;

  graphics
    .ellipse(px + 1.8, py + 3.5, 9, 4.8)
    .fill({ color: 0x07100c, alpha: 0.48 });

  if (itemId === "item.wood") {
    graphics
      .roundRect(px - 8, py - 5, 16, 10, 5)
      .fill({ color, alpha: 0.95 })
      .circle(px, py, 3)
      .stroke({ color: palette.dark, width: 1 })
      .moveTo(px - 4, py - 3.5)
      .lineTo(px + 5, py - 3.5)
      .stroke({
        color: palette.light,
        width: 1,
        alpha: 0.7
      });
  } else if (itemId === "item.copper-ore") {
    graphics
      .moveTo(px - 8, py + 6)
      .lineTo(px, py - 5)
      .lineTo(px + 8, py + 4)
      .stroke({ color: palette.dark, width: 5 })
      .moveTo(px - 8, py + 4)
      .lineTo(px, py - 7)
      .lineTo(px + 8, py + 2)
      .stroke({ color, width: 2.5 });
  } else if (itemId === "item.coal") {
    graphics
      .circle(px - 4, py, 5)
      .circle(px + 3, py + 2, 6)
      .circle(px + 2, py - 4, 4)
      .fill({ color, alpha: 1 })
      .circle(px - 4, py, 5)
      .circle(px + 3, py + 2, 6)
      .circle(px + 2, py - 4, 4)
      .stroke({
        color: palette.light,
        width: 1.8,
        alpha: 0.92
      })
      .moveTo(px - 5, py - 2)
      .lineTo(px - 1, py + 2)
      .moveTo(px + 1, py - 4)
      .lineTo(px + 5, py + 1)
      .stroke({
        color: palette.light,
        width: 1.5,
        alpha: 0.88
      });
  } else if (itemId === "item.wood-plank") {
    graphics
      .roundRect(px - 9, py - 4, 18, 8, 2)
      .fill({ color, alpha: 1 })
      .moveTo(px - 4, py - 3)
      .lineTo(px - 4, py + 3)
      .stroke({ color: palette.dark, width: 1 })
      .moveTo(px - 7, py - 2)
      .lineTo(px + 7, py - 2)
      .stroke({
        color: palette.light,
        width: 1,
        alpha: 0.7
      });
  } else if (itemId === "item.gold-ore") {
    graphics
      .poly([
        px,
        py - 8,
        px + 7,
        py - 3,
        px + 5,
        py + 6,
        px,
        py + 8,
        px - 6,
        py + 3,
        px - 6,
        py - 4
      ])
      .fill({ color: palette.dark, alpha: 1 })
      .stroke({ color, width: 1.8, alpha: 1 })
      .moveTo(px - 3, py - 5)
      .lineTo(px + 4, py + 3)
      .lineTo(px, py + 5)
      .stroke({
        color: palette.light,
        width: 1.1,
        alpha: 0.88
      });
  } else {
    graphics
      .poly([
        px,
        py - 8,
        px + 8,
        py - 2,
        px + 5,
        py + 7,
        px - 6,
        py + 6,
        px - 8,
        py - 2
      ])
      .fill({ color: palette.dark, alpha: 1 })
      .stroke({ color, width: 1.5, alpha: 0.95 })
      .moveTo(px - 3, py - 5)
      .lineTo(px + 4, py - 2)
      .stroke({
        color: palette.light,
        width: 1.2,
        alpha: 0.78
      });
  }
}
