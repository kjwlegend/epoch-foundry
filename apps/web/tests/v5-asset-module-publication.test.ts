import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5AssetModuleRuntimePublication,
  V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT,
  V5_ASSET_MODULE_PUBLICATION_FRAME_DATA_SHA256,
  V5_ASSET_MODULE_PUBLICATION_MANIFEST_SHA256,
  V5_ASSET_MODULE_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 civilization Asset module publication", () => {
  it("publishes only the authorized composable manifest, frame data, atlases, and frame slices", () => {
    const publication = createV5AssetModuleRuntimePublication();
    expect(publication.manifest.urlPath).toBe(V5_ASSET_MODULE_PUBLICATION_MANIFEST_URL);
    expect(publication.manifest.sha256).toBe(V5_ASSET_MODULE_PUBLICATION_MANIFEST_SHA256);
    expect(publication.assets.slice(0, 4).map((asset) => asset.urlPath)).toEqual([
      V5_ASSET_MODULE_PUBLICATION_MANIFEST_URL,
      `/${V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT}/frame-data.json`,
      `/${V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT}/body@1x.png`,
      `/${V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT}/body@2x.png`
    ]);
    expect(publication.assets.slice(0, 4).map((asset) =>
      createHash("sha256").update(asset.bytes).digest("hex"))).toEqual([
      V5_ASSET_MODULE_PUBLICATION_MANIFEST_SHA256,
      V5_ASSET_MODULE_PUBLICATION_FRAME_DATA_SHA256,
      "e4cdbbe6673fb166bd3eb83c79d76e12d401edc1c8c6edb20526022c05d6ba32",
      "c5411a9a410c71725cb9d82137e0680ece85ff62bfd54a445698e45986fa197b"
    ]);
    expect(publication.assets).toHaveLength(104);
    expect(publication.assets.slice(4).every((asset) =>
      asset.urlPath.includes(`/${V5_ASSET_MODULE_PUBLICATION_ATLAS_ROOT}/frames/`) &&
      asset.contentType === "image/png")).toBe(true);
    expect(publication.assets.some((asset) =>
      asset.urlPath.endsWith("ui-asset-frame-modal@2x.png"))).toBe(true);
  });
});
