import type { GridPosition } from "@fluxloom/sim";
import {
  isOperationSelection,
  type ToolSelection
} from "../../application/controllers/build-tool-model";
import { CELL_SIZE } from "../camera/world-camera";
import {
  isInteractiveWorldShortcutTarget,
  keyboardMovement,
  keyboardTool
} from "./world-keyboard-shortcuts";
import {
  DEFAULT_CORE_KEYBINDINGS,
  resolveCoreKeyAction,
  type CoreKeyBindings
} from "../../application/input/core-keybindings";

export {
  isInteractiveWorldShortcutTarget
} from "./world-keyboard-shortcuts";

interface InputRenderSurface {
  readonly canvas: HTMLCanvasElement;
  screenToGrid(clientX: number, clientY: number): GridPosition;
  screenToResourceNodeHit(
    clientX: number,
    clientY: number
  ): GridPosition | null;
  panByScreen(dx: number, dy: number): void;
  zoomAt(clientX: number, clientY: number, factor: number): void;
}

export interface WorldInputActions {
  getSelectedTool(): ToolSelection;
  getBuildingShortcut(index: number): ToolSelection | null;
  getCoreKeybindings?(): CoreKeyBindings;
  isContinuousPlacementSelection(): boolean;
  setHovered(position: GridPosition | null): void;
  moveKeyboardCursor(delta: GridPosition): void;
  useKeyboardTool(): void;
  useTool(
    position: GridPosition,
    resourceNodeHit?: GridPosition | null
  ): void;
  setDemolishAreaSelection(
    start: GridPosition,
    end: GridPosition
  ): void;
  useDemolishArea(
    start: GridPosition,
    end: GridPosition
  ): void;
  clearDemolishAreaSelection(): void;
  extendContinuousPlacement(
    start: GridPosition,
    target: GridPosition
  ): GridPosition;
  isContinuousPlacementBuilding(position: GridPosition): boolean;
  save(): void;
  selectTool(tool: ToolSelection): void;
  rotateSelection(): void;
  togglePause(): void;
  cycleSpeed(): void;
  resetCamera(): void;
  handleVisibilityChange(): void;
}

export class WorldInputController {
  private pointerMode:
    | "idle"
    | "pan"
    | "continuous-placement"
    | "demolish-area" = "idle";
  private lastPointer = { x: 0, y: 0 };
  private lastContinuousPlacementCell: GridPosition | null = null;
  private demolishAreaStart: GridPosition | null = null;
  private spaceHeld = false;
  private spaceTapPending = false;
  private spaceGestureConsumed = false;

  constructor(
    private readonly renderer: InputRenderSurface,
    private readonly actions: WorldInputActions
  ) {}

  attach(): void {
    const canvas = this.renderer.canvas;
    canvas.addEventListener("pointerdown", this.onPointerDown);
    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerup", this.onPointerUp);
    canvas.addEventListener("pointercancel", this.onPointerCancel);
    canvas.addEventListener("pointerleave", this.onPointerLeave);
    canvas.addEventListener("wheel", this.onWheel, { passive: false });
    canvas.addEventListener("contextmenu", this.preventContextMenu);
    window.addEventListener("keydown", this.onKeyDown);
    window.addEventListener("keyup", this.onKeyUp);
    document.addEventListener(
      "visibilitychange",
      this.onVisibilityChange
    );
  }

  detach(): void {
    const canvas = this.renderer.canvas;
    canvas.removeEventListener("pointerdown", this.onPointerDown);
    canvas.removeEventListener("pointermove", this.onPointerMove);
    canvas.removeEventListener("pointerup", this.onPointerUp);
    canvas.removeEventListener("pointercancel", this.onPointerCancel);
    canvas.removeEventListener("pointerleave", this.onPointerLeave);
    canvas.removeEventListener("wheel", this.onWheel);
    canvas.removeEventListener("contextmenu", this.preventContextMenu);
    window.removeEventListener("keydown", this.onKeyDown);
    window.removeEventListener("keyup", this.onKeyUp);
    document.removeEventListener(
      "visibilitychange",
      this.onVisibilityChange
    );
    this.clearSpaceGesture();
  }

  private readonly onPointerDown = (event: PointerEvent): void => {
    this.renderer.canvas.focus();
    this.renderer.canvas.setPointerCapture(event.pointerId);
    this.lastPointer = { x: event.clientX, y: event.clientY };
    const selectedTool = this.actions.getSelectedTool();
    const wantsPan =
      event.button !== 0 ||
      this.spaceHeld ||
      isOperationSelection(
        selectedTool,
        "pan"
      );
    if (wantsPan) {
      if (this.spaceHeld) {
        this.spaceGestureConsumed = true;
        this.spaceTapPending = false;
      }
      this.pointerMode = "pan";
      return;
    }
    if (event.button !== 0) return;

    const position = this.renderer.screenToGrid(
      event.clientX,
      event.clientY
    );
    if (
      event.shiftKey &&
      isOperationSelection(selectedTool, "demolish")
    ) {
      this.pointerMode = "demolish-area";
      this.demolishAreaStart = position;
      this.actions.setDemolishAreaSelection(position, position);
      return;
    }
    this.actions.setHovered(position);
    this.actions.useTool(
      position,
      isOperationSelection(selectedTool, "inspect")
        ? this.renderer.screenToResourceNodeHit(
            event.clientX,
            event.clientY
          )
        : null
    );
    if (
      this.actions.isContinuousPlacementSelection() &&
      this.actions.isContinuousPlacementBuilding(position)
    ) {
      this.pointerMode = "continuous-placement";
      this.lastContinuousPlacementCell = position;
    }
  };

