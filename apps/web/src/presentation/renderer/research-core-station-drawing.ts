import { Graphics } from "pixi.js";
import type { ResearchCoreActivityModel } from "./research-core-activity-model";
import { CONNECTED_BELT_FOUNDATION_WIDTH } from "./machine-foundation-model";
import { WORLD_COLORS } from "./world-palette";

export const RESEARCH_CORE_PORT_CORRIDOR_HALF_WIDTH =
  Math.ceil(CONNECTED_BELT_FOUNDATION_WIDTH / 2) + 1;
export const RESEARCH_CORE_ASSAY_CHASSIS_INNER_EDGE = 28;

export const RESEARCH_CORE_ASSAY_STATIONS = [
  { kind: "round-well", x: -48, y: -39 },
  { kind: "slotted-rack", x: 48, y: -39 },
  { kind: "fork-clamp", x: 48, y: 39 },
  { kind: "porous-cradle", x: -48, y: 39 },
  { kind: "faceted-stage", x: -4, y: 7 }
] as const;

export function drawAssayStations(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  activity: ResearchCoreActivityModel
): void {
  const outerStations = RESEARCH_CORE_ASSAY_STATIONS.slice(0, 4);
  drawSharedAssayChassis(graphics, centerX, centerY);
  for (let index = 0; index < outerStations.length; index += 1) {
    const station = outerStations[index]!;
    const innerX = Math.sign(station.x) * 32;
    const innerY = Math.sign(station.y) * RESEARCH_CORE_ASSAY_CHASSIS_INNER_EDGE;
    graphics
      .moveTo(centerX + station.x * 0.8, centerY + station.y * 0.8)
      .lineTo(centerX + innerX, centerY + innerY)
      .stroke({
        color: WORLD_COLORS.shadow,
        width: 9,
        alpha: 0.62,
        cap: "round"
      })
      .moveTo(centerX + station.x * 0.8, centerY + station.y * 0.8)
      .lineTo(centerX + innerX, centerY + innerY)
      .stroke({
        color: WORLD_COLORS.steelSide,
        width: 5,
        alpha: 0.98,
        cap: "round"
      })
      .moveTo(centerX + station.x * 0.8, centerY + station.y * 0.8)
      .lineTo(centerX + innerX, centerY + innerY)
      .stroke({
        color: WORLD_COLORS.brassLight,
        width: 2,
        alpha: 0.78,
        cap: "round"
      });
    drawStation(
      graphics,
      centerX + station.x,
      centerY + station.y,
      station.kind,
      activity.activeStationIndex === index,
      activity.intensity
    );
  }
  drawCentralSpecimenStage(
    graphics,
    centerX,
    centerY,
    activity.activeStationIndex === 4,
    activity.intensity
  );
}

function drawSharedAssayChassis(
  graphics: Graphics,
  centerX: number,
  centerY: number
): void {
  for (const [signX, signY] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    const startX = centerX + signX * 26;
    const startY = centerY + signY * RESEARCH_CORE_ASSAY_CHASSIS_INNER_EDGE;
    const cornerX = centerX + signX * 34;
    const cornerY = centerY + signY * 31;
    const endX = centerX + signX * 39;
    const endY = centerY + signY * 36;
    for (const [color, width, alpha] of [
      [WORLD_COLORS.shadow, 9, 0.62],
      [WORLD_COLORS.steelSide, 5, 0.98],
      [WORLD_COLORS.brassDark, 1.6, 0.84]
    ] as const) {
      graphics
        .moveTo(startX, startY)
        .lineTo(cornerX, cornerY)
        .lineTo(endX, endY)
        .stroke({ color, width, alpha, cap: "round", join: "round" });
    }
  }
}

