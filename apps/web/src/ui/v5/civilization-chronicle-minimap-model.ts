import type { Direction, GridBounds, GridPosition } from "@fluxloom/sim";
import type {
  RuntimeMinimapStructure
} from "../../application/runtime-view";

export const CHRONICLE_MINIMAP_VIEWBOX = Object.freeze({
  width: 250,
  height: 116,
  insetX: 7,
  insetY: 7
});

export interface MinimapPoint {
  readonly x: number;
  readonly y: number;
}

export interface MinimapRect extends MinimapPoint {
  readonly width: number;
  readonly height: number;
}

export interface MinimapTransportSegment {
  readonly key: string;
  readonly start: GridPosition;
  readonly end: GridPosition;
}

export type MinimapResourceCategory =
  | "organic"
  | "mineral"
  | "fuel"
  | "precious";

const DIRECTION_VECTORS: Readonly<Record<Direction, GridPosition>> = {
  0: { x: 0, y: -1 },
  1: { x: 1, y: 0 },
  2: { x: 0, y: 1 },
  3: { x: -1, y: 0 }
};

export function projectMinimapPoint(
  position: GridPosition,
  worldBounds: GridBounds
): MinimapPoint {
  const { width, height, insetX, insetY } = CHRONICLE_MINIMAP_VIEWBOX;
  const spanX = worldBounds.maxX - worldBounds.minX + 1;
  const spanY = worldBounds.maxY - worldBounds.minY + 1;
  return {
    x: insetX +
      ((position.x - worldBounds.minX + 0.5) / spanX) *
        (width - insetX * 2),
    y: insetY +
      ((position.y - worldBounds.minY + 0.5) / spanY) *
        (height - insetY * 2)
  };
}

export function projectMinimapViewport(
  viewport: GridBounds,
  worldBounds: GridBounds
): MinimapRect {
  const { width, height, insetX, insetY } = CHRONICLE_MINIMAP_VIEWBOX;
  const contentWidth = width - insetX * 2;
  const contentHeight = height - insetY * 2;
  const spanX = worldBounds.maxX - worldBounds.minX + 1;
  const spanY = worldBounds.maxY - worldBounds.minY + 1;
  const left = clamp(viewport.minX, worldBounds.minX, worldBounds.maxX + 1);
  const right = clamp(viewport.maxX + 1, worldBounds.minX, worldBounds.maxX + 1);
  const top = clamp(viewport.minY, worldBounds.minY, worldBounds.maxY + 1);
  const bottom = clamp(viewport.maxY + 1, worldBounds.minY, worldBounds.maxY + 1);
  return {
    x: insetX + ((left - worldBounds.minX) / spanX) * contentWidth,
    y: insetY + ((top - worldBounds.minY) / spanY) * contentHeight,
    width: Math.max(2, ((right - left) / spanX) * contentWidth),
    height: Math.max(2, ((bottom - top) / spanY) * contentHeight)
  };
}

export function projectMinimapBounds(
  bounds: GridBounds,
  worldBounds: GridBounds
): MinimapRect {
  const { width, height, insetX, insetY } = CHRONICLE_MINIMAP_VIEWBOX;
  const contentWidth = width - insetX * 2;
  const contentHeight = height - insetY * 2;
  const spanX = worldBounds.maxX - worldBounds.minX + 1;
  const spanY = worldBounds.maxY - worldBounds.minY + 1;
  const left = clamp(bounds.minX, worldBounds.minX, worldBounds.maxX + 1);
  const right = clamp(bounds.maxX + 1, worldBounds.minX, worldBounds.maxX + 1);
  const top = clamp(bounds.minY, worldBounds.minY, worldBounds.maxY + 1);
  const bottom = clamp(bounds.maxY + 1, worldBounds.minY, worldBounds.maxY + 1);
  return {
    x: insetX + ((left - worldBounds.minX) / spanX) * contentWidth,
    y: insetY + ((top - worldBounds.minY) / spanY) * contentHeight,
    width: Math.max(0, ((right - left) / spanX) * contentWidth),
    height: Math.max(0, ((bottom - top) / spanY) * contentHeight)
  };
}

