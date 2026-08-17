import type { Direction } from "@fluxloom/sim";
import { Graphics } from "pixi.js";
import { WORLD_COLORS } from "./world-palette";

const DIRECTION_VECTOR: Readonly<
  Record<Direction, readonly [number, number]>
> = {
  0: [0, -1],
  1: [1, 0],
  2: [0, 1],
  3: [-1, 0]
};

export function directionVector(
  direction: Direction
): readonly [number, number] {
  return DIRECTION_VECTOR[direction];
}

export function drawGroundShadow(
  graphics: Graphics,
  x: number,
  y: number,
  radius: number,
  depth: number,
  alpha: number
): void {
  graphics
    .roundRect(
      x - radius + 4,
      y - radius + depth,
      radius * 2,
      radius * 2,
      8
    )
    .fill({
      color: WORLD_COLORS.shadow,
      alpha: 0.46 * alpha
    });
}

export function directionalQuad(
  graphics: Graphics,
  x: number,
  y: number,
  dx: number,
  dy: number,
  alongRadius: number,
  acrossRadius: number,
  alongOffset = 0
): Graphics {
  const corners = [
    directionalPoint(
      x,
      y,
      dx,
      dy,
      -alongRadius + alongOffset,
      -acrossRadius
    ),
    directionalPoint(
      x,
      y,
      dx,
      dy,
      alongRadius + alongOffset,
      -acrossRadius
    ),
    directionalPoint(
      x,
      y,
      dx,
      dy,
      alongRadius + alongOffset,
      acrossRadius
    ),
    directionalPoint(
      x,
      y,
      dx,
      dy,
      -alongRadius + alongOffset,
      acrossRadius
    )
  ];
  const first = corners[0];
  if (!first) return graphics;
  graphics.moveTo(first.x, first.y);
  for (const corner of corners.slice(1)) {
    graphics.lineTo(corner.x, corner.y);
  }
  return graphics.closePath();
}

export function directionalPoint(
  x: number,
  y: number,
  dx: number,
  dy: number,
  along: number,
  across: number
): { readonly x: number; readonly y: number } {
  return {
    x: x + dx * along - dy * across,
    y: y + dy * along + dx * across
  };
}

export function drawBolt(
  graphics: Graphics,
  x: number,
  y: number,
  alpha: number
): void {
  graphics
    .circle(x + 0.8, y + 1, 2)
    .fill({ color: WORLD_COLORS.shadow, alpha: 0.7 * alpha })
    .circle(x, y, 1.6)
    .fill({
      color: WORLD_COLORS.steelLight,
      alpha: 0.9 * alpha
    });
}
