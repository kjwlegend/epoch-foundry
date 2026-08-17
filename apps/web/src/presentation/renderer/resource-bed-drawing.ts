import { Graphics } from "pixi.js";
import { materialPaletteForResource } from "./material-palette";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";
import { WORLD_COLORS } from "./world-palette";

/** Draws a low, irregular extraction bed beneath the mineable world object. */
export function drawResourceBed(
  graphics: Graphics,
  model: ResourceNodeWorldModel
): void {
  const palette = materialPaletteForResource(model.resourceNodeId);
  const { x, y, contactShadow } = model;
  const shadowPolygon = offsetPolygon(
    model.groundContact.skirtPolygon,
    3,
    5
  );

  graphics
    .ellipse(
      x + contactShadow.offsetX,
      y + contactShadow.offsetY + 6,
      contactShadow.radiusX,
      contactShadow.radiusY
    )
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.34 })
    .poly(shadowPolygon)
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.24 })
    .poly([...model.groundContact.skirtPolygon])
    .fill({ color: WORLD_COLORS.groundSoil, alpha: 0.5 })
    .poly([...model.bedPolygon])
    .fill({ color: WORLD_COLORS.groundSoilDark, alpha: 0.74 })
    .poly([...model.bedPolygon])
    .fill({ color: palette.ground, alpha: resourceBedMaterialAlpha(model.visualKind) })
    .stroke({
      color: WORLD_COLORS.groundDust,
      width: 1,
      alpha: 0.22
    });

  drawFrontLip(
    graphics,
    model.bedPolygon,
    WORLD_COLORS.groundSoilDark
  );
  drawEdgeDebris(graphics, model, palette.dark);

  if (model.visualKind === "timber-stand") {
    drawRootBed(graphics, x, y, palette.dark, model.mirror);
    return;
  }
  if (model.visualKind === "iron-outcrop") {
    drawStrataBed(graphics, x, y, palette.light, model.mirror);
    return;
  }
  if (model.visualKind === "copper-fork") {
    drawVeinBed(graphics, x, y, palette.base, model.mirror);
    return;
  }
  if (model.visualKind === "coal-cluster") {
    drawCompressedBed(graphics, x, y, palette.light);
    return;
  }
  drawGravelBed(
    graphics,
    x,
    y,
    palette.base,
    palette.light,
    model.variant
  );
}

function resourceBedMaterialAlpha(
  kind: ResourceNodeWorldModel["visualKind"]
): number {
  if (kind === "gold-crown") return 0.14;
  if (kind === "copper-fork") return 0.12;
  if (kind === "iron-outcrop") return 0.18;
  if (kind === "coal-cluster") return 0.16;
  return 0.13;
}

function drawEdgeDebris(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  materialColor: number
): void {
  for (const debris of model.groundContact.edgeDebris) {
    const cosine = Math.cos(debris.rotation);
    const sine = Math.sin(debris.rotation);
    const points = ([
      [-debris.radiusX, 0],
      [0, -debris.radiusY],
      [debris.radiusX, 0],
      [0, debris.radiusY]
    ] as const).flatMap(([localX, localY]) => [
      debris.x + localX * cosine - localY * sine,
      debris.y + localX * sine + localY * cosine
    ]);
    graphics
      .poly(offsetPolygon(points, 1.2, 1.8))
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.18 })
      .poly(points)
      .fill({
        color: debris.materialTrace
          ? materialColor
          : WORLD_COLORS.groundDust,
        alpha: debris.materialTrace ? 0.42 : 0.28
      });
  }
}

function drawFrontLip(
  graphics: Graphics,
  polygon: readonly number[],
  color: number
): void {
  const points = pairedPoints(polygon).filter(([, y]) => {
    const centerY = polygon
      .filter((_, index) => index % 2 === 1)
      .reduce((sum, value) => sum + value, 0) /
      (polygon.length / 2);
    return y >= centerY;
  });
  if (points.length < 2) return;
  const sorted = [...points].sort((left, right) => left[0] - right[0]);
  const firstPoint = sorted[0];
  if (!firstPoint) return;
  graphics.moveTo(firstPoint[0] + 2, firstPoint[1] + 4);
  for (const [x, y] of sorted.slice(1)) {
    graphics.lineTo(x + 2, y + 4);
  }
  graphics.stroke({ color, width: 2.4, alpha: 0.54, cap: "round" });
}

function drawRootBed(
  graphics: Graphics,
  x: number,
  y: number,
  color: number,
  mirror: -1 | 1
): void {
  for (const [endX, endY] of [
    [-22, 8],
    [21, 10],
    [-15, -9],
    [17, -8]
  ] as const) {
    graphics
      .moveTo(x, y + 4)
      .quadraticCurveTo(
        x + endX * 0.42 * mirror,
        y + endY * 0.2,
        x + endX * mirror,
        y + endY
      )
      .stroke({ color, width: 2.2, alpha: 0.74, cap: "round" });
  }
}

function drawStrataBed(
  graphics: Graphics,
  x: number,
  y: number,
  color: number,
  mirror: -1 | 1
): void {
  for (const offset of [-8, 1, 10]) {
    graphics
      .moveTo(x - 19 * mirror, y + offset)
      .lineTo(x - 6 * mirror, y + offset - 3)
      .lineTo(x + 8 * mirror, y + offset)
      .lineTo(x + 19 * mirror, y + offset - 4)
      .stroke({ color, width: 1.3, alpha: 0.48 });
  }
}

function drawVeinBed(
  graphics: Graphics,
  x: number,
  y: number,
  color: number,
  mirror: -1 | 1
): void {
  graphics
    .moveTo(x - 23 * mirror, y + 8)
    .lineTo(x - 7 * mirror, y + 2)
    .lineTo(x + 2 * mirror, y + 6)
    .lineTo(x + 21 * mirror, y - 8)
    .moveTo(x + 2 * mirror, y + 6)
    .lineTo(x + 13 * mirror, y + 12)
    .stroke({ color, width: 2.4, alpha: 0.72, cap: "round" });
}

function drawCompressedBed(
  graphics: Graphics,
  x: number,
  y: number,
  color: number
): void {
  for (const offset of [-6, 2, 10]) {
    graphics
      .moveTo(x - 20, y + offset)
      .lineTo(x + 20, y + offset - 3)
      .stroke({ color, width: 1.3, alpha: 0.3 });
  }
}

function drawGravelBed(
  graphics: Graphics,
  x: number,
  y: number,
  base: number,
  light: number,
  variant: number
): void {
  const gravel = [
    [-16, 7],
    [-8, 12],
    [9, 10],
    [17, 3]
  ] as const;
  for (const [index, [offsetX, offsetY]] of gravel.entries()) {
    const radius = 2.2 + ((index + variant) % 2);
    graphics
      .poly([
        x + offsetX,
        y + offsetY - radius,
        x + offsetX + radius,
        y + offsetY,
        x + offsetX,
        y + offsetY + radius,
        x + offsetX - radius,
        y + offsetY
      ])
      .fill({ color: index % 2 === 0 ? light : base, alpha: 0.72 });
  }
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

function pairedPoints(
  polygon: readonly number[]
): Array<readonly [number, number]> {
  const points: Array<readonly [number, number]> = [];
  for (let index = 0; index < polygon.length; index += 2) {
    points.push([polygon[index]!, polygon[index + 1]!]);
  }
  return points;
}
