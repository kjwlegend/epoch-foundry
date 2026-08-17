import { Graphics } from "pixi.js";
import type { MaterialPalette } from "./material-palette";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";
import { WORLD_COLORS } from "./world-palette";

export const IRON_OUTCROP_DRAWING_CONTRACT = {
  dominantBodyColor: 0x59656e,
  middleFacetColor: 0x74818a,
  narrowRidgeColor: 0xaab4b9,
  deepFaultColor: 0x303940,
  faultBlockCount: 3,
  strataLineCount: 4,
  outlineWidth: 2.6,
  lightFacetMaximumAlpha: 0.58
} as const;

export function drawIronOutcrop(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  _palette: MaterialPalette
): void {
  const { x, y, mirror, variant } = model;
  const stagger = variant % 2 === 0 ? -1 : 1;

  drawFaultBlock(graphics, x - 21 * mirror, y + 7, mirror, 0.76, -2);
  drawFaultBlock(graphics, x + 21 * mirror, y + 8, mirror, 0.7, 1);
  drawMainFaultMass(graphics, x + stagger * mirror, y + 6, mirror);
  drawIronStrata(graphics, x + stagger * mirror, y + 6, mirror);
}

function drawFaultBlock(
  graphics: Graphics,
  x: number,
  baseY: number,
  mirror: -1 | 1,
  scale: number,
  topShift: number
): void {
  const c = IRON_OUTCROP_DRAWING_CONTRACT;
  graphics
    .poly([
      x - 16 * scale * mirror,
      baseY + 5 * scale,
      x - 14 * scale * mirror,
      baseY - 13 * scale,
      x - 6 * scale * mirror,
      baseY + (-24 + topShift) * scale,
      x + 8 * scale * mirror,
      baseY + (-22 + topShift) * scale,
      x + 16 * scale * mirror,
      baseY - 8 * scale,
      x + 13 * scale * mirror,
      baseY + 7 * scale
    ])
    .fill({ color: c.dominantBodyColor, alpha: 1 })
    .stroke({ color: WORLD_COLORS.shadow, width: c.outlineWidth, alpha: 0.99 })
    .poly([
      x - 14 * scale * mirror,
      baseY - 13 * scale,
      x - 6 * scale * mirror,
      baseY + (-24 + topShift) * scale,
      x + 8 * scale * mirror,
      baseY + (-22 + topShift) * scale,
      x + 2 * scale * mirror,
      baseY - 14 * scale,
      x - 8 * scale * mirror,
      baseY - 10 * scale
    ])
    .fill({ color: c.narrowRidgeColor, alpha: c.lightFacetMaximumAlpha })
    .poly([
      x + 8 * scale * mirror,
      baseY + (-22 + topShift) * scale,
      x + 16 * scale * mirror,
      baseY - 8 * scale,
      x + 13 * scale * mirror,
      baseY + 7 * scale,
      x + 3 * scale * mirror,
      baseY + 1 * scale,
      x + 2 * scale * mirror,
      baseY - 14 * scale
    ])
    .fill({ color: c.deepFaultColor, alpha: 0.94 });
}

function drawMainFaultMass(
  graphics: Graphics,
  x: number,
  baseY: number,
  mirror: -1 | 1
): void {
  const c = IRON_OUTCROP_DRAWING_CONTRACT;
  graphics
    .poly([
      x - 29 * mirror,
      baseY + 7,
      x - 27 * mirror,
      baseY - 12,
      x - 18 * mirror,
      baseY - 28,
      x - 4 * mirror,
      baseY - 31,
      x + 4 * mirror,
      baseY - 24,
      x + 13 * mirror,
      baseY - 27,
      x + 27 * mirror,
      baseY - 13,
      x + 29 * mirror,
      baseY + 7,
      x + 12 * mirror,
      baseY + 12,
      x - 13 * mirror,
      baseY + 11
    ])
    .fill({ color: c.dominantBodyColor, alpha: 1 })
    .stroke({ color: WORLD_COLORS.shadow, width: c.outlineWidth, alpha: 1 })
    .poly([
      x - 27 * mirror,
      baseY - 12,
      x - 18 * mirror,
      baseY - 28,
      x - 4 * mirror,
      baseY - 31,
      x + 4 * mirror,
      baseY - 24,
      x - 2 * mirror,
      baseY - 16,
      x - 17 * mirror,
      baseY - 13
    ])
    .fill({ color: c.narrowRidgeColor, alpha: c.lightFacetMaximumAlpha })
    .poly([
      x + 4 * mirror,
      baseY - 24,
      x + 13 * mirror,
      baseY - 27,
      x + 27 * mirror,
      baseY - 13,
      x + 29 * mirror,
      baseY + 7,
      x + 8 * mirror,
      baseY + 3,
      x - 2 * mirror,
      baseY - 16
    ])
    .fill({ color: c.deepFaultColor, alpha: 0.92 })
    .poly([
      x - 17 * mirror,
      baseY - 13,
      x - 2 * mirror,
      baseY - 16,
      x + 8 * mirror,
      baseY + 3,
      x - 9 * mirror,
      baseY + 5,
      x - 25 * mirror,
      baseY + 1
    ])
    .fill({ color: c.middleFacetColor, alpha: 0.9 });
}

function drawIronStrata(
  graphics: Graphics,
  x: number,
  baseY: number,
  mirror: -1 | 1
): void {
  const c = IRON_OUTCROP_DRAWING_CONTRACT;
  for (const [left, y, right] of [
    [-23, -7, -6],
    [-19, 0, 7],
    [-13, 6, 19],
    [6, -8, 20]
  ] as const) {
    graphics
      .moveTo(x + left * mirror, baseY + y)
      .lineTo(x + right * mirror, baseY + y + 1)
      .stroke({ color: c.deepFaultColor, width: 2, alpha: 0.9 });
  }
  graphics
    .moveTo(x - 3 * mirror, baseY - 16)
    .lineTo(x + 1 * mirror, baseY - 5)
    .lineTo(x - 1 * mirror, baseY + 8)
    .stroke({ color: c.deepFaultColor, width: 2.2, alpha: 0.96 });
}
