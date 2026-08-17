import {
  HUB_POSITION,
  type GridPosition
} from "@fluxloom/sim";

export const CELL_SIZE = 56;
export const HALF_CELL = CELL_SIZE / 2;

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 1.8;

export interface CameraViewport {
  readonly screenWidth: number;
  readonly screenHeight: number;
  readonly clientLeft: number;
  readonly clientTop: number;
  readonly clientWidth: number;
  readonly clientHeight: number;
}

export interface CameraTransform {
  readonly zoom: number;
  readonly worldX: number;
  readonly worldY: number;
}

export interface WorldPoint {
  readonly x: number;
  readonly y: number;
}

export interface VisibleCells {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export class WorldCamera {
  private cameraX = HUB_POSITION.x * CELL_SIZE;
  private cameraY = HUB_POSITION.y * CELL_SIZE;
  private zoomValue = 1;

  constructor(hostWidth: number, hostHeight?: number) {
    this.reset(hostWidth, hostHeight);
  }

  screenToGrid(
    clientX: number,
    clientY: number,
    viewport: CameraViewport
  ): GridPosition {
    const world = this.screenToWorld(clientX, clientY, viewport);

    return {
      x: Math.floor((world.x + HALF_CELL) / CELL_SIZE),
      y: Math.floor((world.y + HALF_CELL) / CELL_SIZE)
    };
  }

  screenToWorld(
    clientX: number,
    clientY: number,
    viewport: CameraViewport
  ): WorldPoint {
    const screen = clientToScreen(clientX, clientY, viewport);
    return {
      x: this.cameraX +
        (screen.x - viewport.screenWidth / 2) / this.zoomValue,
      y: this.cameraY +
        (screen.y - viewport.screenHeight / 2) / this.zoomValue
    };
  }

  panByScreen(
    dx: number,
    dy: number,
    viewport: CameraViewport
  ): void {
    if (!Number.isFinite(dx) || !Number.isFinite(dy)) return;
    const scaleX =
      viewport.clientWidth > 0
        ? viewport.screenWidth / viewport.clientWidth
        : 1;
    const scaleY =
      viewport.clientHeight > 0
        ? viewport.screenHeight / viewport.clientHeight
        : 1;
    this.cameraX -= (dx * scaleX) / this.zoomValue;
    this.cameraY -= (dy * scaleY) / this.zoomValue;
  }

  zoomAt(
    clientX: number,
    clientY: number,
    factor: number,
    viewport: CameraViewport
  ): void {
    if (!Number.isFinite(factor) || factor <= 0) return;
    const screen = clientToScreen(clientX, clientY, viewport);
    const worldX =
      this.cameraX +
      (screen.x - viewport.screenWidth / 2) / this.zoomValue;
    const worldY =
      this.cameraY +
      (screen.y - viewport.screenHeight / 2) / this.zoomValue;
    const nextZoom = clamp(
      this.zoomValue * factor,
      MIN_ZOOM,
      MAX_ZOOM
    );

    this.cameraX =
      worldX - (screen.x - viewport.screenWidth / 2) / nextZoom;
    this.cameraY =
      worldY - (screen.y - viewport.screenHeight / 2) / nextZoom;
    this.zoomValue = nextZoom;
  }

  reset(hostWidth: number, hostHeight?: number): void {
    this.cameraX =
      hostWidth < 720
        ? -3 * CELL_SIZE
        : HUB_POSITION.x * CELL_SIZE;
    this.cameraY = HUB_POSITION.y * CELL_SIZE;
    const widthZoom = hostWidth / 440;
    const heightZoom = hostHeight === undefined
      ? 1
      : hostHeight / 900;
    this.zoomValue = clamp(Math.min(widthZoom, heightZoom), 0.72, 1);
  }

  setView(center: GridPosition, zoom: number): void {
    if (
      !Number.isSafeInteger(center.x) ||
      !Number.isSafeInteger(center.y) ||
      !Number.isFinite(zoom) ||
      zoom < MIN_ZOOM ||
      zoom > MAX_ZOOM
    ) {
      return;
    }
    this.cameraX = center.x * CELL_SIZE;
    this.cameraY = center.y * CELL_SIZE;
    this.zoomValue = zoom;
  }

  centerInCells(): { readonly x: number; readonly y: number } {
    return {
      x: this.cameraX / CELL_SIZE,
      y: this.cameraY / CELL_SIZE
    };
  }

  transform(
    screenWidth: number,
    screenHeight: number
  ): CameraTransform {
    return {
      zoom: this.zoomValue,
      worldX: screenWidth / 2 - this.cameraX * this.zoomValue,
      worldY: screenHeight / 2 - this.cameraY * this.zoomValue
    };
  }

  visibleCells(
    screenWidth: number,
    screenHeight: number
  ): VisibleCells {
    const halfWidth = screenWidth / (2 * this.zoomValue);
    const halfHeight = screenHeight / (2 * this.zoomValue);
    return {
      minX:
        Math.floor(
          (this.cameraX - halfWidth + HALF_CELL) / CELL_SIZE
        ) - 1,
      maxX:
        Math.floor(
          (this.cameraX + halfWidth + HALF_CELL) / CELL_SIZE
        ) + 1,
      minY:
        Math.floor(
          (this.cameraY - halfHeight + HALF_CELL) / CELL_SIZE
        ) - 1,
      maxY:
        Math.floor(
          (this.cameraY + halfHeight + HALF_CELL) / CELL_SIZE
        ) + 1
    };
  }
}

function clientToScreen(
  clientX: number,
  clientY: number,
  viewport: CameraViewport
): GridPosition {
  const scaleX =
    viewport.clientWidth > 0
      ? viewport.screenWidth / viewport.clientWidth
      : 1;
  const scaleY =
    viewport.clientHeight > 0
      ? viewport.screenHeight / viewport.clientHeight
      : 1;
  return {
    x: (clientX - viewport.clientLeft) * scaleX,
    y: (clientY - viewport.clientTop) * scaleY
  };
}

function clamp(
  value: number,
  minimum: number,
  maximum: number
): number {
  return Math.min(Math.max(value, minimum), maximum);
}
