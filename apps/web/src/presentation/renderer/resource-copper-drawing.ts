import { Graphics } from "pixi.js";
import type { MaterialPalette } from "./material-palette";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";
import { WORLD_COLORS } from "./world-palette";

export const COPPER_FORK_DRAWING_CONTRACT = {
  trunkOutlineWidth: 18,
  trunkFillWidth: 11,
  branchOutlineWidth: 14,
  branchFillWidth: 8.6,
  baseWidth: 44,
  terminalShape: "faceted-cross-section",
  terminalRadius: 7
} as const;

export function drawCopperFork(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  palette: MaterialPalette
): void {
  const { x, y, mirror, variant } = model;
  const lean = variant % 2 === 0 ? -1 : 1;
  const junctionX = lean;
  const junctionY = -8;

  drawCopperSocket(graphics, x, y, mirror, palette);
  drawCopperTrunk(graphics, x, y, mirror, junctionX, junctionY, palette);

  const branches = [
    [-21, -27],
    [1, -36],
    [21, -27]
  ] as const;
  for (const [endX, endY] of branches) {
    drawCopperBranch(
      graphics,
      x,
      y,
      mirror,
      junctionX,
      junctionY,
      endX,
      endY,
      palette
    );
  }

  drawTrunkBands(graphics, x + lean * mirror, y, mirror, palette);
}

function drawCopperSocket(
  graphics: Graphics,
  x: number,
  y: number,
  mirror: -1 | 1,
  palette: MaterialPalette
): void {
  graphics
    .poly([
      x - 22 * mirror,
      y + 17,
      x - 17 * mirror,
      y + 5,
      x - 7 * mirror,
      y + 1,
      x + 8 * mirror,
      y + 2,
      x + 19 * mirror,
      y + 8,
      x + 22 * mirror,
      y + 19,
      x + 8 * mirror,
      y + 22,
      x - 11 * mirror,
      y + 22
    ])
    .fill({ color: palette.dark, alpha: 1 })
    .stroke({ color: WORLD_COLORS.shadow, width: 2.6, alpha: 1 })
    .poly([
      x - 14 * mirror,
      y + 13,
      x - 6 * mirror,
      y + 6,
      x + 7 * mirror,
      y + 6,
      x + 15 * mirror,
      y + 13,
      x + 7 * mirror,
      y + 18,
      x - 8 * mirror,
      y + 18
    ])
    .fill({ color: palette.base, alpha: 0.78 });
}

function drawCopperTrunk(
  graphics: Graphics,
  x: number,
  y: number,
  mirror: -1 | 1,
  junctionX: number,
  junctionY: number,
  palette: MaterialPalette
): void {
  const c = COPPER_FORK_DRAWING_CONTRACT;
  graphics
    .moveTo(x, y + 18)
    .quadraticCurveTo(
      x - 1 * mirror,
      y + 3,
      x + junctionX * mirror,
      y + junctionY
    )
    .stroke({
      color: WORLD_COLORS.shadow,
      width: c.trunkOutlineWidth,
      alpha: 0.98,
      cap: "round",
      join: "round"
    })
    .moveTo(x - 1.5 * mirror, y + 17)
    .quadraticCurveTo(
      x - 2 * mirror,
      y + 3,
      x + (junctionX - 1) * mirror,
      y + junctionY
    )
    .stroke({
      color: palette.base,
      width: c.trunkFillWidth,
      alpha: 1,
      cap: "round",
      join: "round"
    });
}

function drawCopperBranch(
  graphics: Graphics,
  x: number,
  y: number,
  mirror: -1 | 1,
  junctionX: number,
  junctionY: number,
  endX: number,
  endY: number,
  palette: MaterialPalette
): void {
  const c = COPPER_FORK_DRAWING_CONTRACT;
  const controlX = (junctionX + endX) * 0.48;
  const controlY = junctionY + (endY - junctionY) * 0.42;
  graphics
    .moveTo(x + junctionX * mirror, y + junctionY)
    .quadraticCurveTo(
      x + controlX * mirror,
      y + controlY,
      x + endX * mirror,
      y + endY
    )
    .stroke({
      color: WORLD_COLORS.shadow,
      width: c.branchOutlineWidth,
      alpha: 0.98,
      cap: "round",
      join: "round"
    })
    .moveTo(x + (junctionX - 1) * mirror, y + junctionY - 1)
    .quadraticCurveTo(
      x + (controlX - 1) * mirror,
      y + controlY - 1,
      x + (endX - 1) * mirror,
      y + endY - 1
    )
    .stroke({
      color: palette.base,
      width: c.branchFillWidth,
      alpha: 1,
      cap: "round",
      join: "round"
    });
  drawTerminalSection(graphics, x + endX * mirror, y + endY, palette);
}

function drawTerminalSection(
  graphics: Graphics,
  x: number,
  y: number,
  palette: MaterialPalette
): void {
  const radius = COPPER_FORK_DRAWING_CONTRACT.terminalRadius;
  graphics
    .poly([
      x - radius,
      y,
      x - radius * 0.55,
      y - radius * 0.82,
      x + radius * 0.55,
      y - radius * 0.82,
      x + radius,
      y,
      x + radius * 0.55,
      y + radius * 0.82,
      x - radius * 0.55,
      y + radius * 0.82
    ])
    .fill({ color: palette.dark, alpha: 1 })
    .stroke({ color: WORLD_COLORS.shadow, width: 1.8, alpha: 1 })
    .poly([
      x - radius * 0.48,
      y,
      x - radius * 0.25,
      y - radius * 0.42,
      x + radius * 0.36,
      y - radius * 0.38,
      x + radius * 0.48,
      y + radius * 0.08,
      x,
      y + radius * 0.46
    ])
    .fill({ color: palette.light, alpha: 0.92 })
    .moveTo(x - 2.5, y - 1.5)
    .lineTo(x + 2.8, y + 1.4)
    .stroke({ color: palette.dark, width: 1.7, alpha: 0.95 });
}

function drawTrunkBands(
  graphics: Graphics,
  x: number,
  y: number,
  mirror: -1 | 1,
  palette: MaterialPalette
): void {
  for (const offsetY of [2, 10]) {
    graphics
      .moveTo(x - 7 * mirror, y + offsetY)
      .lineTo(x + 7 * mirror, y + offsetY - 1)
      .stroke({ color: palette.dark, width: 3, alpha: 0.95 })
      .moveTo(x - 4.5 * mirror, y + offsetY - 1.5)
      .lineTo(x + 4 * mirror, y + offsetY - 2.1)
      .stroke({ color: palette.light, width: 1.2, alpha: 0.88 });
  }
}
