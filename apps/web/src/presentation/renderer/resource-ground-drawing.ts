import type { ResourceNodeSnapshot } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { materialPaletteForResource } from "./material-palette";
import {
  projectResourceGroundField,
  type ResourceGroundProjectionContext,
  type ResourceGroundVisualKind
} from "./resource-ground-model";
import { WORLD_COLORS } from "./world-palette";

export function drawResourceGroundPatches(
  graphics: Graphics,
  nodes: readonly ResourceNodeSnapshot[],
  context: ResourceGroundProjectionContext
): void {
  const field = projectResourceGroundField(nodes, context);

  for (const patch of field.patches) {
    const palette = materialPaletteForResource(
      patch.resourceNodeId
    );
    const patchAlpha = resourcePatchAlpha(patch.visualKind);
    graphics
      .poly(offsetPolygon(patch.basinPolygon, 3, 5))
      .fill({ color: WORLD_COLORS.shadow, alpha: patchAlpha.shadow })
      .poly(patch.basinPolygon)
      .fill({ color: palette.ground, alpha: patchAlpha.basin })
      .poly(patch.outerPolygon)
      .fill({ color: palette.ground, alpha: patchAlpha.outer })
      .stroke({ color: palette.dark, width: 3, alpha: patchAlpha.edge })
      .poly(patch.outerPolygon)
      .stroke({ color: palette.base, width: 1.2, alpha: patchAlpha.highlight });
  }
  for (const patch of field.patches) {
    const palette = materialPaletteForResource(
      patch.resourceNodeId
    );
    graphics
      .poly(patch.innerPolygon)
      .fill({ color: palette.dark, alpha: 0.12 });

    if (patch.resourceNodeId === "resource-node.forest") {
      drawForestRoots(graphics, patch.x, patch.y, palette.dark);
    } else if (
      patch.resourceNodeId === "resource-node.iron-surface"
    ) {
      drawIronStrata(graphics, patch.x, patch.y, palette.light);
    } else if (
      patch.resourceNodeId === "resource-node.copper-vein"
    ) {
      drawCopperFork(graphics, patch.x, patch.y, palette.base);
    } else if (
      patch.resourceNodeId === "resource-node.coal-layer"
    ) {
      drawCoalBand(graphics, patch.x, patch.y, palette.light);
    } else if (patch.resourceNodeId === "resource-node.gold-surface") {
      drawGoldSurveyMark(graphics, patch.x, patch.y, palette.light);
    }
  }
}

function resourcePatchAlpha(kind: ResourceGroundVisualKind): {
  readonly shadow: number;
  readonly basin: number;
  readonly outer: number;
  readonly edge: number;
  readonly highlight: number;
} {
  if (kind === "forked-vein") {
    return {
      shadow: 0.065,
      basin: 0.075,
      outer: 0.14,
      edge: 0.14,
      highlight: 0.15
    };
  }
  if (kind === "survey-fan") {
    return {
      shadow: 0.07,
      basin: 0.09,
      outer: 0.17,
      edge: 0.15,
      highlight: 0.16
    };
  }
  return {
    shadow: 0.09,
    basin: 0.13,
    outer: 0.24,
    edge: 0.17,
    highlight: 0.18
  };
}

function offsetPolygon(
  polygon: readonly number[],
  offsetX: number,
  offsetY: number
): number[] {
  return polygon.map((value, index) =>
    value + (index % 2 === 0 ? offsetX : offsetY)
  );
}

function drawForestRoots(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  for (const [endX, endY] of [
    [-37, -24],
    [36, -20],
    [35, 29],
    [-33, 31]
  ] as const) {
    graphics
      .moveTo(x, y)
      .lineTo(x + endX * 0.55, y + endY * 0.42)
      .lineTo(x + endX, y + endY)
      .stroke({ color, width: 3, alpha: 0.32, cap: "round" });
  }
}

function drawIronStrata(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  for (const offset of [-18, 0, 18]) {
    graphics
      .moveTo(x - 35, y + offset + 5)
      .lineTo(x - 14, y + offset - 3)
      .lineTo(x + 10, y + offset + 2)
      .lineTo(x + 35, y + offset - 6)
      .stroke({ color, width: 2, alpha: 0.28 });
  }
}

function drawCopperFork(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  graphics
    .moveTo(x - 39, y + 27)
    .lineTo(x - 9, y + 4)
    .lineTo(x + 6, y + 11)
    .lineTo(x + 39, y - 29)
    .moveTo(x - 9, y + 4)
    .lineTo(x - 20, y - 31)
    .stroke({ color, width: 4, alpha: 0.3, cap: "round" });
}

function drawCoalBand(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  graphics
    .moveTo(x - 38, y - 10)
    .lineTo(x - 17, y - 17)
    .lineTo(x + 3, y - 9)
    .lineTo(x + 21, y - 16)
    .lineTo(x + 38, y - 8)
    .moveTo(x - 38, y + 13)
    .lineTo(x - 13, y + 6)
    .lineTo(x + 12, y + 14)
    .lineTo(x + 38, y + 7)
    .stroke({ color, width: 3, alpha: 0.25 });
}

function drawGoldSurveyMark(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  graphics
    .moveTo(x - 32, y + 18)
    .bezierCurveTo(x - 16, y - 19, x + 5, y - 29, x + 33, y - 11)
    .stroke({ color, width: 3, alpha: 0.34 })
    .moveTo(x - 25, y + 27)
    .bezierCurveTo(x - 7, y + 5, x + 10, y, x + 26, y + 13)
    .stroke({ color, width: 1.8, alpha: 0.28 })
    .poly([
      x - 6,
      y + 2,
      x + 1,
      y - 7,
      x + 9,
      y - 1,
      x + 5,
      y + 9
    ])
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 1,
      alpha: 0.18
    });
}
