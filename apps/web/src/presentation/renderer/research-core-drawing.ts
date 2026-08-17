import { Graphics } from "pixi.js";
import { WORLD_COLORS } from "./world-palette";
import type { ResearchCoreActivityModel } from "./research-core-activity-model";
import { drawAssayStations } from "./research-core-station-drawing";

export {
  RESEARCH_CORE_ASSAY_CHASSIS_INNER_EDGE,
  RESEARCH_CORE_ASSAY_STATIONS,
  RESEARCH_CORE_PORT_CORRIDOR_HALF_WIDTH
} from "./research-core-station-drawing";

export const RESEARCH_CORE_RECEIVER_RADIUS = 22;
export const RESEARCH_CORE_RECEIVER_THROAT_LENGTH = 16;

/**
 * Draws a material-analysis instrument, not a progress result. The four outer
 * stations are fixed neutral receptacles between the cardinal delivery ports;
 * the center stage holds one generic specimen only after the observable total
 * delivery threshold is reached. No station claims a particular material.
 */
export function drawResearchCoreAnalyzer(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  activity: ResearchCoreActivityModel
): void {
  drawReceivingMechanism(graphics, centerX, centerY);
  if (activity.assayActive) {
    drawAssayStations(graphics, centerX, centerY, activity);
    drawMechanicalAnalysisArm(graphics, centerX, centerY, activity);
    drawScannerLens(graphics, centerX, centerY, activity);
  }
}

/**
 * Permanent, mechanically complete receiving hardware. It deliberately uses
 * no flow/status colour and never moves, so a dormant core reads as an
 * installed delivery machine without claiming that analysis is running.
 */
function drawReceivingMechanism(
  graphics: Graphics,
  centerX: number,
  centerY: number
): void {
  graphics
    .circle(
      centerX + 2,
      centerY + 3,
      RESEARCH_CORE_RECEIVER_RADIUS + 1
    )
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.7 })
    .circle(centerX, centerY, RESEARCH_CORE_RECEIVER_RADIUS)
    .fill({ color: WORLD_COLORS.steelDark, alpha: 0.99 })
    .stroke({
      color: WORLD_COLORS.brassDark,
      width: 2.8,
      alpha: 0.96
    })
    .circle(centerX, centerY - 1, 15)
    .fill({ color: WORLD_COLORS.steelSide, alpha: 0.99 })
    .stroke({
      color: WORLD_COLORS.steelLight,
      width: 1.4,
      alpha: 0.72
    });

  for (let index = 0; index < 4; index += 1) {
    const angle = (index * Math.PI) / 2;
    const dx = Math.cos(angle);
    const dy = Math.sin(angle);
    const tangentX = -dy;
    const tangentY = dx;
    const innerDistance = 9;
    const outerDistance =
      innerDistance + RESEARCH_CORE_RECEIVER_THROAT_LENGTH;
    const innerX = centerX + dx * innerDistance;
    const innerY = centerY - 1 + dy * innerDistance;
    const outerX = centerX + dx * outerDistance;
    const outerY = centerY - 1 + dy * outerDistance;
    graphics
      .poly([
        innerX - tangentX * 3,
        innerY - tangentY * 3,
        outerX - tangentX * 4,
        outerY - tangentY * 4,
        outerX + tangentX * 4,
        outerY + tangentY * 4,
        innerX + tangentX * 3,
        innerY + tangentY * 3
      ])
      .fill({ color: WORLD_COLORS.brassDark, alpha: 0.96 })
      .stroke({
        color: WORLD_COLORS.brassLight,
        width: 1,
        alpha: 0.7
      });
    for (const side of [-1, 1]) {
      const railStartX = centerX + dx * 16 + tangentX * side * 7;
      const railStartY = centerY - 1 + dy * 16 + tangentY * side * 7;
      const railEndX = centerX + dx * 29 + tangentX * side * 9;
      const railEndY = centerY - 1 + dy * 29 + tangentY * side * 9;
      graphics
        .moveTo(railStartX + 1.5, railStartY + 2)
        .lineTo(railEndX + 1.5, railEndY + 2)
        .stroke({
          color: WORLD_COLORS.shadow,
          width: 4.5,
          alpha: 0.58,
          cap: "round"
        })
        .moveTo(railStartX, railStartY)
        .lineTo(railEndX, railEndY)
        .stroke({
          color: WORLD_COLORS.steelLight,
          width: 2,
          alpha: 0.72,
          cap: "round"
        });
    }
  }

  graphics
    .circle(centerX, centerY - 1, 7)
    .fill({ color: WORLD_COLORS.steelDark, alpha: 1 })
    .stroke({
      color: WORLD_COLORS.brassLight,
      width: 2,
      alpha: 0.92
    })
    .circle(centerX, centerY - 1, 2.2)
    .fill({ color: WORLD_COLORS.steelLight, alpha: 0.9 });
}

