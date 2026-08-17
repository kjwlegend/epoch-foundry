import { describe, expect, it } from "vitest";
import {
  DEFAULT_CORE_KEYBINDINGS,
  coreKeyBindingConflicts,
  resolveCoreKeyAction
} from "../src/application/input/core-keybindings";

describe("core keybinding authority", () => {
  it("resolves the eight action-dock defaults from one map", () => {
    expect(
      resolveCoreKeyAction("KeyB", DEFAULT_CORE_KEYBINDINGS)
    ).toBe("catalog.toggle");
    expect(
      resolveCoreKeyAction("KeyX", DEFAULT_CORE_KEYBINDINGS)
    ).toBe("tool.demolish");
    expect(resolveCoreKeyAction("KeyV", DEFAULT_CORE_KEYBINDINGS)).toBe(
      "tool.pan"
    );
    expect(resolveCoreKeyAction("KeyR", DEFAULT_CORE_KEYBINDINGS)).toBe(
      "selection.rotate"
    );
    expect(resolveCoreKeyAction("KeyC", DEFAULT_CORE_KEYBINDINGS)).toBe(
      "tool.inspect"
    );
    expect(resolveCoreKeyAction("KeyT", DEFAULT_CORE_KEYBINDINGS)).toBe(
      "panel.technology"
    );
    expect(resolveCoreKeyAction("KeyA", DEFAULT_CORE_KEYBINDINGS)).toBe(
      "panel.assets"
    );
    expect(resolveCoreKeyAction("KeyJ", DEFAULT_CORE_KEYBINDINGS)).toBe(
      "panel.chronicle"
    );
  });

  it("reports duplicate primary assignments", () => {
    expect(
      coreKeyBindingConflicts({
        ...DEFAULT_CORE_KEYBINDINGS,
        "tool.inspect": "KeyB"
      })
    ).toEqual([
      {
        code: "KeyB",
        actions: ["catalog.toggle", "tool.inspect"]
      }
    ]);
  });
});
