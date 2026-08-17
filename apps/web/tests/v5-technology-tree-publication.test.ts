import { describe, expect, it } from "vitest";
import {
  createV5TechnologyTreeRuntimePublication,
  V5_TECHNOLOGY_TREE_PUBLICATION_FRAME_DATA_SHA256,
  V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_SHA256,
  V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 Technology Tree publication", () => {
  it("publishes the exact accepted manifest, frame data, atlases and 21 density pairs", () => {
    const publication = createV5TechnologyTreeRuntimePublication();
    expect(publication.manifest.urlPath)
      .toBe(V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_URL);
    expect(publication.manifest.sha256)
      .toBe(V5_TECHNOLOGY_TREE_PUBLICATION_MANIFEST_SHA256);
    expect(publication.assets).toHaveLength(46);
    expect(new Set(publication.assets.map(({ urlPath }) => urlPath)).size).toBe(46);
    expect(publication.assets[1]?.sha256)
      .toBe(V5_TECHNOLOGY_TREE_PUBLICATION_FRAME_DATA_SHA256);
    expect(publication.assets.filter(({ contentType }) => contentType === "image/png"))
      .toHaveLength(44);
  });
});
