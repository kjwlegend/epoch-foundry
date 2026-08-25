import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("Technology Tree keyboard ownership", () => {
  it("makes AppShell the sole Key T owner and does not expand civilization HUD", async () => {
    const [appShell, playHud] = await Promise.all([
      readFile(new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url), "utf8"),
      readFile(new URL("../src/ui/v5/V5PlayHud.tsx", import.meta.url), "utf8")
    ]);
    expect(appShell).toContain('action !== "panel.technology"');
    expect(appShell).toContain("setTechnologyTreeOpen");
    expect(appShell).toContain("<TechnologyTreeDialog");
    expect(playHud).not.toContain('action === "panel.technology"');
    expect(playHud).not.toContain("handlePanelShortcut");
    expect(playHud).toContain("onToggleTechnology={onOpenTechnology}");
  });

  it("forwards P through the open dialog without making the dialog own simulation state", async () => {
    const [appShell, dialog] = await Promise.all([
      readFile(new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url), "utf8"),
      readFile(new URL("../src/ui/technology/TechnologyTreeDialog.tsx", import.meta.url), "utf8")
    ]);
    expect(appShell).toContain('action === "simulation.pause" && technologyTreeOpen');
    expect(appShell).toContain("runtime.current?.togglePause()");
    expect(dialog).not.toContain("GameRuntime");
    expect(dialog).not.toContain("Simulation");
    expect(dialog).toContain("showModal()");
    expect(dialog).toContain("returnFocus.current?.focus");
  });

  it("routes selection through the GameRuntime application seam only", async () => {
    const [appShell, runtime, dialog] = await Promise.all([
      readFile(new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url), "utf8"),
      readFile(new URL("../src/application/game-runtime.ts", import.meta.url), "utf8"),
      readFile(new URL("../src/ui/technology/TechnologyTreeDialog.tsx", import.meta.url), "utf8")
    ]);
    expect(appShell).toContain("runtime.current?.selectTechnology(technologyId)");
    expect(runtime).toContain("executeTechnologyCommand({");
    expect(runtime).toContain('type: "technology.select"');
    expect(runtime).toContain('type: "technology.pause"');
    expect(runtime).toContain("technologyResearchSnapshot()");
    expect(dialog).not.toContain("executeTechnologyCommand");
    expect(dialog).not.toContain("@fluxloom/sim");
  });

  it("keeps connector geometry synchronized with the refined node bodies", async () => {
    const [dialog, styles] = await Promise.all([
      readFile(new URL(
        "../src/ui/technology/TechnologyTreeDialog.tsx",
        import.meta.url
      ), "utf8"),
      readFile(new URL("../src/styles/technology-tree.css", import.meta.url), "utf8")
    ]);
    expect(styles).toContain("width: 116px");
    expect(styles).toContain("width: 132px");
    expect(styles).toContain("width: 128px");
    expect(dialog).toContain('from.kind === "necessary-build" ? 66 : 58');
    expect(dialog).toContain('to.kind === "necessary-build" ? 32 : 29');
  });

  it("consumes the Content root catalog and never imports the docs packet into Runtime", async () => {
    const [appShell, authority, mountApp] = await Promise.all([
      readFile(new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url), "utf8"),
      readFile(new URL(
        "../src/application/technology/technology-path-authority.ts",
        import.meta.url
      ), "utf8"),
      readFile(new URL("../src/bootstrap/mount-app.tsx", import.meta.url), "utf8")
    ]);
    expect(appShell).toContain("TECHNOLOGY_PATH_CATALOG");
    expect(appShell).toContain("projectTechnologyTree");
    expect(appShell).toContain("research: view.technologyResearch");
    expect(appShell).not.toContain("unavailableTechnologyTreeModel");
    expect(authority).toContain('from "@fluxloom/content"');
    expect(authority).not.toContain("docs/game-design");
    expect(authority).not.toContain("?raw");
    expect(mountApp).toContain("MVP_V12_SIMULATION_PROFILE");
    expect(mountApp).not.toContain("MVP_V10_SIMULATION_PROFILE");
    expect(mountApp).not.toContain("MVP_V8_SIMULATION_PROFILE");
  });
});