function drawMechanicalAnalysisArm(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  activity: ResearchCoreActivityModel
): void {
  const pivotX = centerX - 43;
  const pivotY = centerY - 31;
  const elbowX = centerX - 26;
  const elbowY = centerY - 17;
  const reach = 18;
  const headX = centerX - 10 + Math.cos(activity.armSweepRadians) * 2;
  const headY = centerY - 5 + Math.sin(activity.armSweepRadians) * reach;

  graphics
    .moveTo(pivotX + 2, pivotY + 3)
    .lineTo(elbowX + 2, elbowY + 3)
    .lineTo(headX + 2, headY + 3)
    .stroke({
      color: WORLD_COLORS.shadow,
      width: 10,
      alpha: 0.65,
      cap: "round",
      join: "round"
    })
    .moveTo(pivotX, pivotY)
    .lineTo(elbowX, elbowY)
    .lineTo(headX, headY)
    .stroke({
      color: WORLD_COLORS.brassLight,
      width: 6,
      alpha: 0.94,
      cap: "round",
      join: "round"
    });
  for (const [x, y] of [
    [pivotX, pivotY],
    [elbowX, elbowY]
  ] as const) {
    graphics
      .circle(x, y, 6.5)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 1 })
      .stroke({
        color: WORLD_COLORS.brassLight,
        width: 2.4,
        alpha: 0.95
      });
  }
  graphics
    .roundRect(headX - 6, headY - 4, 12, 8, 2)
    .fill({ color: WORLD_COLORS.steelDark, alpha: 1 })
    .stroke({
      color: WORLD_COLORS.track,
      width: 1.5,
      alpha: 0.85 * activity.intensity
    });
}

function drawScannerLens(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  activity: ResearchCoreActivityModel
): void {
  const lensX = centerX + 9;
  const lensY = centerY - 9;
  const lensAlpha = 0.72 + activity.intensity * 0.22;
  graphics
    .circle(lensX + 2, lensY + 3, 18)
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.7 })
    .circle(lensX, lensY, 18)
    .fill({ color: WORLD_COLORS.steelDark, alpha: 0.98 })
    .stroke({
      color: WORLD_COLORS.brassLight,
      width: 3,
      alpha: 0.92
    })
    .circle(lensX, lensY, 12)
    .fill({ color: WORLD_COLORS.field, alpha: 0.96 })
    .stroke({
      color: WORLD_COLORS.track,
      width: 2.8,
      alpha: lensAlpha
    })
    .circle(lensX, lensY, 4)
    .fill({
      color: WORLD_COLORS.highlight,
      alpha: lensAlpha
    });

  const scanAngle = activity.scanPhaseRadians - Math.PI / 2;
  graphics
    .moveTo(lensX, lensY)
    .lineTo(
      lensX + Math.cos(scanAngle) * 11,
      lensY + Math.sin(scanAngle) * 11
    )
    .stroke({
      color: WORLD_COLORS.track,
      width: 1.8,
      alpha: 0.9 * activity.intensity,
      cap: "round"
    });

  graphics
    .moveTo(lensX - 4, lensY + 11)
    .lineTo(centerX - 8, centerY + 3)
    .lineTo(centerX + 2, centerY + 9)
    .closePath()
    .fill({ color: WORLD_COLORS.track, alpha: 0.15 * activity.intensity });
}
