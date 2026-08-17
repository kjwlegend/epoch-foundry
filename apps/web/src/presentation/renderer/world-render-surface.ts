import type { GridPosition } from "@fluxloom/sim";
import type { VisibleCells } from "../camera/world-camera";
import type { RenderFrame } from "./world-frame";
import type { CoreKeyBindings } from "../../application/input/core-keybindings";

export interface WorldRenderSurface {
  readonly canvas: HTMLCanvasElement;
  setAccessibilityLabel(label: string): void;
  setKeyboardShortcuts(bindings: CoreKeyBindings): void;
  render(frame: RenderFrame): void;
  visibleWorldBounds(): VisibleCells;
  snapshotQueryBounds(): VisibleCells;
  screenToGrid(clientX: number, clientY: number): GridPosition;
  screenToResourceNodeHit(
    clientX: number,
    clientY: number
  ): GridPosition | null;
  panByScreen(dx: number, dy: number): void;
  zoomAt(clientX: number, clientY: number, factor: number): void;
  setCameraView(center: GridPosition, zoom?: number): void;
  resetCamera(): void;
  destroy(): void;
}
