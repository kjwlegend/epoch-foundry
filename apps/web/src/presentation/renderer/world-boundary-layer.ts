import type { GridBounds } from "@fluxloom/sim";
import { Container, Graphics } from "pixi.js";
import { CELL_SIZE } from "../camera/world-camera";

export interface WorldBoundaryGeometry {
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

const EDGE_INSET = 2;

/** Converts inclusive grid-cell bounds to their exact world-space rectangle. */
export function projectWorldBoundary(
  bounds: GridBounds | null
): WorldBoundaryGeometry | null {
  if (
    !bounds ||
    !Number.isSafeInteger(bounds.minX) ||
    !Number.isSafeInteger(bounds.maxX) ||
    !Number.isSafeInteger(bounds.minY) ||
    !Number.isSafeInteger(bounds.maxY) ||
    bounds.minX > bounds.maxX ||
    bounds.minY > bounds.maxY
  ) {
    return null;
  }
  return {
    left: (bounds.minX - 0.5) * CELL_SIZE,
    top: (bounds.minY - 0.5) * CELL_SIZE,
    width: (bounds.maxX - bounds.minX + 1) * CELL_SIZE,
    height: (bounds.maxY - bounds.minY + 1) * CELL_SIZE
  };
}

/**
 * One rectangular GPU mask clips every world presentation layer. The edge is
 * intentionally unmasked and remains visible when the camera looks beyond the
 * finite scenario; outside pixels fall back to the renderer's dark field.
 */
export class WorldBoundaryLayer {
  private readonly mask = new Graphics();
  private readonly edge = new Graphics();
  private lastKey: string | null = null;

  constructor() {
    this.mask.label = "world-playable-boundary-mask";
    this.edge.label = "world-playable-boundary-edge";
  }

  attachTo(world: Container, playableWorld: Container): void {
    world.addChild(this.mask, this.edge);
    playableWorld.mask = this.mask;
  }

  draw(bounds: GridBounds | null): boolean {
    const key = worldBoundaryKey(bounds);
    if (key === this.lastKey) return false;
    this.lastKey = key;
    this.mask.clear();
    this.edge.clear();

    const geometry = projectWorldBoundary(bounds);
    if (!geometry) return true;
    this.mask
      .rect(
        geometry.left,
        geometry.top,
        geometry.width,
        geometry.height
      )
      .fill({ color: 0xffffff });

    const edgeWidth = Math.max(0, geometry.width - EDGE_INSET * 2);
    const edgeHeight = Math.max(0, geometry.height - EDGE_INSET * 2);
    if (edgeWidth === 0 || edgeHeight === 0) return true;
    this.edge
      .rect(
        geometry.left + EDGE_INSET,
        geometry.top + EDGE_INSET,
        edgeWidth,
        edgeHeight
      )
      .stroke({ color: 0x171d19, width: 10, alpha: 0.72 })
      .rect(
        geometry.left + EDGE_INSET,
        geometry.top + EDGE_INSET,
        edgeWidth,
        edgeHeight
      )
      .stroke({ color: 0xb69a68, width: 2, alpha: 0.9 });
    return true;
  }
}

function worldBoundaryKey(bounds: GridBounds | null): string {
  return bounds
    ? `${bounds.minX}:${bounds.maxX}:${bounds.minY}:${bounds.maxY}`
    : "none";
}