export function minimapPointToWorld(
  localX: number,
  localY: number,
  clientWidth: number,
  clientHeight: number,
  worldBounds: GridBounds
): GridPosition {
  const { width, height, insetX, insetY } = CHRONICLE_MINIMAP_VIEWBOX;
  const viewX = clientWidth > 0 ? (localX / clientWidth) * width : width / 2;
  const viewY = clientHeight > 0 ? (localY / clientHeight) * height : height / 2;
  const ratioX = clamp(
    (viewX - insetX) / (width - insetX * 2),
    0,
    1
  );
  const ratioY = clamp(
    (viewY - insetY) / (height - insetY * 2),
    0,
    1
  );
  return {
    x: clamp(
      Math.floor(
        worldBounds.minX +
          ratioX * (worldBounds.maxX - worldBounds.minX + 1)
      ),
      worldBounds.minX,
      worldBounds.maxX
    ),
    y: clamp(
      Math.floor(
        worldBounds.minY +
          ratioY * (worldBounds.maxY - worldBounds.minY + 1)
      ),
      worldBounds.minY,
      worldBounds.maxY
    )
  };
}

export function moveMinimapViewportCenter(
  viewport: GridBounds,
  delta: GridPosition,
  worldBounds: GridBounds
): GridPosition {
  return {
    x: clamp(
      Math.round((viewport.minX + viewport.maxX) / 2) + delta.x,
      worldBounds.minX,
      worldBounds.maxX
    ),
    y: clamp(
      Math.round((viewport.minY + viewport.maxY) / 2) + delta.y,
      worldBounds.minY,
      worldBounds.maxY
    )
  };
}

export function minimapTransportSegments(
  structures: readonly RuntimeMinimapStructure[]
): readonly MinimapTransportSegment[] {
  const occupied = new Set(
    structures.map(({ position }) => `${position.x},${position.y}`)
  );
  return structures.flatMap((structure) => {
    if (structure.kind !== "transport") return [];
    const vector = DIRECTION_VECTORS[structure.direction];
    const end = {
      x: structure.position.x + vector.x,
      y: structure.position.y + vector.y
    };
    if (!occupied.has(`${end.x},${end.y}`)) return [];
    return [{
      key: `${structure.position.x},${structure.position.y}>${end.x},${end.y}`,
      start: structure.position,
      end
    }];
  });
}

export function minimapResourceCategory(
  resourceNodeId: string
): MinimapResourceCategory {
  if (
    resourceNodeId === "resource-node.forest" ||
    resourceNodeId === "resource-node.fireseed.fiber-grass" ||
    resourceNodeId === "resource-node.fireseed.moss-gel" ||
    resourceNodeId === "resource-node.frontier.hardwood"
  ) return "organic";
  if (resourceNodeId === "resource-node.coal-layer") return "fuel";
  if (resourceNodeId === "resource-node.gold-surface") return "precious";
  if (
    resourceNodeId === "resource-node.iron-surface" ||
    resourceNodeId === "resource-node.copper-vein" ||
    resourceNodeId === "resource-node.fireseed.river-clay" ||
    resourceNodeId === "resource-node.fireseed.flint" ||
    resourceNodeId === "resource-node.fireseed.salt-crystal" ||
    resourceNodeId === "resource-node.frontier.limestone" ||
    resourceNodeId === "resource-node.frontier.quartz-sand" ||
    resourceNodeId === "resource-node.frontier.sulfur-clay" ||
    resourceNodeId === "resource-node.frontier.mineral-fiber"
  ) {
    return "mineral";
  }
  throw new Error(`Unknown minimap resource node ${resourceNodeId}`);
}

export function minimapEraAccent(activeEraId: string): string {
  return activeEraId === "era.frontier" ? "#4d8588" : "#c27a2c";
}

function clamp(value: number, minimum: number, maximum: number): number {
  return Math.min(Math.max(value, minimum), maximum);
}
