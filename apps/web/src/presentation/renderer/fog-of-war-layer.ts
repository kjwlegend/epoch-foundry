import type { WorldExplorationSnapshot } from "@fluxloom/sim";
import { Container, Graphics } from "pixi.js";
import {
  CELL_SIZE,
  HALF_CELL,
  type VisibleCells
} from "../camera/world-camera";

/**
 * Presentation-only cover for the authoritative exploration projection.
 * The Sim owns which cells are known; this layer only conceals unknown cells.
 */
export class FogOfWarLayer {
  readonly container = new Container();
  private readonly cover = new Graphics();
  private lastKey: string | null = null;

  constructor() {
    this.container.label = "world-fog-of-war";
    this.container.addChild(this.cover);
  }

  draw(
    visible: VisibleCells,
    exploration: WorldExplorationSnapshot
  ): boolean {
    const key = fogDrawKey(visible, exploration);
    if (key === this.lastKey) return false;
    this.lastKey = key;
    this.cover.clear();

    const world = exploration.worldBounds;
    if (!world) return true;
    const minX = Math.max(visible.minX, world.minX);
    const maxX = Math.min(visible.maxX, world.maxX);
    const minY = Math.max(visible.minY, world.minY);
    const maxY = Math.min(visible.maxY, world.maxY);
    if (minX > maxX || minY > maxY) return true;

    for (let y = minY; y <= maxY; y += 1) {
      let runStart: number | null = null;
      for (let x = minX; x <= maxX + 1; x += 1) {
        const hidden = x <= maxX && !isRevealed(x, y, exploration);
        if (hidden && runStart === null) runStart = x;
        if (!hidden && runStart !== null) {
          this.cover
            .rect(
              runStart * CELL_SIZE - HALF_CELL,
              y * CELL_SIZE - HALF_CELL,
              (x - runStart) * CELL_SIZE,
              CELL_SIZE
            )
            .fill({ color: 0x171a18, alpha: 0.9 });
          runStart = null;
        }
      }
    }
    return true;
  }
}

function isRevealed(
  x: number,
  y: number,
  exploration: WorldExplorationSnapshot
): boolean {
  return exploration.revealAreas.some(({ bounds }) =>
    x >= bounds.minX && x <= bounds.maxX &&
    y >= bounds.minY && y <= bounds.maxY
  );
}

function fogDrawKey(
  visible: VisibleCells,
  exploration: WorldExplorationSnapshot
): string {
  return [
    visible.minX,
    visible.maxX,
    visible.minY,
    visible.maxY,
    exploration.worldBounds?.minX ?? "none",
    exploration.worldBounds?.maxX ?? "none",
    exploration.worldBounds?.minY ?? "none",
    exploration.worldBounds?.maxY ?? "none",
    ...exploration.revealAreas.flatMap(({ sourceBuildingId, anchor, bounds }) => [
      sourceBuildingId,
      anchor.x,
      anchor.y,
      bounds.minX,
      bounds.maxX,
      bounds.minY,
      bounds.maxY
    ])
  ].join(":");
}
