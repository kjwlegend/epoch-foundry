import type { Direction } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import {
  directionalPoint,
  directionVector,
  drawBolt,
  drawGroundShadow
} from "./machine-geometry-drawing";
import { WORLD_COLORS } from "./world-palette";

/**
 * A cast Y-valve: the recessed rear throat feeds a visible pivot and two
 * lateral fork ports. Its silhouette stays unlike the converter's closed box.
 */
export function drawPrecisionSplitterBody(
  graphics: Graphics,
  x: number,
  y: number,
  direction: Direction,
  alpha: number
): void {
  const [dx, dy] = directionVector(direction);

  drawGroundShadow(graphics, x, y, 24, 8, alpha);
  drawCastBody(
    graphics,
    x + 1.5,
    y + 4,
    dx,
    dy,
    WORLD_COLORS.steelSide,
    WORLD_COLORS.shadow,
    alpha
  );
  drawCastBody(
    graphics,
    x,
    y,
    dx,
    dy,
    WORLD_COLORS.steelDark,
    WORLD_COLORS.steelLight,
    alpha
  );
  drawBranchChannels(graphics, x, y, dx, dy, alpha);
  drawInputSocket(graphics, x, y, dx, dy, alpha);
  drawOutputFork(graphics, x, y, dx, dy, -1, alpha);
  drawOutputFork(graphics, x, y, dx, dy, 1, alpha);

  graphics
    .circle(x + 1.2, y + 2.2, 11.5)
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.48 * alpha })
    .circle(x, y, 11.5)
    .fill({ color: WORLD_COLORS.steel, alpha: 0.98 * alpha })
    .stroke({
      color: WORLD_COLORS.brassLight,
      width: 1.6,
      alpha: 0.88 * alpha
    })
    .circle(x, y, 5)
    .fill({
      color: WORLD_COLORS.brassDark,
      alpha: 0.98 * alpha
    })
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 1,
      alpha: 0.68 * alpha
    });

  for (const [along, across] of [
    [-15, -13],
    [-15, 13],
    [8, -16],
    [8, 16]
  ] as const) {
    const bolt = directionalPoint(
      x,
      y,
      dx,
      dy,
      along,
      across
    );
    drawBolt(graphics, bolt.x, bolt.y, alpha);
  }
}

function drawCastBody(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  fill: number,
  stroke: number,
  alpha: number
): void {
  const points = [
    [-22, -8],
    [-7, -8],
    [-4, -21],
    [6, -23],
    [13, -12],
    [17, -9],
    [17, 9],
    [13, 12],
    [6, 23],
    [-4, 21],
    [-7, 8],
    [-22, 8]
  ] as const;
  const first = points[0];
  const start = directionalPoint(
    x,
    y,
    dx,
    dy,
    first[0],
    first[1]
  );
  graphics.moveTo(start.x, start.y);
  for (const [along, across] of points.slice(1)) {
    const point = directionalPoint(
      x,
      y,
      dx,
      dy,
      along,
      across
    );
    graphics.lineTo(point.x, point.y);
  }
  graphics
    .closePath()
    .fill({ color: fill, alpha: 0.98 * alpha })
    .stroke({ color: stroke, width: 1.4, alpha: 0.88 * alpha });
}

function drawBranchChannels(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  alpha: number
): void {
  const rear = directionalPoint(x, y, dx, dy, -20, 0);
  const center = directionalPoint(x, y, dx, dy, -2, 0);
  graphics
    .moveTo(rear.x, rear.y)
    .lineTo(center.x, center.y)
    .stroke({
      color: WORLD_COLORS.track,
      width: 5.5,
      alpha: 0.72 * alpha
    });
  for (const side of [-1, 1]) {
    const elbow = directionalPoint(x, y, dx, dy, 3, side * 8);
    const outlet = directionalPoint(x, y, dx, dy, 1, side * 22);
    graphics
      .moveTo(center.x, center.y)
      .lineTo(elbow.x, elbow.y)
      .lineTo(outlet.x, outlet.y)
      .stroke({
        color: WORLD_COLORS.route,
        width: 4.5,
        alpha: 0.76 * alpha
      });
  }
}

function drawInputSocket(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  alpha: number
): void {
  const acrossX = -dy;
  const acrossY = dx;
  const socket = directionalPoint(x, y, dx, dy, -24, 0);
  graphics
    .moveTo(
      socket.x - acrossX * 7 - dx * 2,
      socket.y - acrossY * 7 - dy * 2
    )
    .lineTo(socket.x + dx * 5, socket.y + dy * 5)
    .lineTo(
      socket.x + acrossX * 7 - dx * 2,
      socket.y + acrossY * 7 - dy * 2
    )
    .stroke({
      color: WORLD_COLORS.success,
      width: 3.4,
      alpha: 0.94 * alpha
    });
}

function drawOutputFork(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  side: -1 | 1,
  alpha: number
): void {
  const branchX = -dy * side;
  const branchY = dx * side;
  const tangentX = -branchY;
  const tangentY = branchX;
  const output = directionalPoint(x, y, dx, dy, 1, side * 25);
  graphics
    .moveTo(
      output.x - branchX * 3 + tangentX * 6,
      output.y - branchY * 3 + tangentY * 6
    )
    .lineTo(
      output.x + branchX * 5,
      output.y + branchY * 5
    )
    .lineTo(
      output.x - branchX * 3 - tangentX * 6,
      output.y - branchY * 3 - tangentY * 6
    )
    .stroke({
      color: WORLD_COLORS.resource,
      width: 2.7,
      alpha: 0.96 * alpha
    });
}
