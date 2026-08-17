import { Graphics } from "pixi.js";
import type { MaterialPalette } from "./material-palette";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";
import { WORLD_COLORS } from "./world-palette";

export function drawCoalCluster(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  palette: MaterialPalette
): void {
  const { x, y, mirror, variant } = model;
  const lumps = [
    [6, -11, 11],
    [-22, 7, 11],
    [-8, 1, 14],
    [9, 2, 15],
    [24, 8, 10]
  ] as const;
  for (const [index, [offsetX, offsetY, radius]] of lumps.entries()) {
    const shift = ((variant + index) % 3) - 1;
    drawCoalLump(
      graphics,
      x + (offsetX + shift) * mirror,
      y + offsetY,
      radius,
      palette,
      index
    );
  }
}

function drawCoalLump(
  graphics: Graphics,
  x: number,
  y: number,
  radius: number,
  palette: MaterialPalette,
  index: number
): void {
  graphics
    .poly([
      x - radius,
      y,
      x - radius * 0.55,
      y - radius,
      x + radius * 0.25,
      y - radius * 0.82,
      x + radius,
      y - radius * 0.12,
      x + radius * 0.62,
      y + radius * 0.8,
      x - radius * 0.35,
      y + radius
    ])
    .fill({ color: palette.base, alpha: 1 })
    .stroke({ color: WORLD_COLORS.shadow, width: 2.2, alpha: 0.99 })
    .poly([
      x - radius * 0.55,
      y - radius,
      x + radius * 0.25,
      y - radius * 0.82,
      x + radius * 0.06,
      y - radius * 0.24,
      x - radius * 0.56,
      y - radius * 0.18
    ])
    .fill({ color: palette.light, alpha: 0.62 })
    .circle(
      x + radius * (index % 2 === 0 ? 0.22 : -0.18),
      y + radius * 0.18,
      Math.max(3.2, radius * 0.28)
    )
    .fill({ color: palette.dark, alpha: 1 })
    .circle(
      x + radius * (index % 2 === 0 ? -0.38 : 0.34),
      y - radius * 0.12,
      Math.max(2, radius * 0.17)
    )
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.94 })
    .moveTo(x - radius * 0.28, y - radius * 0.56)
    .lineTo(x - radius * 0.02, y - radius * 0.12)
    .lineTo(x + radius * 0.31, y - radius * 0.34)
    .stroke({ color: palette.dark, width: 1.8, alpha: 0.96 });
}
