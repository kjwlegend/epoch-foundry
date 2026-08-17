import { Graphics } from "pixi.js";
import type { MaterialPalette } from "./material-palette";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";
import { WORLD_COLORS } from "./world-palette";

export function drawGoldCrown(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  palette: MaterialPalette
): void {
  const { x, y, mirror, variant } = model;
  graphics
    .poly([
      x - 27 * mirror,
      y + 8,
      x - 18 * mirror,
      y - 2,
      x,
      y + 1,
      x + 19 * mirror,
      y - 3,
      x + 27 * mirror,
      y + 9,
      x + 17 * mirror,
      y + 14,
      x - 17 * mirror,
      y + 14
    ])
    .fill({ color: palette.dark, alpha: 0.96 })
    .stroke({ color: WORLD_COLORS.shadow, width: 2.2, alpha: 0.99 });
  const shards = [
    [-19, 8, 0.78, -5],
    [19, 9, 0.72, 6],
    [-7, 7, 0.96, -2],
    [5, 8, 1.2, 1]
  ] as const;
  for (const [index, [offsetX, offsetY, scale, baseLean]] of shards.entries()) {
    const variantLean = ((variant + index) % 3) - 1;
    drawGoldShard(
      graphics,
      x + offsetX * mirror,
      y + offsetY,
      scale,
      (baseLean + variantLean) * mirror,
      palette
    );
  }
}

function drawGoldShard(
  graphics: Graphics,
  x: number,
  baseY: number,
  scale: number,
  lean: number,
  palette: MaterialPalette
): void {
  graphics
    .poly([
      x - 7 * scale,
      baseY + 6 * scale,
      x - 5 * scale + lean,
      baseY - 12 * scale,
      x + lean,
      baseY - 30 * scale,
      x + 6 * scale + lean,
      baseY - 12 * scale,
      x + 8 * scale,
      baseY + 5 * scale,
      x + 1 * scale,
      baseY + 8 * scale
    ])
    .fill({ color: palette.base, alpha: 1 })
    .stroke({ color: WORLD_COLORS.shadow, width: 2.2, alpha: 0.99 })
    .poly([
      x - 5 * scale + lean,
      baseY - 12 * scale,
      x + lean,
      baseY - 30 * scale,
      x + 1 * scale + lean,
      baseY - 9 * scale,
      x - 3 * scale,
      baseY - 2 * scale
    ])
    .fill({ color: palette.light, alpha: 0.92 })
    .poly([
      x + 1 * scale + lean,
      baseY - 9 * scale,
      x + 6 * scale + lean,
      baseY - 12 * scale,
      x + 8 * scale,
      baseY + 5 * scale,
      x + 1 * scale,
      baseY + 8 * scale
    ])
    .fill({ color: palette.dark, alpha: 0.72 })
    .poly([
      x - 2.5 * scale,
      baseY - 8 * scale,
      x + 1.5 * scale,
      baseY - 5 * scale,
      x - 1 * scale,
      baseY - 1 * scale
    ])
    .fill({ color: palette.dark, alpha: 0.96 });
}
