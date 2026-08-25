import { readFile } from "node:fs/promises";
import { describe, expect, it } from "vitest";

describe("AppShell heavy projection lifecycle", () => {
  it("does not build the complete catalog or technology tree while closed", async () => {
    const source = await readFile(
      new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url),
      "utf8"
    );

    expect(source).toContain(
      "() => catalogOpen ? projectCurrentBuildCatalog() : null"
    );
    expect(source).toContain("() => technologyTreeOpen");
    expect(source).toContain(
      "technologyTree?.nodes ?? projectCivilizationGuidanceTechnologyNodes"
    );
    expect(source).toContain(
      "{technologyTreeDialogModel !== null ? ("
    );
    expect(source).toContain(
      "catalogProjection ?? EMPTY_BUILD_CATALOG_PROJECTION"
    );
  });

  it("keeps the research tracker independent of the full technology graph", async () => {
    const source = await readFile(
      new URL("../src/ui/app-shell/AppShell.tsx", import.meta.url),
      "utf8"
    );
    const trackerStart = source.indexOf("const currentResearchTracker");
    const trackerEnd = source.indexOf("const civilizationSnapshot", trackerStart);
    const trackerSource = source.slice(trackerStart, trackerEnd);

    expect(trackerSource).not.toContain("technologyTree.nodes");
    expect(trackerSource).not.toContain("catalog.items.map");
    expect(trackerSource).toContain("scheduledTechnologyIds");
    expect(trackerSource).toContain("technologyPresentationById.get");
    expect(trackerSource).toContain("itemPresentationById.get");
  });
});
