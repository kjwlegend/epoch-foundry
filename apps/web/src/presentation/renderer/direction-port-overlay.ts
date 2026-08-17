import {
  type BuildingSnapshot,
  type Direction,
  type GridPosition
} from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import {
  buildingSpatialRenderModel,
  type BuildingRenderCatalog,
  type BuildingRenderDefinition
} from "./building-spatial-render-model";
import { CELL_SIZE } from "../camera/world-camera";

const PORT_VISUAL_SCALE = 3;
const OVERLAY_STROKE = 2 * PORT_VISUAL_SCALE;
const SHAFT_LENGTH = 14 * PORT_VISUAL_SCALE;
const HEAD_LENGTH = 5 * PORT_VISUAL_SCALE;
const HEAD_WIDTH = 4 * PORT_VISUAL_SCALE;
const INPUT_SOCKET_SIZE = 10 * PORT_VISUAL_SCALE;
const OUTPUT_TAIL_HALF_WIDTH = 2 * PORT_VISUAL_SCALE;
const PORT_GREEN_INPUT = 0x42e879;
const PORT_GREEN_OUTPUT = 0x86f45b;
const PORT_GREEN_GLYPH = 0xd8ffe0;
const PORT_DARK_HALO = 0x17351f;

export interface DirectionPortOverlayPresentation {
  readonly timeSeconds: number;
  readonly reducedMotion: boolean;
}

/**
 * Draw the public spatial port contract above identity bodies. Port targets
 * come from Content's resolved layout; this layer never infers offsets from
 * building IDs or writes simulation state.
 */
export function drawDirectionPortOverlay(
  graphics: Graphics,
  buildings: readonly BuildingSnapshot[],
  catalog: BuildingRenderCatalog,
  selectedPosition: GridPosition | null,
  presentation: DirectionPortOverlayPresentation = {
    timeSeconds: 0,
    reducedMotion: true
  }
): void {
  graphics.clear();
  graphics.alpha = portOverlayAlpha(presentation);

  for (const building of buildings) {
    // Conveyor topology already communicates flow through its published body
    // and moving cargo. Port badges are reserved for machines/buildings only.
    if (building.kind === "belt") continue;
    const spatial = buildingSpatialRenderModel(building, catalog);
    const selected = selectedPosition !== null &&
      spatial.footprint.some((cell) => samePosition(cell, selectedPosition));
    if (!selected) continue;
    for (const port of spatial.portTargets) {
      drawPort(
        graphics,
        spatial.anchor,
        spatial.direction,
        port.position,
        port.kind,
        port.side
      );
    }
  }
}

function drawPort(
  graphics: Graphics,
  anchor: GridPosition,
  buildingDirection: Direction,
  target: GridPosition,
  kind: "input" | "output",
  side: "front" | "back" | "left" | "right" | "all"
): void {
  const [normalX, normalY] = portNormal(
    anchor,
    target,
    buildingDirection,
    side
  );
  const orientationX = kind === "input" ? -normalX : normalX;
  const orientationY = kind === "input" ? -normalY : normalY;
  const perpendicularX = -orientationY;
  const perpendicularY = orientationX;
  const centerX = target.x * CELL_SIZE;
  const centerY = target.y * CELL_SIZE;
  const shaftStartX = centerX - orientationX * (SHAFT_LENGTH / 2);
  const shaftStartY = centerY - orientationY * (SHAFT_LENGTH / 2);
  const tipX = centerX + orientationX * (SHAFT_LENGTH / 2);
  const tipY = centerY + orientationY * (SHAFT_LENGTH / 2);
  if (kind === "input") {
    drawInputSocket(
      graphics,
      centerX,
      centerY,
      shaftStartX,
      shaftStartY,
      tipX,
      tipY,
      orientationX,
      orientationY,
      perpendicularX,
      perpendicularY
    );
  } else {
    drawOutputArrow(
      graphics,
      centerX,
      centerY,
      shaftStartX,
      shaftStartY,
      tipX,
      tipY,
      orientationX,
      orientationY,
      perpendicularX,
      perpendicularY
    );
  }
}

function drawInputSocket(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  shaftStartX: number,
  shaftStartY: number,
  tipX: number,
  tipY: number,
  orientationX: number,
  orientationY: number,
  perpendicularX: number,
  perpendicularY: number
): void {
  const socketHalf = INPUT_SOCKET_SIZE / 2;
  graphics
    .roundRect(
      centerX - socketHalf,
      centerY - socketHalf,
      INPUT_SOCKET_SIZE,
      INPUT_SOCKET_SIZE,
      7
    )
    .fill({ color: PORT_DARK_HALO, alpha: 0.88 })
    .stroke({
      color: PORT_DARK_HALO,
      width: OVERLAY_STROKE + 4,
      alpha: 0.72
    })
    .roundRect(
      centerX - socketHalf,
      centerY - socketHalf,
      INPUT_SOCKET_SIZE,
      INPUT_SOCKET_SIZE,
      7
    )
    .stroke({ color: PORT_GREEN_INPUT, width: OVERLAY_STROKE, alpha: 1 });

  drawArrowPath(
    graphics,
    shaftStartX,
    shaftStartY,
    tipX,
    tipY,
    orientationX,
    orientationY,
    perpendicularX,
    perpendicularY
  ).stroke({
    color: PORT_DARK_HALO,
    width: OVERLAY_STROKE + 4,
    alpha: 0.76
  });
  drawArrowPath(
    graphics,
    shaftStartX,
    shaftStartY,
    tipX,
    tipY,
    orientationX,
    orientationY,
    perpendicularX,
    perpendicularY
  ).stroke({ color: PORT_GREEN_INPUT, width: OVERLAY_STROKE, alpha: 1 });

  // A bright receiver gate makes the input read as "flow into this slot".
  const gateOffset = 5 * PORT_VISUAL_SCALE;
  const gateHalf = 3 * PORT_VISUAL_SCALE;
  graphics
    .moveTo(
      centerX + orientationX * gateOffset - perpendicularX * gateHalf,
      centerY + orientationY * gateOffset - perpendicularY * gateHalf
    )
    .lineTo(
      centerX + orientationX * gateOffset + perpendicularX * gateHalf,
      centerY + orientationY * gateOffset + perpendicularY * gateHalf
    )
    .stroke({
      color: PORT_GREEN_GLYPH,
      width: 1.6 * PORT_VISUAL_SCALE,
      alpha: 1
    });
}

