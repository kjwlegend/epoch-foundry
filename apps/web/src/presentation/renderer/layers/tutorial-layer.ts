import {
  type BuildingSnapshot,
  HUB_POSITION,
  type SimulationWorldSnapshot
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import {
  CELL_SIZE,
  type VisibleCells
} from "../../camera/world-camera";
import {
  projectTutorialResourceFocus,
  type TutorialResourceFocusPresentation
} from "../tutorial-resource-focus-model";
import { WORLD_COLORS } from "../world-palette";

export function drawTutorialLayer(
  graphics: Graphics,
  visible: VisibleCells,
  snapshot: SimulationWorldSnapshot,
  visibleBuildings: readonly BuildingSnapshot[],
  stepId: string,
  presentation: TutorialResourceFocusPresentation = {
    timeSeconds: snapshot.tick / 20,
    reducedMotion: systemPrefersReducedMotion()
  }
): void {
  graphics.clear();
  if (
    stepId.includes("resource") ||
    stepId.includes("extractor") ||
    stepId.includes("parallel-line")
  ) {
    drawResourceFocus(
      graphics,
      visible,
      snapshot,
      stepId,
      presentation
    );
  }
  if (
    stepId.includes("converter") ||
    stepId.includes("recipe") ||
    stepId.includes("processed") ||
    stepId.includes("capacity")
  ) {
    for (const building of visibleBuildings) {
      if (building.kind !== "tuner") continue;
      graphics
        .circle(
          building.position.x * CELL_SIZE,
          building.position.y * CELL_SIZE,
          31
        )
        .stroke({
          color: WORLD_COLORS.tuner,
          width: 1.5,
          alpha: 0.5
        });
    }
  }
  if (stepId.includes("hub") || stepId.includes("throughput")) {
    graphics
      .circle(
        HUB_POSITION.x * CELL_SIZE,
        HUB_POSITION.y * CELL_SIZE,
        34
      )
      .stroke({
        color: WORLD_COLORS.success,
        width: 1.5,
        alpha: 0.55
      });
  }
}

function drawResourceFocus(
  graphics: Graphics,
  visible: VisibleCells,
  snapshot: SimulationWorldSnapshot,
  stepId: string,
  presentation: TutorialResourceFocusPresentation
): void {
  const focus = projectTutorialResourceFocus(
    snapshot.resourceNodes,
    visible,
    stepId,
    presentation
  );
  if (!focus) return;

  for (const [horizontal, vertical] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    const cornerX = focus.x + horizontal * focus.extent;
    const cornerY = focus.y + vertical * focus.extent;
    graphics
      .moveTo(cornerX, cornerY - vertical * focus.bracketLength)
      .lineTo(cornerX, cornerY)
      .lineTo(cornerX - horizontal * focus.bracketLength, cornerY)
      .stroke({
        color: WORLD_COLORS.resource,
        width: focus.lineWidth,
        alpha: focus.alpha,
        cap: "round",
        join: "round"
      });
  }

  const markerY = focus.y - focus.extent - focus.markerOffset;
  graphics
    .moveTo(focus.x, markerY + 5)
    .lineTo(focus.x, focus.y - focus.extent - 2)
    .stroke({
      color: WORLD_COLORS.resource,
      width: 1.4,
      alpha: focus.alpha
    })
    .poly([
      focus.x,
      markerY - 4,
      focus.x + 4,
      markerY,
      focus.x,
      markerY + 4,
      focus.x - 4,
      markerY
    ])
    .fill({ color: WORLD_COLORS.resource, alpha: focus.alpha });
}

function systemPrefersReducedMotion(): boolean {
  return (
    typeof window !== "undefined" &&
    (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ??
      false)
  );
}
