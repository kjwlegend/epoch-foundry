import type { GridPosition } from "@fluxloom/sim";
import {
  operationSelection,
  type ToolSelection
} from "../../application/controllers/build-tool-model";
import {
  isInteractiveShortcutTarget
} from "../../application/input/interactive-shortcut-target";
import {
  DEFAULT_CORE_KEYBINDINGS,
  resolveCoreKeyAction,
  type CoreKeyBindings
} from "../../application/input/core-keybindings";

export function isInteractiveWorldShortcutTarget(
  target: EventTarget | null
): boolean {
  return isInteractiveShortcutTarget(target);
}

export function keyboardTool(
  code: string,
  getBuildingShortcut: (index: number) => ToolSelection | null,
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): ToolSelection | null {
  switch (resolveCoreKeyAction(code, bindings)) {
    case "tool.inspect":
      return operationSelection("inspect");
    case "build.1":
      return getBuildingShortcut(0);
    case "build.2":
      return getBuildingShortcut(1);
    case "build.3":
      return getBuildingShortcut(2);
    case "tool.demolish":
      return operationSelection("demolish");
    case "tool.pan":
      return operationSelection("pan");
    default:
      return null;
  }
}

export function keyboardMovement(
  code: string,
  bindings: CoreKeyBindings = DEFAULT_CORE_KEYBINDINGS
): GridPosition | null {
  switch (resolveCoreKeyAction(code, bindings)) {
    case "cursor.left":
      return { x: -1, y: 0 };
    case "cursor.right":
      return { x: 1, y: 0 };
    case "cursor.up":
      return { x: 0, y: -1 };
    case "cursor.down":
      return { x: 0, y: 1 };
    default:
      return null;
  }
}
