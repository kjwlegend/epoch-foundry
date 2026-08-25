import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5PalisadeFenceRuntimePublication,
  V5_PALISADE_FENCE_RUNTIME_PUBLICATION_ASSET_ROOT,
  V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_SHA256,
  V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 palisade fence SVG publication", () => {
  it("serves one exact manifest and 16 vector-only connection cells", () => {
    const publication = createV5PalisadeFenceRuntimePublication();
    expect(publication.manifest.urlPath).toBe(
      V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_URL
    );
    expect(publication.manifest.sha256).toBe(
      V5_PALISADE_FENCE_RUNTIME_PUBLICATION_MANIFEST_SHA256
    );
    expect(publication.assets).toHaveLength(17);

    const svgAssets = publication.assets.filter(
      (asset) => asset.contentType === "image/svg+xml; charset=utf-8"
    );
    expect(svgAssets).toHaveLength(16);
    expect(svgAssets.every((asset) => {
      const source = asset.bytes.toString("utf8");
      return asset.urlPath.startsWith(
        `/${V5_PALISADE_FENCE_RUNTIME_PUBLICATION_ASSET_ROOT}/`
      ) &&
        asset.urlPath.endsWith(".svg") &&
        !/<image\b|<script\b|data:image\//i.test(source) &&
        source.includes('viewBox="0 0 56 56"') &&
        createHash("sha256").update(asset.bytes).digest("hex") === asset.sha256;
    })).toBe(true);
    expect(publication.assets.some(
      (asset) => asset.contentType === "image/png"
    )).toBe(false);
  });
});
