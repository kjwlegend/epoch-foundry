import { describe, expect, it } from "vitest";
import {
  loadV5TechnologyTreeAssets,
  V5_TECHNOLOGY_TREE_FRAME_DATA_SHA256,
  V5_TECHNOLOGY_TREE_MANIFEST_SHA256,
  V5_TECHNOLOGY_TREE_MANIFEST_URL
} from "../src/ui/technology/v5-technology-tree-manifest";
import { createV5TechnologyTreeRuntimePublication } from "../vite-v5-runtime-publication";

describe("V5 Technology Tree browser manifest", () => {
  it("loads all 21 published frames at DPR2 after exact hash validation", async () => {
    const publication = createV5TechnologyTreeRuntimePublication();
    const byUrl = new Map(publication.assets.map((asset) => [asset.urlPath, asset]));
    const fetchImpl = async (input: RequestInfo | URL) => {
      const url = String(input);
      const asset = byUrl.get(url);
      return new Response(
        asset ? new Uint8Array(asset.bytes) : undefined,
        { status: asset ? 200 : 404 }
      );
    };
    const assets = await loadV5TechnologyTreeAssets(2, fetchImpl as typeof fetch);
    expect(assets.density).toBe(2);
    expect(assets.frameIds.size).toBe(21);
    expect(assets.frameIds.has("ui.tech-tree.era-gate")).toBe(true);
    expect(assets.cssVariables["--technology-node-available-image"])
      .toContain("blob:");
    expect(V5_TECHNOLOGY_TREE_MANIFEST_URL).toMatch(/tech-tree-v1\.json$/);
    expect(V5_TECHNOLOGY_TREE_MANIFEST_SHA256).toHaveLength(64);
    expect(V5_TECHNOLOGY_TREE_FRAME_DATA_SHA256).toHaveLength(64);
  });
});
