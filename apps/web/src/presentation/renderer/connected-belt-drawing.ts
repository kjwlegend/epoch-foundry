import {
  type BuildingOperatingState
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import {
  beltPathTangent,
  createBeltPathGeometry,
  type BeltPathBranch
} from "./belt-path-geometry";
import type { BeltTopologySegment } from "./belt-topology";
import { drawConveyorFlowArrows } from "./conveyor-flow-arrow-drawing";
import { WORLD_COLORS } from "./world-palette";

const PREVIEW_TRACK_MAX_WIDTH = 38;

/** Placement preview for the same clean Fireseed language as the SVG body. */
export function drawConnectedBelt(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  segment: BeltTopologySegment,
  alpha: number
): void {
  const geometry = createBeltPathGeometry(segment);
  for (const branch of geometry.branches) {
    drawPreviewBranch(graphics, centerX, centerY, branch, alpha);
  }
  drawConveyorFlowArrows(
    graphics,
    centerX,
    centerY,
    segment,
    {
      presentationTimeSeconds: 0,
      simulationPaused: true,
      reducedMotion: true,
      alphaScale: alpha
    }
  );
}

export function drawConnectedBeltFeedback(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  segment: BeltTopologySegment,
  options: {
    readonly selected: boolean;
    readonly state: BuildingOperatingState | null;
  }
): void {
  if (options.selected) {
    graphics.roundRect(centerX - 27, centerY - 27, 54, 54, 8).stroke({
      color: WORLD_COLORS.highlight,
      width: 1.5,
      alpha: 0.92
    });
  }
  if (
    options.state !== "blocked-output" &&
    options.state !== "disconnected-output" &&
    options.state !== "invalid-input"
  ) {
    return;
  }

  const geometry = createBeltPathGeometry(segment);
  const output =
    geometry.branches.find(
      (branch) => branch.role === "merge-output" || branch.role === "main"
    ) ?? geometry.branches[0];
  if (!output) return;
  const point = output.end;
  const tangent = beltPathTangent(output, 1);
  const normal = { x: -tangent.y, y: tangent.x };
  const outputX = centerX + point.x;
  const outputY = centerY + point.y;

  if (options.state === "blocked-output") {
    const size = 6;
    graphics
      .poly([
        outputX, outputY - size,
        outputX + size, outputY,
        outputX, outputY + size,
        outputX - size, outputY
      ])
      .fill({ color: WORLD_COLORS.field, alpha: 0.94 })
      .stroke({
        color: WORLD_COLORS.resource,
        width: 2,
        alpha: 0.98,
        join: "miter"
      })
      .moveTo(outputX, outputY - 3)
      .lineTo(outputX, outputY + 2)
      .moveTo(outputX, outputY + 4)
      .lineTo(outputX + 0.1, outputY + 4)
      .stroke({
        color: WORLD_COLORS.highlight,
        width: 1.8,
        alpha: 0.98,
        cap: "butt"
      });
    return;
  }

  if (options.state === "disconnected-output") {
    graphics
      .moveTo(outputX - normal.x * 6, outputY - normal.y * 6)
      .lineTo(outputX + normal.x * 6, outputY + normal.y * 6)
      .stroke({
        color: WORLD_COLORS.resource,
        width: 3,
        alpha: 0.98,
        cap: "butt"
      });
    return;
  }

  graphics
    .moveTo(centerX - 5, centerY - 5)
    .lineTo(centerX + 5, centerY + 5)
    .moveTo(centerX + 5, centerY - 5)
    .lineTo(centerX - 5, centerY + 5)
    .stroke({
      color: WORLD_COLORS.resource,
      width: 2.8,
      alpha: 0.98,
      cap: "butt"
    });
}

function drawPreviewBranch(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  branch: BeltPathBranch,
  alpha: number
): void {
  strokeBranch(
    graphics,
    centerX,
    centerY + 2,
    branch,
    0x3e2b20,
    PREVIEW_TRACK_MAX_WIDTH,
    0.18 * alpha
  );
  strokeBranch(
    graphics,
    centerX,
    centerY,
    branch,
    0x8f623d,
    36,
    0.5 * alpha
  );
  strokeBranch(
    graphics,
    centerX,
    centerY,
    branch,
    0xc29158,
    30,
    0.5 * alpha
  );
  strokeBranch(
    graphics,
    centerX,
    centerY,
    branch,
    0x29302f,
    24,
    0.84 * alpha
  );
  strokeBranch(
    graphics,
    centerX,
    centerY,
    branch,
    0x48504d,
    18,
    0.72 * alpha
  );
}

function strokeBranch(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  branch: BeltPathBranch,
  color: number,
  width: number,
  alpha: number
): void {
  graphics.moveTo(centerX + branch.start.x, centerY + branch.start.y);
  if (branch.control) {
    graphics.quadraticCurveTo(
      centerX + branch.control.x,
      centerY + branch.control.y,
      centerX + branch.end.x,
      centerY + branch.end.y
    );
  } else {
    graphics.lineTo(centerX + branch.end.x, centerY + branch.end.y);
  }
  graphics.stroke({
    color,
    width,
    alpha,
    cap: "square",
    join: "miter"
  });
}
