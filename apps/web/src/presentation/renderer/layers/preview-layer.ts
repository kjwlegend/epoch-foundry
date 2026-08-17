import type {
  BuildingSnapshot,
  Direction,
  GridPosition
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { CELL_SIZE } from "../../camera/world-camera";
import {
  drawAllowedPlacementFeedback,
  drawDemolishAreaSelection,
  drawDemolishPreview,
  drawRejectedPlacementFeedback,
  drawReorientPreview
} from "../placement-preview-drawing";
import type { RenderFrame } from "../world-frame";
import {
  beltTopologyAt,
  projectBeltTopology,
  type BeltExternalInputEdge,
  type BeltRenderMode,
  type BeltTopologySegment
} from "../belt-topology";
import {
  drawConnectedBelt
} from "../connected-belt-drawing";

export function drawPreviewLayer(
  graphics: Graphics,
  frame: RenderFrame,
  beltRenderMode: BeltRenderMode = "continuous-v1",
  externalBeltInputs:
    readonly BeltExternalInputEdge[] = []
): void {
  graphics.clear();
  if (frame.demolishAreaPreview) {
    drawDemolishAreaSelection(
      graphics,
      frame.demolishAreaPreview
    );
    return;
  }
  if (!frame.hovered || !frame.preview) return;

  const { preview } = frame;
  const centerX = preview.spatial.anchor.x * CELL_SIZE;
  const centerY = preview.spatial.anchor.y * CELL_SIZE;

  if (preview.mode === "demolish") {
    drawDemolishPreview(
      graphics,
      preview.spatial,
      preview.allowed
    );
    return;
  }

  if (preview.mode === "reorient") {
    if (beltRenderMode === "continuous-v1") {
      drawPreviewBelt(
        graphics,
        frame,
        centerX,
        centerY,
        0.58,
        externalBeltInputs
      );
    }
    drawReorientPreview(
      graphics,
      preview.spatial,
      frame.selectedDirection
    );
    return;
  }

  if (
    preview.runtimeKind === "belt" &&
    beltRenderMode === "continuous-v1"
  ) {
    drawPreviewBelt(
      graphics,
      frame,
      centerX,
      centerY,
      preview.allowed ? 0.52 : 0.3,
      externalBeltInputs
    );
  }
  if (preview.allowed) {
    drawAllowedPlacementFeedback(
      graphics,
      preview.spatial,
      frame.selectedDirection
    );
    return;
  }

  drawRejectedPlacementFeedback(
    graphics,
    preview.spatial,
    frame.selectedDirection,
    preview.reason
  );
}

function drawPreviewBelt(
  graphics: Graphics,
  frame: RenderFrame,
  x: number,
  y: number,
  alpha: number,
  externalBeltInputs:
    readonly BeltExternalInputEdge[]
): boolean {
  if (frame.preview?.runtimeKind !== "belt") return false;
  const position = frame.preview.spatial.anchor;
  const segment = previewBeltTopologySegment(
    frame.snapshot.buildings,
    position,
    frame.selectedDirection,
    externalBeltInputs
  );
  if (!segment) return false;
  drawConnectedBelt(graphics, x, y, segment, alpha);
  return true;
}

export function previewBeltTopologySegment(
  buildings: readonly BuildingSnapshot[],
  position: GridPosition,
  direction: Direction,
  externalBeltInputs:
    readonly BeltExternalInputEdge[] = []
): BeltTopologySegment | null {
  const nearby = buildings.filter(
    (building) =>
      (
        building.position.x !== position.x ||
        building.position.y !== position.y
      ) &&
      Math.abs(building.position.x - position.x) +
        Math.abs(building.position.y - position.y) <=
      1
  );
  const topology = projectBeltTopology(
    [
      ...nearby,
      {
        kind: "belt",
        position,
        direction
      }
    ],
    externalBeltInputs
  );
  return beltTopologyAt(topology, position);
}
