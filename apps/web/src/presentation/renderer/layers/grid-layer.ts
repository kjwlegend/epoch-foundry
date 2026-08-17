import { Graphics } from "pixi.js";
import { CELL_SIZE, HALF_CELL } from "../../camera/world-camera";
import type {
  LocalGridCellPresentation,
  LocalGridPresentation,
  ObservationGridPresentation
} from "../grid-presentation-model";
import { WORLD_COLORS } from "../world-palette";

export function drawObservationGridLayer(
  graphics: Graphics,
  visible: {
    readonly minX: number;
    readonly maxX: number;
    readonly minY: number;
    readonly maxY: number;
  },
  presentation: ObservationGridPresentation
): void {
  graphics.clear();
  const left = (visible.minX - 0.5) * CELL_SIZE;
  const right = (visible.maxX + 0.5) * CELL_SIZE;
  const top = (visible.minY - 0.5) * CELL_SIZE;
  const bottom = (visible.maxY + 0.5) * CELL_SIZE;

  for (const x of presentation.verticalGuides) {
    const boundary = boundaryPixel(x);
    graphics.moveTo(boundary, top).lineTo(boundary, bottom);
  }
  for (const y of presentation.horizontalGuides) {
    const boundary = boundaryPixel(y);
    graphics.moveTo(left, boundary).lineTo(right, boundary);
  }
  graphics.stroke({
    color: WORLD_COLORS.grid,
    width: 1,
    alpha: 0.05
  });

  for (const mark of presentation.marks) {
    const x = boundaryPixel(mark.boundaryX);
    const y = boundaryPixel(mark.boundaryY);
    const arm = mark.emphasis === "major" ? 7 : 4;
    graphics
      .moveTo(x - arm, y)
      .lineTo(x + arm, y)
      .moveTo(x, y - arm)
      .lineTo(x, y + arm);
  }
  graphics.stroke({
    color: WORLD_COLORS.steelLight,
    width: 1,
    alpha: 0.18
  });
}

export function drawLocalGridLayer(
  graphics: Graphics,
  presentation: LocalGridPresentation | null
): void {
  graphics.clear();
  if (!presentation) return;

  for (const cell of presentation.cells) {
    drawLocalCell(graphics, cell);
  }
}

function drawLocalCell(
  graphics: Graphics,
  cell: LocalGridCellPresentation
): void {
  const x = cell.position.x * CELL_SIZE;
  const y = cell.position.y * CELL_SIZE;
  const inset = cell.distance === 0 ? 1.5 : 2.5;
  const alpha =
    cell.distance === 0 ? 0.42 : cell.distance === 1 ? 0.2 : 0.075;
  const color =
    cell.role === "conflict"
      ? WORLD_COLORS.danger
      : cell.role === "port"
        ? WORLD_COLORS.route
        : WORLD_COLORS.steelLight;

  graphics
    .rect(
      x - HALF_CELL + inset,
      y - HALF_CELL + inset,
      CELL_SIZE - inset * 2,
      CELL_SIZE - inset * 2
    )
    .stroke({
      color,
      width: cell.distance === 0 ? 1.25 : 1,
      alpha:
        cell.role === "conflict" || cell.role === "port"
          ? Math.max(alpha, 0.32)
          : alpha
    });

  if (cell.distance !== 0) return;
  const tick = 6;
  graphics
    .moveTo(x - tick, y - HALF_CELL + inset)
    .lineTo(x + tick, y - HALF_CELL + inset)
    .moveTo(x - tick, y + HALF_CELL - inset)
    .lineTo(x + tick, y + HALF_CELL - inset)
    .moveTo(x - HALF_CELL + inset, y - tick)
    .lineTo(x - HALF_CELL + inset, y + tick)
    .moveTo(x + HALF_CELL - inset, y - tick)
    .lineTo(x + HALF_CELL - inset, y + tick)
    .stroke({
      color: WORLD_COLORS.highlight,
      width: 1.5,
      alpha: 0.52
    });
}

function boundaryPixel(boundary: number): number {
  return (boundary - 0.5) * CELL_SIZE;
}
