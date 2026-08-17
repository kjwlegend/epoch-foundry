import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5SaveLoadRuntimePublication,
  V5_SAVE_LOAD_PUBLICATION_ATLAS_ROOT,
  V5_SAVE_LOAD_PUBLICATION_FRAME_DATA_SHA256,
  V5_SAVE_LOAD_PUBLICATION_MANIFEST_SHA256,
  V5_SAVE_LOAD_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 save-load UI publication", () => {
  it("publishes the exact V3 manifest, frame data, atlases and six density frames", () => {
    const publication = createV5SaveLoadRuntimePublication();

    expect(publication.manifest.urlPath).toBe(V5_SAVE_LOAD_PUBLICATION_MANIFEST_URL);
    expect(publication.manifest.sha256).toBe(V5_SAVE_LOAD_PUBLICATION_MANIFEST_SHA256);
    expect(publication.assets).toHaveLength(10);
    expect(new Set(publication.assets.map((asset) => asset.urlPath)).size).toBe(10);
    expect(
      publication.assets.find((asset) => asset.urlPath.endsWith("/frame-data.json"))?.sha256
    ).toBe(V5_SAVE_LOAD_PUBLICATION_FRAME_DATA_SHA256);
    expect(
      publication.assets.filter((asset) => asset.contentType === "image/png")
    ).toHaveLength(8);
    expect(
      publication.assets.every((asset) =>
        asset === publication.manifest ||
        (asset.urlPath.startsWith(`/${V5_SAVE_LOAD_PUBLICATION_ATLAS_ROOT}/`) &&
          createHash("sha256").update(asset.bytes).digest("hex") === asset.sha256)
      )
    ).toBe(true);
  });
});