  private readonly onPointerMove = (event: PointerEvent): void => {
    if (this.pointerMode === "pan") {
      this.renderer.panByScreen(
        event.clientX - this.lastPointer.x,
        event.clientY - this.lastPointer.y
      );
      this.lastPointer = { x: event.clientX, y: event.clientY };
      // RuntimeLoop renders on the next animation frame. Rendering here would
      // perform a second world query for every raw pointer event (often several
      // times per frame on high-polling mice), which makes camera dragging
      // visibly stutter.
      return;
    }

    const position = this.renderer.screenToGrid(
      event.clientX,
      event.clientY
    );
    if (
      this.pointerMode === "demolish-area" &&
      this.demolishAreaStart
    ) {
      this.actions.setDemolishAreaSelection(
        this.demolishAreaStart,
        position
      );
      return;
    }
    this.actions.setHovered(position);
    if (
      this.pointerMode === "continuous-placement" &&
      this.lastContinuousPlacementCell
    ) {
      this.lastContinuousPlacementCell =
        this.actions.extendContinuousPlacement(
        this.lastContinuousPlacementCell,
        position
      );
    }
  };

  private readonly onPointerUp = (event: PointerEvent): void => {
    if (this.renderer.canvas.hasPointerCapture(event.pointerId)) {
      this.renderer.canvas.releasePointerCapture(event.pointerId);
    }
    if (
      this.pointerMode === "demolish-area" &&
      this.demolishAreaStart
    ) {
      const end = this.renderer.screenToGrid(
        event.clientX,
        event.clientY
      );
      this.actions.useDemolishArea(this.demolishAreaStart, end);
      this.pointerMode = "idle";
      this.demolishAreaStart = null;
      return;
    }
    this.pointerMode = "idle";
    this.lastContinuousPlacementCell = null;
    this.actions.save();
  };

  private readonly onPointerCancel = (event: PointerEvent): void => {
    if (this.renderer.canvas.hasPointerCapture(event.pointerId)) {
      this.renderer.canvas.releasePointerCapture(event.pointerId);
    }
    if (this.pointerMode === "demolish-area") {
      this.actions.clearDemolishAreaSelection();
    }
    this.pointerMode = "idle";
    this.lastContinuousPlacementCell = null;
    this.demolishAreaStart = null;
  };

  private readonly onPointerLeave = (): void => {
    if (this.pointerMode !== "idle") return;
    this.actions.setHovered(null);
  };

  private readonly onWheel = (event: WheelEvent): void => {
    event.preventDefault();
    const factor = Math.exp(-event.deltaY * 0.0012);
    this.renderer.zoomAt(event.clientX, event.clientY, factor);
  };

  private readonly onKeyDown = (event: KeyboardEvent): void => {
    if (isInteractiveWorldShortcutTarget(event.target)) return;
    const canvasFocused = event.target === this.renderer.canvas;
    const selectedTool = this.actions.getSelectedTool();
    const bindings =
      this.actions.getCoreKeybindings?.() ??
      DEFAULT_CORE_KEYBINDINGS;
    const movement = keyboardMovement(event.code, bindings);

    if (canvasFocused && movement) {
      event.preventDefault();
      if (isOperationSelection(selectedTool, "pan")) {
        this.renderer.panByScreen(
          movement.x === 0 ? 0 : -movement.x * CELL_SIZE,
          movement.y === 0 ? 0 : -movement.y * CELL_SIZE
        );
      } else {
        this.actions.moveKeyboardCursor(movement);
      }
      return;
    }

    if (
      canvasFocused &&
      !isOperationSelection(selectedTool, "pan") &&
      resolveCoreKeyAction(event.code, bindings) === "tool.confirm"
    ) {
      event.preventDefault();
      if (!event.repeat) this.actions.useKeyboardTool();
      return;
    }

    if (event.repeat && event.code !== "Space") return;
    if (event.code === "Space") {
      event.preventDefault();
      if (!event.repeat) {
        this.spaceHeld = true;
        this.spaceTapPending =
          canvasFocused &&
          !isOperationSelection(selectedTool, "pan");
        this.spaceGestureConsumed = false;
      }
      return;
    }

    const tool = keyboardTool(
      event.code,
      (index) => this.actions.getBuildingShortcut(index),
      bindings
    );
    if (tool) this.actions.selectTool(tool);
    switch (resolveCoreKeyAction(event.code, bindings)) {
      case "selection.rotate":
        this.actions.rotateSelection();
        break;
      case "simulation.pause":
        this.actions.togglePause();
        break;
      case "simulation.speed":
        this.actions.cycleSpeed();
        break;
      case "camera.reset":
        this.actions.resetCamera();
        break;
      default:
        break;
    }
  };

  private readonly onKeyUp = (event: KeyboardEvent): void => {
    if (event.code !== "Space") return;
    const executeTap =
      this.spaceHeld &&
      this.spaceTapPending &&
      !this.spaceGestureConsumed;
    this.clearSpaceGesture();
    if (executeTap) this.actions.useKeyboardTool();
  };

  private readonly onVisibilityChange = (): void => {
    this.clearSpaceGesture();
    if (this.pointerMode === "demolish-area") {
      this.actions.clearDemolishAreaSelection();
      this.pointerMode = "idle";
      this.demolishAreaStart = null;
    }
    this.actions.handleVisibilityChange();
  };

  private readonly preventContextMenu = (
    event: MouseEvent
  ): void => event.preventDefault();

  private clearSpaceGesture(): void {
    this.spaceHeld = false;
    this.spaceTapPending = false;
    this.spaceGestureConsumed = false;
  }
}
