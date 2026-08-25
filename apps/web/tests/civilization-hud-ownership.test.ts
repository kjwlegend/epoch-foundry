import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("civilization HUD authority ownership", () => {
  it("keeps era identity out of the resource strip and transition execution out of the HUD", async () => {
    const playHud = await readFile(
      new URL("../src/ui/v5/V5PlayHud.tsx", import.meta.url),
      "utf8"
    );

    expect(playHud).not.toContain("v5-production-era");
    expect(playHud).not.toContain("v5-frontier-confirm");
    expect(playHud).not.toContain("onAuthorizeTransition");
    expect(playHud).not.toContain("MvpEraTransitionOverlay");
    expect(playHud).toContain("createCivilizationGuidanceModel");
    expect(playHud).toContain("technologyNodeId");
  });

  it("makes the technology tree the sole era-transition execution surface", async () => {
    const [appShell, technologyTree] = await Promise.all([
      readFile(new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url), "utf8"),
      readFile(
        new URL("../src/ui/technology/TechnologyTreeDialog.tsx", import.meta.url),
        "utf8"
      )
    ]);

    expect(appShell).toContain("onAuthorizeEraTransition={authorizeMvpEraTransition}");
    expect(appShell).toContain(
      "if (input.committed) setTechnologyTreeOpen(false)"
    );
    expect(appShell).toContain("<MvpEraTransitionOverlay");
    expect(technologyTree).toContain("eraTransitionAction");
    expect(technologyTree).toContain(
      "onAuthorizeEraTransition(node.eraId, eraTransitionTargetId)"
    );
    expect(technologyTree).toContain("ui.technology.authorize-era-transition");
  });
});