function drawOutputArrow(
  graphics: Graphics,
  centerX: number,
  centerY: number,
  shaftStartX: number,
  shaftStartY: number,
  tipX: number,
  tipY: number,
  orientationX: number,
  orientationY: number,
  perpendicularX: number,
  perpendicularY: number
): void {
  const headBaseX = tipX - orientationX * HEAD_LENGTH;
  const headBaseY = tipY - orientationY * HEAD_LENGTH;
  const points = [
    shaftStartX + perpendicularX * OUTPUT_TAIL_HALF_WIDTH,
    shaftStartY + perpendicularY * OUTPUT_TAIL_HALF_WIDTH,
    headBaseX + perpendicularX * OUTPUT_TAIL_HALF_WIDTH,
    headBaseY + perpendicularY * OUTPUT_TAIL_HALF_WIDTH,
    headBaseX + perpendicularX * HEAD_WIDTH,
    headBaseY + perpendicularY * HEAD_WIDTH,
    tipX,
    tipY,
    headBaseX - perpendicularX * HEAD_WIDTH,
    headBaseY - perpendicularY * HEAD_WIDTH,
    headBaseX - perpendicularX * OUTPUT_TAIL_HALF_WIDTH,
    headBaseY - perpendicularY * OUTPUT_TAIL_HALF_WIDTH,
    shaftStartX - perpendicularX * OUTPUT_TAIL_HALF_WIDTH,
    shaftStartY - perpendicularY * OUTPUT_TAIL_HALF_WIDTH
  ];
  graphics
    .poly(points, true)
    .fill({ color: PORT_GREEN_OUTPUT, alpha: 1 })
    .stroke({
      color: PORT_DARK_HALO,
      width: 4,
      alpha: 0.9
    })
    .circle(centerX, centerY, 2.2 * PORT_VISUAL_SCALE)
    .fill({ color: PORT_DARK_HALO, alpha: 0.94 })
    .stroke({
      color: PORT_GREEN_GLYPH,
      width: 1.4 * PORT_VISUAL_SCALE,
      alpha: 1
    });
}

function drawArrowPath(
  graphics: Graphics,
  shaftStartX: number,
  shaftStartY: number,
  tipX: number,
  tipY: number,
  orientationX: number,
  orientationY: number,
  perpendicularX: number,
  perpendicularY: number
): Graphics {
  return graphics
    .moveTo(shaftStartX, shaftStartY)
    .lineTo(tipX, tipY)
    .moveTo(tipX, tipY)
    .lineTo(
      tipX - orientationX * HEAD_LENGTH + perpendicularX * HEAD_WIDTH,
      tipY - orientationY * HEAD_LENGTH + perpendicularY * HEAD_WIDTH
    )
    .moveTo(tipX, tipY)
    .lineTo(
      tipX - orientationX * HEAD_LENGTH - perpendicularX * HEAD_WIDTH,
      tipY - orientationY * HEAD_LENGTH - perpendicularY * HEAD_WIDTH
    );
}

function portOverlayAlpha(
  presentation: DirectionPortOverlayPresentation
): number {
  if (presentation.reducedMotion) return 0.94;
  const cycle =
    (Math.sin(presentation.timeSeconds * Math.PI * 1.6) + 1) / 2;
  return 0.48 + cycle * 0.5;
}

function portNormal(
  anchor: GridPosition,
  target: GridPosition,
  direction: Direction,
  side: BuildingRenderDefinition["ports"][number]["side"]
): readonly [number, number] {
  const dx = Math.sign(target.x - anchor.x);
  const dy = Math.sign(target.y - anchor.y);
  if (dx !== 0 || dy !== 0) return [dx, dy];
  switch (side) {
    case "front":
      return directionVector(direction);
    case "back":
      return directionVector(((direction + 2) % 4) as Direction);
    case "left":
      return directionVector(((direction + 3) % 4) as Direction);
    case "right":
      return directionVector(((direction + 1) % 4) as Direction);
    default:
      return directionVector(direction);
  }
}

function directionVector(direction: Direction): readonly [number, number] {
  switch (direction) {
    case 0:
      return [0, -1];
    case 1:
      return [1, 0];
    case 2:
      return [0, 1];
    default:
      return [-1, 0];
  }
}

function samePosition(first: GridPosition, second: GridPosition): boolean {
  return first.x === second.x && first.y === second.y;
}
