import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

describe("processor recipe selection ownership", () => {
  it("routes the inspector action through GameRuntime to the public Simulation command", () => {
    const runtime = readFileSync(
      "apps/web/src/application/game-runtime.ts",
      "utf8"
    );
    const appShell = readFileSync(
      "apps/web/src/ui/app-shell/AppShell.tsx",
      "utf8"
    );
    const inspector = readFileSync(
      "apps/web/src/ui/building-inspector/BuildingInspector.tsx",
      "utf8"
    );

    expect(runtime).toContain(
      "this.session.simulation.selectBuildingRecipe("
    );
    expect(appShell).toContain(
      "runtime.current?.selectBuildingRecipe(position, recipeId)"
    );
    expect(inspector).toContain('data-testid="inspector-recipe-selector"');
    expect(inspector).toContain("snapshot.progression.unlockedContentIds");
    expect(inspector).not.toContain("executeTechnologyCommand");
  });
});
