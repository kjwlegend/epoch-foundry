import { Graphics } from "pixi.js";
import type { MaterialPalette } from "./material-palette";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";

const BARK_DARK = 0x34251d;
const BARK_BASE = 0x765039;
const BARK_LIGHT = 0xb98555;
const WOOD_CUT = 0xd5a66f;

export function drawTimberStand(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  palette: MaterialPalette
): void {
  const { x, y, mirror, variant } = model;
  const shift = variant % 2 === 0 ? -1 : 1;

  drawFallenBranch(graphics, x, y, mirror, palette.dark);
  for (const [offsetX, offsetY, radius, height] of [
    [-17 + shift, 7, 8, 20],
    [1, 6, 11, 31],
    [18 - shift, 9, 7, 17]
  ] as const) {
    drawStump(
      graphics,
      x + offsetX * mirror,
      y + offsetY,
      radius,
      height
    );
  }
}

function drawFallenBranch(
  graphics: Graphics,
  x: number,
  y: number,
  mirror: -1 | 1,
  mossColor: number
): void {
  graphics
    .poly([
      x - 26 * mirror,
      y - 7,
      x - 22 * mirror,
      y - 15,
      x + 20 * mirror,
      y - 25,
      x + 26 * mirror,
      y - 18,
      x + 12 * mirror,
      y - 12,
      x - 18 * mirror,
      y - 3
    ])
    .fill({ color: BARK_DARK, alpha: 1 })
    .stroke({ color: 0x211914, width: 1.9, alpha: 0.98 })
    .moveTo(x - 17 * mirror, y - 10)
    .lineTo(x + 19 * mirror, y - 21)
    .stroke({ color: BARK_LIGHT, width: 1.5, alpha: 0.74 })
    .circle(x + 4 * mirror, y - 16, 2.2)
    .fill({ color: mossColor, alpha: 0.5 });
}

function drawStump(
  graphics: Graphics,
  x: number,
  baseY: number,
  radius: number,
  height: number
): void {
  const topY = baseY - height;
  graphics
    .poly([
      x - radius - 2,
      baseY + 2,
      x - radius,
      topY,
      x + radius,
      topY,
      x + radius + 2,
      baseY + 2,
      x + radius * 0.38,
      baseY + 4,
      x,
      baseY + 1,
      x - radius * 0.42,
      baseY + 4
    ])
    .fill({ color: BARK_BASE, alpha: 1 })
    .stroke({ color: BARK_DARK, width: 1.9, alpha: 0.99 })
    .poly([
      x + radius * 0.28,
      topY + 2,
      x + radius,
      topY + 1,
      x + radius + 1,
      baseY,
      x + radius * 0.4,
      baseY + 1
    ])
    .fill({ color: BARK_DARK, alpha: 0.48 })
    .moveTo(x - radius * 0.56, topY + 3)
    .lineTo(x - radius * 0.62, baseY - 2)
    .stroke({ color: BARK_LIGHT, width: 1.1, alpha: 0.78 })
    .ellipse(x, topY, radius, Math.max(2.8, radius * 0.44))
    .fill({ color: WOOD_CUT, alpha: 1 })
    .stroke({ color: BARK_DARK, width: 1.7, alpha: 0.99 })
    .ellipse(x, topY, radius * 0.61, Math.max(1.4, radius * 0.25))
    .stroke({ color: BARK_BASE, width: 1, alpha: 0.92 })
    .ellipse(x, topY, radius * 0.29, Math.max(0.8, radius * 0.12))
    .stroke({ color: BARK_DARK, width: 0.9, alpha: 0.88 })
    .moveTo(x - radius * 0.18, topY - 1)
    .lineTo(x + radius * 0.36, topY + 1)
    .stroke({ color: BARK_DARK, width: 0.9, alpha: 0.86 });
}
