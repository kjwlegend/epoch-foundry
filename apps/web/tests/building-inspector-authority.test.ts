import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("building inspector authority", () => {
  it("uses the active diagnostic recipe instead of catalog order", async () => {
    const source = await readFile(
      new URL(
        "../src/ui/building-inspector/BuildingInspector.tsx",
        import.meta.url
      ),
      "utf8"
    );

    expect(source).toContain("diagnostic?.recipeId");
    expect(source).not.toContain("supportedRecipeIds[0]");
  });

  it("uses a game-specific service label instead of a coordinate console heading", async () => {
    const source = await readFile(
      new URL(
        "../src/ui/building-inspector/BuildingInspector.tsx",
        import.meta.url
      ),
      "utf8"
    );

    expect(source).toContain('t("ui.inspector.headquarters-label")');
    expect(source).toContain('t("ui.inspector.outpost-label")');
    expect(source).toContain("data-inspector-position");
    expect(source).not.toContain("INSPECT //");
    expect(source).not.toContain("HUB_POSITION");
    expect(source).toContain("data-testid=\"inspector-delivery-target\"");
    expect(source).toContain("ui.inspector.locate-receiver");
  });
});
