import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  createV5ConveyorRuntimePublication,
  V5_CONVEYOR_RUNTIME_PUBLICATION_ATLAS_ROOT,
  V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_SHA256,
  V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_URL
} from "../vite-v5-runtime-publication";

describe("V5 clean-room SVG conveyor publication", () => {
  it("publishes one exact manifest and 15 vector-only topology cells", () => {
    const publication = createV5ConveyorRuntimePublication();
    expect(publication.manifest.urlPath).toBe(
      V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_URL
    );
    expect(publication.manifest.sha256).toBe(
      V5_CONVEYOR_RUNTIME_PUBLICATION_MANIFEST_SHA256
    );
    expect(publication.assets).toHaveLength(16);

    const svgAssets = publication.assets.filter(
      (asset) => asset.contentType === "image/svg+xml; charset=utf-8"
    );
    expect(svgAssets).toHaveLength(15);
    expect(
      svgAssets.every((asset) => {
        const source = asset.bytes.toString("utf8");
        return asset.urlPath.startsWith(
          `/${V5_CONVEYOR_RUNTIME_PUBLICATION_ATLAS_ROOT}/`
        ) &&
          asset.urlPath.endsWith(".svg") &&
          !asset.urlPath.includes("seven-state") &&
          !/<image\b|<script\b|data:image\//i.test(source) &&
          source.includes('viewBox="0 0 56 56"') &&
          createHash("sha256").update(asset.bytes).digest("hex") === asset.sha256;
      })
    ).toBe(true);
    expect(
      publication.assets.some((asset) => asset.contentType === "image/png")
    ).toBe(false);
  });
});
