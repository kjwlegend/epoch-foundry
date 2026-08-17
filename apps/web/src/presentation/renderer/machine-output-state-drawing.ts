import {
  type BuildingOperatingState,
  type Direction
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import {
  directionalPoint,
  directionVector
} from "./machine-geometry-drawing";
import { WORLD_COLORS } from "./world-palette";

type OutputFaultState =
  | "disconnected-output"
  | "blocked-output";

export function isOutputFaultState(
  state: BuildingOperatingState
): state is OutputFaultState {
  return (
    state === "disconnected-output" ||
    state === "blocked-output"
  );
}

export function candidateOutputReceiverCenter(
  x: number,
  y: number,
  direction: Direction
): { readonly x: number; readonly y: number } {
  const [dx, dy] = directionVector(direction);
  return {
    x: x + dx * CELL_SIZE,
    y: y + dy * CELL_SIZE
  };
}

export function drawCandidateOutputFault(
  graphics: Graphics,
  x: number,
  y: number,
  direction: Direction,
  state: OutputFaultState,
  options: {
    readonly selected?: boolean;
  } = {}
): void {
  const [dx, dy] = directionVector(direction);
  const seam = directionalPoint(x, y, dx, dy, CELL_SIZE / 2, 0);

  if (state === "disconnected-output") {
    drawDisconnectedSocket(graphics, seam.x, seam.y, dx, dy);
    drawMissingReceiverCorners(graphics, x, y, dx, dy);
    return;
  }

  drawBlockedBarrier(graphics, seam.x, seam.y, dx, dy);
  if (shouldDrawBlockedReceiverGate(options.selected ?? false)) {
    drawBlockedReceiverGate(graphics, x, y, direction);
  }
}

export function shouldDrawBlockedReceiverGate(
  selected: boolean
): boolean {
  return !selected;
}

function drawDisconnectedSocket(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number
): void {
  for (const side of [-1, 1]) {
    const inner = directionalPoint(x, y, dx, dy, side * 2.6, 0);
    const outer = directionalPoint(x, y, dx, dy, side * 8.5, 0);
    const upper = directionalPoint(
      outer.x,
      outer.y,
      dx,
      dy,
      0,
      -4.8
    );
    const lower = directionalPoint(
      outer.x,
      outer.y,
      dx,
      dy,
      0,
      4.8
    );
    graphics
      .moveTo(inner.x, inner.y)
      .lineTo(outer.x, outer.y)
      .moveTo(upper.x, upper.y)
      .lineTo(lower.x, lower.y)
      .stroke({
        color: WORLD_COLORS.resource,
        width: 2.4,
        alpha: 1
      });
  }
}

function drawMissingReceiverCorners(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number
): void {
  const targetX = x + dx * CELL_SIZE;
  const targetY = y + dy * CELL_SIZE;
  const radius = 19;
  const length = 11;

  for (const horizontal of [-1, 1]) {
    for (const vertical of [-1, 1]) {
      const cornerX = targetX + horizontal * radius;
      const cornerY = targetY + vertical * radius;
      graphics
        .moveTo(cornerX - horizontal * length, cornerY)
        .lineTo(cornerX, cornerY)
        .lineTo(cornerX, cornerY - vertical * length)
        .stroke({
          color: WORLD_COLORS.resource,
          width: 2.4,
          alpha: 0.78
        });
    }
  }
}

function drawBlockedReceiverGate(
  graphics: Graphics,
  x: number,
  y: number,
  direction: Direction
): void {
  const target = candidateOutputReceiverCenter(x, y, direction);
  const [dx, dy] = directionVector(direction);
  const perpendicularX = -dy;
  const perpendicularY = dx;
  const radius = 23;
  const armLength = 12;
  const farX = target.x + dx * radius;
  const farY = target.y + dy * radius;
  const firstX = farX + perpendicularX * radius;
  const firstY = farY + perpendicularY * radius;
  const secondX = farX - perpendicularX * radius;
  const secondY = farY - perpendicularY * radius;

  graphics
    .moveTo(
      firstX - dx * armLength,
      firstY - dy * armLength
    )
    .lineTo(firstX, firstY)
    .lineTo(secondX, secondY)
    .lineTo(
      secondX - dx * armLength,
      secondY - dy * armLength
    )
    .stroke({
      color: WORLD_COLORS.resource,
      width: 2.6,
      alpha: 0.96
    });
}

function drawBlockedBarrier(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number
): void {
  const perpendicularX = -dy;
  const perpendicularY = dx;

  graphics
    .circle(x, y, 9)
    .fill({ color: WORLD_COLORS.field, alpha: 0.94 })
    .stroke({
      color: WORLD_COLORS.resource,
      width: 1.7,
      alpha: 0.9
    });

  for (const offset of [-2.7, 2.7]) {
    graphics
      .moveTo(
        x + dx * offset - perpendicularX * 5.5,
        y + dy * offset - perpendicularY * 5.5
      )
      .lineTo(
        x + dx * offset + perpendicularX * 5.5,
        y + dy * offset + perpendicularY * 5.5
      )
      .stroke({
        color: WORLD_COLORS.resource,
        width: 2.4,
        alpha: 1
      });
  }
}