function drawStation(
  graphics: Graphics,
  x: number,
  y: number,
  kind: (typeof RESEARCH_CORE_ASSAY_STATIONS)[number]["kind"],
  scanning: boolean,
  intensity: number
): void {
  const outline = WORLD_COLORS.steelLight;
  const outlineWidth = 1.5;
  const outlineAlpha = 0.74;
  if (kind === "round-well") {
    graphics
      .circle(x + 2, y + 3, 15)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.66 })
      .circle(x, y, 15)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.99 })
      .stroke({ color: outline, width: outlineWidth, alpha: outlineAlpha })
      .circle(x, y, 9)
      .fill({ color: WORLD_COLORS.steelSide, alpha: 0.98 })
      .stroke({ color: WORLD_COLORS.brassDark, width: 2.4, alpha: 0.92 })
      .circle(x, y, 5)
      .stroke({ color: WORLD_COLORS.brassLight, width: 2, alpha: 0.9 })
      .circle(x, y, 1.8)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.9 });
    drawStationActivity(graphics, x, y, scanning, intensity);
    return;
  }
  if (kind === "slotted-rack") {
    graphics
      .roundRect(x - 16, y - 7, 36, 20, 4)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.66 })
      .roundRect(x - 18, y - 10, 36, 20, 4)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.99 })
      .stroke({ color: outline, width: outlineWidth, alpha: outlineAlpha })
      .roundRect(x - 14, y - 6, 28, 12, 2)
      .fill({ color: WORLD_COLORS.steelSide, alpha: 0.98 });
    for (const offset of [-5, 0, 5]) {
      graphics
        .roundRect(x + offset - 1.4, y - 5, 2.8, 10, 1)
        .fill({ color: WORLD_COLORS.brassLight, alpha: 0.88 });
    }
    drawStationActivity(graphics, x, y, scanning, intensity);
    return;
  }
  if (kind === "fork-clamp") {
    graphics
      .roundRect(x - 10, y - 10, 24, 26, 6)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.66 })
      .roundRect(x - 12, y - 13, 24, 26, 6)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.99 })
      .stroke({ color: outline, width: outlineWidth, alpha: outlineAlpha })
      .moveTo(x - 7, y - 8)
      .lineTo(x - 7, y + 4)
      .lineTo(x - 2, y + 9)
      .moveTo(x + 7, y - 8)
      .lineTo(x + 7, y + 4)
      .lineTo(x + 2, y + 9)
      .stroke({
        color: WORLD_COLORS.brassLight,
        width: 2.8,
        alpha: 0.9,
        cap: "round"
      });
    drawStationActivity(graphics, x, y, scanning, intensity);
    return;
  }
  if (kind === "porous-cradle") {
    graphics
      .regularPoly(x + 2, y + 3, 17, 6, Math.PI / 6)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.66 })
      .regularPoly(x, y, 17, 6, Math.PI / 6)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.99 })
      .stroke({ color: outline, width: outlineWidth, alpha: outlineAlpha })
      .regularPoly(x, y, 12, 6, Math.PI / 6)
      .fill({ color: WORLD_COLORS.steelSide, alpha: 0.98 });
    for (const [dx, dy, radius] of [
      [-4, -2, 2.4],
      [3, -3, 2],
      [0, 3, 2.8]
    ] as const) {
      graphics.circle(x + dx, y + dy, radius).stroke({
        color: WORLD_COLORS.brassLight,
        width: 1.4,
        alpha: 0.88
      });
    }
    drawStationActivity(graphics, x, y, scanning, intensity);
  }
}

function drawStationActivity(
  graphics: Graphics,
  x: number,
  y: number,
  scanning: boolean,
  intensity: number
): void {
  graphics
    .circle(x + 10, y - 8, 2.8)
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.82 })
    .circle(x + 10, y - 8, 1.6)
    .fill({
      color: scanning ? WORLD_COLORS.track : WORLD_COLORS.steel,
      alpha: scanning ? 0.9 * intensity : 0.28
    });
}

function drawCentralSpecimenStage(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  scanning: boolean,
  intensity: number
): void {
  graphics
    .regularPoly(centerX - 4, centerY + 8, 13, 6, Math.PI / 6)
    .fill({ color: WORLD_COLORS.steelSide, alpha: 0.98 })
    .stroke({
      color: WORLD_COLORS.brassLight,
      width: 2,
      alpha: 0.92
    })
    .regularPoly(centerX - 4, centerY + 7, 6, 4, Math.PI / 4)
    .fill({ color: WORLD_COLORS.groundDust, alpha: 0.94 })
    .stroke({
      color: scanning ? WORLD_COLORS.track : WORLD_COLORS.highlight,
      width: scanning ? 2 : 1,
      alpha: scanning ? intensity : 0.58
    });
}
