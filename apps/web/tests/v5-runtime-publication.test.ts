import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5RuntimeVisualPublication,
  V5_RUNTIME_PUBLICATION_ATLAS_ROOT,
  V5_RUNTIME_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 runtime visual publication", () => {
  it("publishes canonical body atlases plus approved density-2 frame data", () => {
    const publication = createV5RuntimeVisualPublication();

    expect(publication.manifest.urlPath).toBe(V5_RUNTIME_PUBLICATION_MANIFEST_URL);
    expect(publication.atlases).toHaveLength(30);
    expect(publication.assets).toHaveLength(31);
    expect(new Set(publication.atlases.map((asset) => asset.urlPath)).size).toBe(30);
    expect(
      publication.atlases.filter((asset) => asset.contentType === "image/png")
    ).toHaveLength(12);
    expect(
      publication.atlases.filter(
        (asset) => asset.contentType === "application/json; charset=utf-8"
      )
    ).toHaveLength(18);
    for (const category of [
      "resource-nodes",
      "extraction-buildings",
      "logistics",
      "facilities"
    ]) {
      expect(
        publication.atlases.some((asset) =>
          asset.urlPath.endsWith(`/${category}/body@2x.png`)
        )
      ).toBe(true);
      expect(
        publication.atlases.some((asset) =>
          asset.urlPath.endsWith(`/${category}/frame-data@2x.json`)
        )
      ).toBe(true);
    }
    expect(
      publication.atlases.every((asset) =>
        asset.urlPath.startsWith(`/${V5_RUNTIME_PUBLICATION_ATLAS_ROOT}/`) &&
        createHash("sha256").update(asset.bytes).digest("hex") === asset.sha256
      )
    ).toBe(true);
    expect(publication.manifest.contentType).toBe("application/json; charset=utf-8");
  });
});
