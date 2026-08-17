import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("Achievement Chronicle ownership", () => {
  it("registers J in the shared key map and lets AppShell own the modal", async () => {
    const [bindings, appShell, playHud] = await Promise.all([
      readFile(new URL(
        "../src/application/input/core-keybindings.ts",
        import.meta.url
      ), "utf8"),
      readFile(new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url), "utf8"),
      readFile(new URL("../src/ui/v5/V5PlayHud.tsx", import.meta.url), "utf8")
    ]);
    expect(bindings).toContain('"panel.chronicle": "KeyJ"');
    expect(appShell).toContain('action !== "panel.chronicle"');
    expect(appShell).toContain("<AchievementChronicleDialog");
    expect(playHud).toContain('action="journal"');
    expect(playHud).not.toContain('action === "panel.chronicle"');
  });

  it("renders the root-public snapshot without reconstructing progress", async () => {
    const dialog = await readFile(new URL(
      "../src/ui/achievements/AchievementChronicleDialog.tsx",
      import.meta.url
    ), "utf8");
    expect(dialog).toContain("showModal()");
    expect(dialog).toContain("returnFocus.current?.focus");
    expect(dialog).toContain("ui.achievement.no-authority");
    expect(dialog).toContain("snapshot.rows");
    expect(dialog).toContain("row.unavailableReason");
    expect(dialog).not.toContain("0/200");
    expect(dialog).not.toContain("GameRuntime");
    expect(dialog).toContain("import type { AchievementSnapshot }");
  });
});
