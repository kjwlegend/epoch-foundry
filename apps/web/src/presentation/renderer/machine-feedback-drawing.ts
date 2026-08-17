import type {
  BuildingOperatingState,
  Direction
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { directionVector } from "./machine-geometry-drawing";
import {
  drawCandidateOutputFault,
  isOutputFaultState
} from "./machine-output-state-drawing";
import { isMachineWorkingState } from "./machine-operating-state";
import { WORLD_COLORS } from "./world-palette";

export function drawMachineFeedback(
  graphics: Graphics,
  x: number,
  y: number,
  direction: Direction,
  options: {
    readonly hasInput: boolean;
    readonly hasOutput: boolean;
    readonly selected: boolean;
    readonly drawSelectionFrame?: boolean;
    readonly state: BuildingOperatingState | null;
    readonly progressPermille: number;
    readonly preserveOutputSeam?: boolean;
  }
): void {
  if (options.selected && options.drawSelectionFrame !== false) {
    graphics
      .roundRect(x - 27, y - 27, 54, 54, 11)
      .stroke({
        color: WORLD_COLORS.highlight,
        width: 1.5,
        alpha: 0.92
      });
  }

  if (
    options.selected ||
    options.state === "invalid-input" ||
    options.state === "disconnected-output" ||
    options.state === "blocked-output"
  ) {
    drawPorts(
      graphics,
      x,
      y,
      direction,
      options.hasInput,
      options.hasOutput,
      options.preserveOutputSeam ?? false
    );
  }

  if (options.state) {
    if (
      options.preserveOutputSeam &&
      isOutputFaultState(options.state)
    ) {
      drawCandidateOutputFault(
        graphics,
        x,
        y,
        direction,
        options.state,
        {
          selected: options.selected
        }
      );
    } else {
      const glyphPosition = options.preserveOutputSeam
        ? outputClearGlyphPosition(x, y, direction)
        : { x: x + 18, y: y - 18 };
      drawStateGlyph(
        graphics,
        glyphPosition.x,
        glyphPosition.y,
        options.state
      );
    }
  }
  if (
    options.state &&
    isMachineWorkingState(options.state)
  ) {
    drawProgress(
      graphics,
      x,
      y,
      options.progressPermille
    );
  }
}

function outputClearGlyphPosition(
  x: number,
  y: number,
  direction: Direction
): { readonly x: number; readonly y: number } {
  const [dx, dy] = directionVector(direction);
  const perpendicularX = -dy;
  const perpendicularY = dx;
  return {
    x: x - dx * 17 + perpendicularX * 17,
    y: y - dy * 17 + perpendicularY * 17
  };
}

function drawPorts(
  graphics: Graphics,
  x: number,
  y: number,
  direction: Direction,
  hasInput: boolean,
  hasOutput: boolean,
  preserveOutputSeam: boolean
): void {
  const [dx, dy] = directionVector(direction);
  const px = -dy;
  const py = dx;

  if (hasInput) {
    const inputX = x - dx * 25;
    const inputY = y - dy * 25;
    graphics
      .moveTo(inputX - px * 5 - dx * 2, inputY - py * 5 - dy * 2)
      .lineTo(inputX + dx * 4, inputY + dy * 4)
      .lineTo(inputX + px * 5 - dx * 2, inputY + py * 5 - dy * 2)
      .stroke({
        color: WORLD_COLORS.success,
        width: 3,
        alpha: 0.96
      });
  }

  if (hasOutput && !preserveOutputSeam) {
    const outputX = x + dx * 25;
    const outputY = y + dy * 25;
    graphics
      .moveTo(outputX + dx * 5, outputY + dy * 5)
      .lineTo(
        outputX - dx * 3 + px * 5,
        outputY - dy * 3 + py * 5
      )
      .lineTo(
        outputX - dx * 3 - px * 5,
        outputY - dy * 3 - py * 5
      )
      .closePath()
      .fill({
        color: WORLD_COLORS.resource,
        alpha: 0.96
      });
  }
}

function drawStateGlyph(
  graphics: Graphics,
  x: number,
  y: number,
  state: BuildingOperatingState
): void {
  const radius = 7;
  const detail = 4;
  const alpha = 0.95;
  const alert =
    state === "blocked-output" ||
    state === "disconnected-output" ||
    state === "invalid-input";
  const color = alert
    ? WORLD_COLORS.resource
    : isMachineWorkingState(state)
      ? WORLD_COLORS.success
      : WORLD_COLORS.track;

  graphics
    .circle(x, y, radius)
    .fill({ color: WORLD_COLORS.field, alpha: 0.9 })
    .stroke({
      color,
      width: 1.5,
      alpha
    });

  if (state === "blocked-output") {
    graphics
      .moveTo(x - 2, y - detail)
      .lineTo(x - 2, y + detail)
      .moveTo(x + 2, y - detail)
      .lineTo(x + 2, y + detail)
      .stroke({
        color,
        width: 2,
        alpha: 1
      });
    return;
  }
  if (state === "invalid-input") {
    graphics
      .moveTo(x - 3, y - 3)
      .lineTo(x + 3, y + 3)
      .moveTo(x + 3, y - 3)
      .lineTo(x - 3, y + 3)
      .stroke({ color, width: 2, alpha: 1 });
    return;
  }
  if (state === "disconnected-output") {
    graphics
      .moveTo(x - 4, y)
      .lineTo(x - 1.5, y)
      .moveTo(x + 1.5, y)
      .lineTo(x + 4, y)
      .stroke({ color, width: 2, alpha: 1 });
    return;
  }
  if (state === "waiting-input") {
    graphics
      .circle(x, y, 3)
      .stroke({ color, width: 1.5, alpha: 1 });
    return;
  }
  if (state === "ready-to-output") {
    graphics
      .moveTo(x, y - 4.8)
      .lineTo(x + 4.8, y)
      .lineTo(x, y + 4.8)
      .lineTo(x - 4.8, y)
      .closePath()
      .stroke({ color, width: 1.8, alpha: 1 })
      .circle(x, y, 1.4)
      .fill({ color, alpha: 1 });
    return;
  }
  graphics
    .circle(x, y, 2.4)
    .fill({ color, alpha: 1 });
}

function drawProgress(
  graphics: Graphics,
  x: number,
  y: number,
  progressPermille: number
): void {
  const end =
    -Math.PI / 2 +
    (Math.PI * 2 * Math.min(progressPermille, 1_000)) / 1_000;
  graphics
    .moveTo(x, y - 25.5)
    .arc(x, y, 25.5, -Math.PI / 2, end)
    .stroke({
      color: WORLD_COLORS.success,
      width: 3,
      alpha: 0.96
    });
}
