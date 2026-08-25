import type { GridPosition } from "@fluxloom/sim";
import { describe, expect, it, vi } from "vitest";
import type { ToolSelection } from "../src/application/controllers/build-tool-model";
import {
  WorldInputController,
  isInteractiveWorldShortcutTarget,
  type WorldInputActions
} from "../src/presentation/input/world-input-controller";

describe("world input keyboard isolation", () => {
  it("recognizes controls and descendants without suppressing the canvas", () => {
    const interactive = targetWithClosest(true);
    expect(
      isInteractiveWorldShortcutTarget(interactive)
    ).toBe(true);
    const selector = (
      interactive as unknown as {
        readonly closest: ReturnType<typeof vi.fn>;
      }
    ).closest.mock.calls[0]?.[0] as string;
    expect(selector).toContain("button");
    expect(selector).toContain("input");
    expect(selector).toContain("select");
    expect(selector).toContain("textarea");
    expect(selector).toContain("a");
    expect(selector).toContain("[contenteditable]");
    expect(
      isInteractiveWorldShortcutTarget(targetWithClosest(false))
    ).toBe(false);
    expect(isInteractiveWorldShortcutTarget(null)).toBe(false);
  });

  it.each([
    "Space",
    "Enter",
    "ArrowLeft",
    "ArrowRight",
    "ArrowUp",
    "ArrowDown",
    "KeyR",
    "KeyF",
    "KeyP",
    "KeyQ",
    "Digit1",
    "Digit2",
    "Digit3",
    "Digit4",
    "Digit5",
    "Home",
    "Delete",
    "Escape"
  ])("ignores %s while an inspector control has focus", (code) => {
    const { controller, actions } = createController();
    const preventDefault = vi.fn();

    keyDown(controller, {
      code,
      target: targetWithClosest(true),
      preventDefault
    });

    expect(actions.selectTool).not.toHaveBeenCalled();
    expect(actions.rotateSelection).not.toHaveBeenCalled();
    expect(actions.togglePause).not.toHaveBeenCalled();
    expect(actions.cycleSpeed).not.toHaveBeenCalled();
    expect(actions.resetCamera).not.toHaveBeenCalled();
    expect(actions.moveKeyboardCursor).not.toHaveBeenCalled();
    expect(actions.useKeyboardTool).not.toHaveBeenCalled();
    expect(preventDefault).not.toHaveBeenCalled();
  });

  it("keeps world shortcuts active when the canvas has focus", () => {
    const { controller, actions, canvas } = createController();

    keyDown(controller, {
      code: "KeyR",
      target: canvas
    });
    keyDown(controller, {
      code: "Digit1",
      target: canvas
    });

    expect(actions.rotateSelection).toHaveBeenCalledOnce();
    expect(actions.selectTool).toHaveBeenCalledWith({
      type: "building",
      buildingId: "building.extractor"
    });
  });

  it.each([
    ["ArrowLeft", { x: -1, y: 0 }],
    ["ArrowRight", { x: 1, y: 0 }],
    ["ArrowUp", { x: 0, y: -1 }],
    ["ArrowDown", { x: 0, y: 1 }]
  ] as const)(
    "moves the grid cursor one cell for %s only on the focused canvas",
    (code, delta) => {
      const { controller, actions, canvas } = createController();
      const preventDefault = vi.fn();

      keyDown(controller, {
        code,
        target: canvas,
        preventDefault
      });

      expect(actions.moveKeyboardCursor).toHaveBeenCalledWith(
        delta
      );
      expect(preventDefault).toHaveBeenCalledOnce();

      keyDown(controller, {
        code,
        target: targetWithClosest(false)
      });
      expect(actions.moveKeyboardCursor).toHaveBeenCalledOnce();
    }
  );

  it("executes with Enter immediately without key-repeat placement", () => {
    const { controller, actions, canvas } = createController();
    const preventDefault = vi.fn();

    keyDown(controller, {
      code: "Enter",
      target: canvas,
      preventDefault
    });
    keyDown(controller, {
      code: "Enter",
      target: canvas,
      repeat: true
    });

    expect(actions.useKeyboardTool).toHaveBeenCalledOnce();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it("executes a Space tap only after release", () => {
    const { controller, actions, canvas } = createController();

    keyDown(controller, {
      code: "Space",
      target: canvas
    });
    keyDown(controller, {
      code: "Space",
      target: canvas,
      repeat: true
    });
    expect(actions.useKeyboardTool).not.toHaveBeenCalled();

    keyUp(controller, "Space");
    expect(actions.useKeyboardTool).toHaveBeenCalledOnce();
  });

  it("coalesces pointer panning into the runtime animation frame", () => {
    const { controller, actions, canvas, renderer } =
      createController({
        type: "building",
        buildingId: "building.extractor.forestry"
      });

    keyDown(controller, {
      code: "Space",
      target: canvas
    });
    pointerDown(controller, {
      pointerId: 1,
      clientX: 100,
      clientY: 120,
      button: 0
    });
    pointerMove(controller, {
      pointerId: 1,
      clientX: 132,
      clientY: 144
    });
    pointerMove(controller, {
      pointerId: 1,
      clientX: 150,
      clientY: 160
    });
    pointerUp(controller, {
      pointerId: 1
    });
    keyUp(controller, "Space");

    expect(renderer.panByScreen).toHaveBeenCalledWith(32, 24);
    expect(renderer.panByScreen).toHaveBeenLastCalledWith(18, 16);
    expect(renderer.panByScreen).toHaveBeenCalledTimes(2);
    expect(actions.useKeyboardTool).not.toHaveBeenCalled();
  });

  it("keeps arrow keys as camera movement for the pan tool", () => {
    const { controller, actions, canvas, renderer } =
      createController({
        type: "operation",
        tool: "pan"
      });
    const preventDefault = vi.fn();

    keyDown(controller, {
      code: "ArrowRight",
      target: canvas,
      preventDefault
    });

    expect(renderer.panByScreen).toHaveBeenCalledWith(-56, 0);
    expect(actions.moveKeyboardCursor).not.toHaveBeenCalled();
    expect(preventDefault).toHaveBeenCalledOnce();
  });

  it("passes the rendered resource hit alongside the raw inspection cell", () => {
    const { controller, actions, renderer } = createController();
    const rawCell = { x: -7, y: -1 };
    const resourceAnchor = { x: -6, y: 0 };
    renderer.screenToGrid.mockReturnValue(rawCell);
    renderer.screenToResourceNodeHit.mockReturnValue(resourceAnchor);

    pointerDown(controller, {
      pointerId: 1,
      clientX: 100,
      clientY: 120,
      button: 0
    });

    expect(actions.useTool).toHaveBeenCalledWith(
      rawCell,
      resourceAnchor
    );
  });

  it("drags any declared continuous building through the shared line tool", () => {
    const { controller, actions, renderer } = createController({
      type: "building",
      buildingId: "building.fireseed.palisade-fence"
    });
    const start = { x: 2, y: 3 };
    const end = { x: 6, y: 3 };
    actions.isContinuousPlacementSelection.mockReturnValue(true);
    actions.isContinuousPlacementBuilding.mockReturnValue(true);
    renderer.screenToGrid
      .mockReturnValueOnce(start)
      .mockReturnValueOnce(end);

    pointerDown(controller, {
      pointerId: 1,
      clientX: 100,
      clientY: 120,
      button: 0
    });
    pointerMove(controller, {
      pointerId: 1,
      clientX: 180,
      clientY: 120
    });

    expect(actions.useTool).toHaveBeenCalledWith(start, null);
    expect(actions.extendContinuousPlacement).toHaveBeenCalledWith(
      start,
      end
    );
  });

  it("uses Shift drag to preview and execute one demolition area", () => {
    const { controller, actions, renderer } = createController({
      type: "operation",
      tool: "demolish"
    });
    const start = { x: -3, y: 2 };
    const end = { x: 2, y: 5 };
    renderer.screenToGrid
      .mockReturnValueOnce(start)
      .mockReturnValueOnce(end)
      .mockReturnValueOnce(end);

    pointerDown(controller, {
      pointerId: 1,
      clientX: 100,
      clientY: 120,
      button: 0,
      shiftKey: true
    });
    pointerMove(controller, {
      pointerId: 1,
      clientX: 180,
      clientY: 220
    });

    expect(actions.useTool).not.toHaveBeenCalled();
    expect(actions.setDemolishAreaSelection).toHaveBeenNthCalledWith(
      1,
      start,
      start
    );
    expect(actions.setDemolishAreaSelection).toHaveBeenLastCalledWith(
      start,
      end
    );

    pointerUp(controller, {
      pointerId: 1,
      clientX: 180,
      clientY: 220
    });

    expect(actions.useDemolishArea).toHaveBeenCalledOnce();
    expect(actions.useDemolishArea).toHaveBeenCalledWith(start, end);
    expect(actions.save).not.toHaveBeenCalled();
  });

  it("cancels a demolition area without removing buildings", () => {
    const { controller, actions } = createController({
      type: "operation",
      tool: "demolish"
    });

    pointerDown(controller, {
      pointerId: 1,
      clientX: 100,
      clientY: 120,
      button: 0,
      shiftKey: true
    });
    pointerCancel(controller, { pointerId: 1 });

    expect(actions.clearDemolishAreaSelection).toHaveBeenCalledOnce();
    expect(actions.useDemolishArea).not.toHaveBeenCalled();
  });
});

function createController(
  selection: ToolSelection = {
    type: "operation",
    tool: "inspect"
  }
): {
  readonly controller: WorldInputController;
  readonly canvas: HTMLCanvasElement;
  readonly renderer: {
    readonly panByScreen: ReturnType<typeof vi.fn>;
    readonly screenToGrid: ReturnType<typeof vi.fn>;
    readonly screenToResourceNodeHit: ReturnType<typeof vi.fn>;
  };
  readonly actions: WorldInputActions & {
    readonly selectTool: ReturnType<typeof vi.fn>;
    readonly rotateSelection: ReturnType<typeof vi.fn>;
    readonly togglePause: ReturnType<typeof vi.fn>;
    readonly cycleSpeed: ReturnType<typeof vi.fn>;
    readonly resetCamera: ReturnType<typeof vi.fn>;
    readonly moveKeyboardCursor: ReturnType<typeof vi.fn>;
    readonly useKeyboardTool: ReturnType<typeof vi.fn>;
    readonly useTool: ReturnType<typeof vi.fn>;
    readonly setDemolishAreaSelection: ReturnType<typeof vi.fn>;
    readonly useDemolishArea: ReturnType<typeof vi.fn>;
    readonly clearDemolishAreaSelection: ReturnType<typeof vi.fn>;
    readonly isContinuousPlacementSelection: ReturnType<typeof vi.fn>;
    readonly isContinuousPlacementBuilding: ReturnType<typeof vi.fn>;
    readonly extendContinuousPlacement: ReturnType<typeof vi.fn>;
  };
} {
  const actions = {
    getSelectedTool: vi.fn(() => selection),
    getBuildingShortcut: vi.fn(
      (index: number): ToolSelection | null =>
        index === 0
          ? {
              type: "building",
              buildingId: "building.extractor"
            }
          : null
    ),
    isContinuousPlacementSelection: vi.fn(() => false),
    setHovered: vi.fn(),
    moveKeyboardCursor: vi.fn(),
    useKeyboardTool: vi.fn(),
    useTool: vi.fn(),
    setDemolishAreaSelection: vi.fn(),
    useDemolishArea: vi.fn(),
    clearDemolishAreaSelection: vi.fn(),
    extendContinuousPlacement: vi.fn(
      (_start: GridPosition, target: GridPosition) => target
    ),
    isContinuousPlacementBuilding: vi.fn(() => false),
    save: vi.fn(),
    selectTool: vi.fn(),
    rotateSelection: vi.fn(),
    togglePause: vi.fn(),
    cycleSpeed: vi.fn(),
    resetCamera: vi.fn(),
    handleVisibilityChange: vi.fn()
  };
  const canvas = {
    closest: vi.fn(() => null),
    focus: vi.fn(),
    setPointerCapture: vi.fn(),
    hasPointerCapture: vi.fn(() => false),
    releasePointerCapture: vi.fn()
  } as unknown as HTMLCanvasElement;
  const renderer = {
    canvas,
    screenToGrid: vi.fn(() => ({ x: 0, y: 0 })),
    screenToResourceNodeHit: vi.fn(() => null),
    panByScreen: vi.fn(),
    zoomAt: vi.fn()
  };
  return {
    controller: new WorldInputController(renderer, actions),
    actions,
    canvas,
    renderer
  };
}

function keyDown(
  controller: WorldInputController,
  {
    code,
    target,
    preventDefault = vi.fn(),
    repeat = false
  }: {
    readonly code: string;
    readonly target: EventTarget;
    readonly preventDefault?: () => void;
    readonly repeat?: boolean;
  }
): void {
  const onKeyDown = (
    controller as unknown as {
      readonly onKeyDown: (event: KeyboardEvent) => void;
    }
  ).onKeyDown;
  onKeyDown({
    code,
    repeat,
    target,
    preventDefault
  } as unknown as KeyboardEvent);
}

function targetWithClosest(matches: boolean): EventTarget {
  return {
    closest: vi.fn(() => (matches ? {} : null))
  } as unknown as EventTarget;
}

function keyUp(
  controller: WorldInputController,
  code: string
): void {
  const onKeyUp = (
    controller as unknown as {
      readonly onKeyUp: (event: KeyboardEvent) => void;
    }
  ).onKeyUp;
  onKeyUp({ code } as KeyboardEvent);
}

function pointerDown(
  controller: WorldInputController,
  event: Partial<PointerEvent>
): void {
  const onPointerDown = (
    controller as unknown as {
      readonly onPointerDown: (event: PointerEvent) => void;
    }
  ).onPointerDown;
  onPointerDown(event as PointerEvent);
}

function pointerMove(
  controller: WorldInputController,
  event: Partial<PointerEvent>
): void {
  const onPointerMove = (
    controller as unknown as {
      readonly onPointerMove: (event: PointerEvent) => void;
    }
  ).onPointerMove;
  onPointerMove(event as PointerEvent);
}

function pointerUp(
  controller: WorldInputController,
  event: Partial<PointerEvent>
): void {
  const onPointerUp = (
    controller as unknown as {
      readonly onPointerUp: (event: PointerEvent) => void;
    }
  ).onPointerUp;
  onPointerUp(event as PointerEvent);
}

function pointerCancel(
  controller: WorldInputController,
  event: Partial<PointerEvent>
): void {
  const onPointerCancel = (
    controller as unknown as {
      readonly onPointerCancel: (event: PointerEvent) => void;
    }
  ).onPointerCancel;
  onPointerCancel(event as PointerEvent);
}
