import {
  HUB_POSITION,
  type SimulationWorldSnapshot
} from "@fluxloom/sim";
import { Graphics, Text } from "pixi.js";
import { CELL_SIZE } from "../../camera/world-camera";
import { WORLD_COLORS } from "../world-palette";
import {
  projectResearchCoreActivity,
} from "../research-core-activity-model";
import { drawResearchCoreAnalyzer } from "../research-core-drawing";
import {
  projectResearchCoreVisiblePorts
} from "../research-core-visible-port-model";

export function drawResonatorLayer(
  graphics: Graphics,
  count: Text,
  snapshot: SimulationWorldSnapshot,
  reducedMotion: boolean,
  proceduralBase = true
): void {
  graphics.clear();
  const centerX = HUB_POSITION.x * CELL_SIZE;
  const centerY = HUB_POSITION.y * CELL_SIZE;
  const researchActivity = projectResearchCoreActivity(
    snapshot.delivered,
    snapshot.tick,
    reducedMotion
  );

  if (proceduralBase) {
    graphics
      .roundRect(centerX - 23, centerY - 19, 55, 55, 10)
      .fill({ color: WORLD_COLORS.shadow, alpha: 0.5 })
      .roundRect(centerX - 27, centerY - 27, 54, 54, 9)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.99 })
      .stroke({
        color: WORLD_COLORS.steelLight,
        width: 1.5,
        alpha: 0.78
      })
      .roundRect(centerX - 21, centerY - 21, 42, 42, 7)
      .fill({ color: WORLD_COLORS.steelSide, alpha: 0.96 })
      .stroke({
        color: WORLD_COLORS.brassDark,
        width: 1.5,
        alpha: 0.78
      })
      .circle(centerX, centerY, 18)
      .fill({ color: WORLD_COLORS.steelDark, alpha: 0.98 })
      .stroke({
        color: WORLD_COLORS.steelLight,
        width: 1.2,
        alpha: 0.58
      });
  }

  drawResearchCoreAnalyzer(
    graphics,
    centerX,
    centerY,
    researchActivity
  );

  for (const port of projectResearchCoreVisiblePorts(
    centerX,
    centerY,
    proceduralBase
  )) {
    graphics
      .moveTo(port.startX, port.startY)
      .lineTo(port.endX, port.endY)
      .stroke({
        color: WORLD_COLORS.brassLight,
        width: 3.5,
        alpha: 0.76
      });
  }

  // Keep the world silhouette self-explanatory. Aggregate delivery already
  // has authoritative HUD/inspector surfaces; a floating number made the
  // analyzer read like a progress dial and contaminated no-label reviews.
  count.visible = false;
  count.text = "";
}
