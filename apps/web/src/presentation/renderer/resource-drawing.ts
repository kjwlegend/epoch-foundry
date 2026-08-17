import { Graphics } from "pixi.js";
import { materialPaletteForResource } from "./material-palette";
import { drawResourceBed } from "./resource-bed-drawing";
import { drawCoalCluster } from "./resource-coal-drawing";
import { drawCopperFork } from "./resource-copper-drawing";
import { drawGoldCrown } from "./resource-gold-drawing";
import { drawIronOutcrop } from "./resource-iron-drawing";
import type { ResourceNodeWorldModel } from "./resource-node-world-model";
import { drawTimberStand } from "./resource-timber-drawing";
import { WORLD_COLORS } from "./world-palette";

export function drawResourceWorldObject(
  graphics: Graphics,
  model: ResourceNodeWorldModel
): void {
  const palette = materialPaletteForResource(model.resourceNodeId);
  drawResourceBed(graphics, model);
  drawObjectContactShadow(graphics, model);

  drawResourceWorldObjectBody(graphics, model, palette);
}

export function drawResourceWorldObjectBody(
  graphics: Graphics,
  model: ResourceNodeWorldModel,
  palette = materialPaletteForResource(model.resourceNodeId)
): void {
  if (model.visualKind === "timber-stand") {
    drawTimberStand(graphics, model, palette);
  } else if (model.visualKind === "iron-outcrop") {
    drawIronOutcrop(graphics, model, palette);
  } else if (model.visualKind === "copper-fork") {
    drawCopperFork(graphics, model, palette);
  } else if (model.visualKind === "coal-cluster") {
    drawCoalCluster(graphics, model, palette);
  } else {
    drawGoldCrown(graphics, model, palette);
  }
}

function drawObjectContactShadow(
  graphics: Graphics,
  model: ResourceNodeWorldModel
): void {
  graphics
    .ellipse(
      model.x + 3,
      model.y + 7,
      model.objectIdentity.contactShadowRadiusX,
      model.objectIdentity.contactShadowRadiusY
    )
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.48 });
}
