import { Graphics } from "pixi.js";
import type { VisibleCells } from "../camera/world-camera";
import type { ObservationGridPresentation } from "./grid-presentation-model";

const GRID_COLOR = 0x6f6256;
const GRID_MAJOR_COLOR = 0x66594d;

/** V5 desktop grid: one-cell hairlines and small intersections, not a checkerboard. */
export function drawV5ObservationGridLayer(
  graphics: Graphics,
  visible: VisibleCells,
  presentation: ObservationGridPresentation
): void {
  graphics.clear();
  const left = (visible.minX - 0.5) * 56;
  const right = (visible.maxX + 0.5) * 56;
  const top = (visible.minY - 0.5) * 56;
  const bottom = (visible.maxY + 0.5) * 56;

  for (let x = visible.minX; x <= visible.maxX + 1; x += 1) {
    const boundary = (x - 0.5) * 56;
    graphics.moveTo(boundary, top).lineTo(boundary, bottom);
  }
  for (let y = visible.minY; y <= visible.maxY + 1; y += 1) {
    const boundary = (y - 0.5) * 56;
    graphics.moveTo(left, boundary).lineTo(right, boundary);
  }
  graphics.stroke({
    color: GRID_COLOR,
    width: 0.55,
    alpha: 0.105,
    cap: "butt"
  });

  const majorMarks = new Set(
    presentation.marks
      .filter(({ emphasis }) => emphasis === "major")
      .map(({ boundaryX, boundaryY }) => `${boundaryX}:${boundaryY}`)
  );
  for (let x = visible.minX; x <= visible.maxX + 1; x += 1) {
    for (let y = visible.minY; y <= visible.maxY + 1; y += 1) {
      const centerX = (x - 0.5) * 56;
      const centerY = (y - 0.5) * 56;
      const major = majorMarks.has(`${x}:${y}`);
      graphics
        .circle(centerX, centerY, major ? 0.95 : 0.62)
        .fill({
          color: major ? GRID_MAJOR_COLOR : GRID_COLOR,
          alpha: major ? 0.22 : 0.15
        });
    }
  }
}
