import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("Inspector HUD ownership", () => {
  it("docks the compact inspector beside the expanded minimap", async () => {
    const [inspectorCss, resourceCss, minimapCss] = await Promise.all([
      read("../src/styles/inspector.css"),
      read("../src/styles/resource-node-inspector.css"),
      read("../src/styles/civilization-chronicle-minimap.css")
    ]);

    expect(inspectorCss).toMatch(
      /\.building-inspector\s*\{[\s\S]*?top:\s*auto;[\s\S]*?right:\s*35px;[\s\S]*?bottom:\s*130px;/
    );
    expect(inspectorCss).toContain("width: min(306px, calc(100vw - 48px));");
    expect(inspectorCss).toContain("height: 226px;");
    expect(inspectorCss).toMatch(
      /civilization-chronicle-minimap:not\(\.is-collapsed\)[\s\S]*?\.building-inspector\s*\{[\s\S]*?right:\s*329px;/
    );
    expect(resourceCss).toContain("width: min(306px, calc(100vw - 48px));");
    expect(minimapCss).toMatch(
      /\.civilization-chronicle-minimap\s*\{[\s\S]*?right:\s*35px;[\s\S]*?bottom:\s*130px;/
    );
  });

  it("removes the retired bottom-right result surface without touching achievement completion", async () => {
    const [appShell, styles] = await Promise.all([
      read("../src/ui/app-shell/AppShell.tsx"),
      read("../src/styles/index.css")
    ]);

    expect(appShell).not.toContain("RuntimeNotificationSurface");
    expect(styles).not.toContain("runtime-notifications.css");
    expect(appShell).toContain("<AchievementCompletionToast");
    expect(styles).toContain('achievement-completion-toast.css');
  });
});

function read(relativePath: string): Promise<string> {
  return readFile(new URL(relativePath, import.meta.url), "utf8");
}
