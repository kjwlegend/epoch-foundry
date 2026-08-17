import type { GridPosition } from "@fluxloom/sim";
import { useEffect, useState } from "preact/hooks";

interface KeyboardGridCursorProps {
  readonly host: HTMLDivElement | null;
  readonly position: GridPosition | null;
  readonly cellSize: number | null;
}

interface CursorProjection {
  readonly left: number;
  readonly top: number;
  readonly size: number;
}

export function KeyboardGridCursor({
  host,
  position,
  cellSize
}: KeyboardGridCursorProps) {
  const [projection, setProjection] =
    useState<CursorProjection | null>(null);

  useEffect(() => {
    if (!host || !position || cellSize === null) {
      setProjection(null);
      return;
    }
    const canvas = host.querySelector("canvas");
    if (!canvas) {
      setProjection(null);
      return;
    }

    const updateProjection = (): void => {
      const next = projectCursor(
        host,
        canvas,
        position,
        cellSize
      );
      setProjection((current) =>
        sameProjection(current, next) ? current : next
      );
    };
    const attributeObserver = new MutationObserver(
      updateProjection
    );
    const resizeObserver = new ResizeObserver(updateProjection);
    attributeObserver.observe(canvas, {
      attributes: true,
      attributeFilter: [
        "data-world-zoom",
        "data-world-x",
        "data-world-y",
        "data-screen-width",
        "data-screen-height"
      ]
    });
    resizeObserver.observe(host);
    resizeObserver.observe(canvas);
    updateProjection();

    return () => {
      attributeObserver.disconnect();
      resizeObserver.disconnect();
    };
  }, [cellSize, host, position?.x, position?.y]);

  if (!position || !projection) return null;
  const positionLabel = `${position.x},${position.y}`;

  return (
    <div
      class="keyboard-grid-cursor"
      data-testid="keyboard-grid-cursor"
      data-grid-position={positionLabel}
      style={{
        left: `${projection.left}px`,
        top: `${projection.top}px`,
        width: `${projection.size}px`,
        height: `${projection.size}px`
      }}
      aria-hidden="true"
    >
      <span class="keyboard-grid-cursor__reticle" />
      <span class="keyboard-grid-cursor__coordinate">
        {positionLabel}
      </span>
    </div>
  );
}

function projectCursor(
  host: HTMLElement,
  canvas: HTMLCanvasElement,
  position: GridPosition,
  cellSize: number
): CursorProjection | null {
  const zoom = Number(canvas.dataset.worldZoom);
  const worldX = Number(canvas.dataset.worldX);
  const worldY = Number(canvas.dataset.worldY);
  const screenWidth = Number(canvas.dataset.screenWidth);
  const screenHeight = Number(canvas.dataset.screenHeight);
  if (
    !Number.isFinite(zoom) ||
    !Number.isFinite(worldX) ||
    !Number.isFinite(worldY) ||
    !Number.isFinite(cellSize) ||
    cellSize <= 0 ||
    screenWidth <= 0 ||
    screenHeight <= 0
  ) {
    return null;
  }

  const canvasRect = canvas.getBoundingClientRect();
  const shellRect =
    host.parentElement?.getBoundingClientRect() ??
    host.getBoundingClientRect();
  const scaleX = canvasRect.width / screenWidth;
  const scaleY = canvasRect.height / screenHeight;
  const size = Math.max(
    18,
    cellSize * zoom * Math.min(scaleX, scaleY)
  );
  const centerX =
    canvasRect.left -
    shellRect.left +
    (position.x * cellSize * zoom + worldX) * scaleX;
  const centerY =
    canvasRect.top -
    shellRect.top +
    (position.y * cellSize * zoom + worldY) * scaleY;

  return {
    left: centerX - size / 2,
    top: centerY - size / 2,
    size
  };
}

function sameProjection(
  current: CursorProjection | null,
  next: CursorProjection | null
): boolean {
  if (!current || !next) return current === next;
  return (
    current.left === next.left &&
    current.top === next.top &&
    current.size === next.size
  );
}
