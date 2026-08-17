import type { GridPosition } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";
import type {
  FocusedRoute,
  FocusedRouteConnection
} from "./route-focus-query";
import { isMachineWorkingState } from "./machine-operating-state";
import { WORLD_COLORS } from "./world-palette";

export function drawRouteFocus(
  graphics: Graphics,
  route: FocusedRoute | null,
  selectedPosition: GridPosition | null,
  options: {
    readonly hubRadius?: number;
    readonly selectedRadius?: number;
    readonly omitSelectedBlockedEdgeMarker?: boolean;
  } = {}
): void {
  graphics.clear();
  if (!route || !selectedPosition) return;
  const primaryBlocked = nearestBlockedConnection(
    route.connections,
    selectedPosition
  );

  for (
    let index = 0;
    index < route.connections.length;
    index += 1
  ) {
    const connection = route.connections[index];
    if (connection) {
      const isPrimaryBlocked = connection === primaryBlocked;
      drawConnection(
        graphics,
        connection,
        index % 2 === 0,
        isPrimaryBlocked,
        primaryBlocked !== null &&
          connection.sourceState === "blocked-output" &&
          !isPrimaryBlocked
      );
      if (
        isPrimaryBlocked &&
        !(
          options.omitSelectedBlockedEdgeMarker &&
          samePosition(connection.from, selectedPosition)
        )
      ) {
        drawBlockedEdge(graphics, connection);
      }
    }
  }
  drawCornerBrackets(
    graphics,
    selectedPosition.x * CELL_SIZE,
    selectedPosition.y * CELL_SIZE,
    options.selectedRadius ?? 28
  );
  if (route.includesHub) {
    graphics
      .circle(0, 0, options.hubRadius ?? 32)
      .stroke({
        color: WORLD_COLORS.route,
        width: 2,
        alpha: 0.5
      });
  }
}

function drawConnection(
  graphics: Graphics,
  connection: FocusedRouteConnection,
  drawStitch: boolean,
  primaryBlocked: boolean,
  subordinateBlocked: boolean
): void {
  const fromX = connection.from.x * CELL_SIZE;
  const fromY = connection.from.y * CELL_SIZE;
  const toX = connection.to.x * CELL_SIZE;
  const toY = connection.to.y * CELL_SIZE;
  const dx = Math.sign(toX - fromX);
  const dy = Math.sign(toY - fromY);
  const perpendicularX = -dy;
  const perpendicularY = dx;
  const color = primaryBlocked
    ? WORLD_COLORS.resource
    : subordinateBlocked
      ? WORLD_COLORS.route
      : connectionColor(connection);
  const emphasis = subordinateBlocked ? 0.34 : 0.68;
  const endFactor = connection.targetPresent ? 1 : 0.68;
  const endX = fromX + (toX - fromX) * endFactor;
  const endY = fromY + (toY - fromY) * endFactor;
  const laneOffset = 15;
  const laneFromX = fromX + perpendicularX * laneOffset;
  const laneFromY = fromY + perpendicularY * laneOffset;
  const laneEndX = endX + perpendicularX * laneOffset;
  const laneEndY = endY + perpendicularY * laneOffset;

  graphics
    .moveTo(laneFromX, laneFromY)
    .lineTo(laneEndX, laneEndY)
    .stroke({ color, width: 8, alpha: 0.1 })
    .moveTo(laneFromX, laneFromY)
    .lineTo(laneEndX, laneEndY)
    .stroke({ color, width: 2, alpha: emphasis });

  if (drawStitch) {
    const stitchX =
      laneFromX + (laneEndX - laneFromX) * 0.56;
    const stitchY =
      laneFromY + (laneEndY - laneFromY) * 0.56;
    graphics
      .moveTo(
        stitchX - perpendicularX * 5,
        stitchY - perpendicularY * 5
      )
      .lineTo(
        stitchX + perpendicularX * 5,
        stitchY + perpendicularY * 5
      )
      .stroke({ color, width: 1.6, alpha: 0.66 });
  }
}

function nearestBlockedConnection(
  connections: readonly FocusedRouteConnection[],
  selectedPosition: GridPosition
): FocusedRouteConnection | null {
  return (
    connections
      .filter(
        (connection) =>
          connection.sourceState === "blocked-output"
      )
      .sort(
        (first, second) =>
          distance(first.from, selectedPosition) -
          distance(second.from, selectedPosition)
      )[0] ?? null
  );
}

function drawBlockedEdge(
  graphics: Graphics,
  connection: FocusedRouteConnection
): void {
  const fromX = connection.from.x * CELL_SIZE;
  const fromY = connection.from.y * CELL_SIZE;
  const toX = connection.to.x * CELL_SIZE;
  const toY = connection.to.y * CELL_SIZE;
  const dx = Math.sign(toX - fromX);
  const dy = Math.sign(toY - fromY);
  const perpendicularX = -dy;
  const perpendicularY = dx;
  const centerX = (fromX + toX) / 2;
  const centerY = (fromY + toY) / 2;
  const markerX = centerX + perpendicularX * 15;
  const markerY = centerY + perpendicularY * 15;
  const radius = 7;
  graphics
    .moveTo(markerX, markerY - radius)
    .lineTo(markerX + radius, markerY)
    .lineTo(markerX, markerY + radius)
    .lineTo(markerX - radius, markerY)
    .closePath()
    .fill({ color: WORLD_COLORS.field, alpha: 0.98 })
    .stroke({
      color: WORLD_COLORS.resource,
      width: 2,
      alpha: 1
    })
    .moveTo(markerX - 1.5, markerY - 3.5)
    .lineTo(markerX + 0.8, markerY - 4.5)
    .lineTo(markerX + 0.8, markerY + 3.5)
    .moveTo(markerX - 1.8, markerY + 3.5)
    .lineTo(markerX + 2.2, markerY + 3.5)
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 1.4,
      alpha: 1
    });
}

function distance(
  first: GridPosition,
  second: GridPosition
): number {
  return (
    Math.abs(first.x - second.x) +
    Math.abs(first.y - second.y)
  );
}

function samePosition(
  first: GridPosition,
  second: GridPosition
): boolean {
  return first.x === second.x && first.y === second.y;
}

function drawCornerBrackets(
  graphics: Graphics,
  x: number,
  y: number,
  radius: number
): void {
  const length = 9;

  for (const [sx, sy] of [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ] as const) {
    graphics
      .moveTo(x + sx * radius, y + sy * (radius - length))
      .lineTo(x + sx * radius, y + sy * radius)
      .lineTo(x + sx * (radius - length), y + sy * radius)
      .stroke({
        color: WORLD_COLORS.highlight,
        width: 2.2,
        alpha: 0.96
      });
  }
}

function connectionColor(
  connection: FocusedRouteConnection
): number {
  if (connection.sourceState === "invalid-input") {
    return WORLD_COLORS.danger;
  }
  if (
    connection.sourceState === "blocked-output" ||
    connection.sourceState === "disconnected-output" ||
    !connection.targetPresent
  ) {
    return WORLD_COLORS.resource;
  }
  if (
    isMachineWorkingState(connection.sourceState) ||
    connection.sourceState === "ready-to-output"
  ) {
    return WORLD_COLORS.success;
  }
  return WORLD_COLORS.route;
}
